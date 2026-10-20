import type { AIProviderConfig, Usage } from "@dt/core";
import { z } from "zod";
import {
  BaseChatClient,
  type ChatClientDeps,
  type ChatRequest,
  type ProviderChunk,
  type ProviderErrorInfo,
  errorForStatus,
} from "../base.js";
import { AIError } from "../errors.js";
import { type AIHttpResponse, readLines, readSse } from "../http.js";
import { AI_MESSAGES, LOCAL_NETWORK_MESSAGE } from "../messages.js";

/**
 * How a provider takes JSON: "json_schema" (structured outputs), "json_object" (JSON mode, schema in the
 * instruction) or "none" (instruction only; the reply is repaired and validated either way).
 */
export type JsonMode = "json_schema" | "json_object" | "none";

export interface OpenAICompatibleOptions {
  jsonMode?: JsonMode | undefined;
  /** Local servers (LM Studio, llama.cpp …) need no key and get the local network message. */
  local?: boolean | undefined;
  /** Some local servers accept requests without a key; cloud providers always need one. */
  requiresKey?: boolean | undefined;
}

const ErrorSchema = z.union([
  z.string(),
  z
    .object({
      message: z.string().optional(),
      code: z.union([z.number(), z.string()]).nullable().optional(),
      type: z.string().nullable().optional(),
      metadata: z.record(z.unknown()).optional(),
    })
    .passthrough(),
]);
const ContentSchema = z
  .union([z.string(), z.array(z.object({ type: z.string().optional(), text: z.string().optional() }).passthrough())])
  .nullable()
  .optional();
const UsageSchema = z
  .object({ prompt_tokens: z.number().optional(), completion_tokens: z.number().optional() })
  .passthrough()
  .nullable()
  .optional();
const CompletionSchema = z
  .object({
    model: z.string().optional(),
    choices: z
      .array(
        z
          .object({
            message: z.object({ content: ContentSchema }).passthrough().optional(),
            finish_reason: z.string().nullable().optional(),
          })
          .passthrough(),
      )
      .optional(),
    usage: UsageSchema,
    error: ErrorSchema.optional(),
  })
  .passthrough();
const ChunkSchema = z
  .object({
    model: z.string().optional(),
    choices: z
      .array(
        z
          .object({
            delta: z.object({ content: ContentSchema }).passthrough().optional(),
            finish_reason: z.string().nullable().optional(),
          })
          .passthrough(),
      )
      .optional(),
    usage: UsageSchema,
    x_groq: z.object({ usage: UsageSchema }).passthrough().optional(),
    error: ErrorSchema.optional(),
  })
  .passthrough();
const ModelsSchema = z.object({ data: z.array(z.object({ id: z.string() }).passthrough()) });

const textOf = (c: z.infer<typeof ContentSchema>): string =>
  typeof c === "string"
    ? c
    : (c ?? []).map((p) => (p.type === undefined || p.type === "text" ? (p.text ?? "") : "")).join("");

const toUsage = (model: string | undefined, u: z.infer<typeof UsageSchema>): Omit<Usage, "provider"> | undefined =>
  u || model ? { model: model ?? "", inputTokens: u?.prompt_tokens, outputTokens: u?.completion_tokens } : undefined;

/** Error body of OpenAI-style APIs ({ error: { message, code } }, { error: "…" }, { message }, { detail }). */
export function openAIErrorInfo(body: unknown, now: number = Date.now()): ProviderErrorInfo {
  const o = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const parsed = ErrorSchema.safeParse(o.error);
  let message: string | undefined;
  if (parsed.success) message = typeof parsed.data === "string" ? parsed.data : parsed.data.message;
  message ??= typeof o.message === "string" ? o.message : typeof o.detail === "string" ? o.detail : undefined;
  if (message === undefined && typeof body === "string" && body) message = body;
  const info: ProviderErrorInfo = { message };
  // OpenRouter passes the upstream rate-limit headers in error.metadata.headers (X-RateLimit-Reset: ms epoch).
  if (parsed.success && typeof parsed.data === "object") {
    const headers = parsed.data.metadata?.headers as Record<string, unknown> | undefined;
    const reset = Number(headers?.["X-RateLimit-Reset"]);
    if (Number.isFinite(reset) && reset > 0) info.retryAfterMs = Math.max(0, reset - now);
    if (/per-day|per day|daily/i.test(message ?? "")) info.daily = true;
  }
  return info;
}

/** Throws the provider error reported inside a 200 answer or a stream chunk. */
function throwEmbedded(error: z.infer<typeof ErrorSchema>): never {
  const status = typeof error === "object" && typeof error.code === "number" ? error.code : 500;
  throw errorForStatus(status, openAIErrorInfo({ error }));
}

/**
 * Chat completions API used by OpenRouter, Groq, Cerebras, Mistral, LM Studio and custom endpoints:
 * `POST {baseUrl}/chat/completions`, streaming via SSE (`data: … [DONE]`), JSON mode where the provider has one.
 */
export class OpenAICompatibleClient extends BaseChatClient {
  readonly jsonMode: JsonMode;

  constructor(config: AIProviderConfig, deps: ChatClientDeps, opts: OpenAICompatibleOptions = {}) {
    super(config, deps);
    this.jsonMode = opts.jsonMode ?? "none";
    this.nativeJsonSchema = this.jsonMode === "json_schema";
    this.requiresKey = opts.requiresKey ?? !opts.local;
    if (opts.local) {
      this.networkMessage = LOCAL_NETWORK_MESSAGE;
      this.defaultTimeoutMs = 180_000;
    }
  }

  private base(): string {
    return (this.config.baseUrl ?? "").replace(/\/+$/, "");
  }

  private headers(key: string | null): Record<string, string> {
    const h: Record<string, string> = { "content-type": "application/json" };
    if (key) h.authorization = `Bearer ${key}`;
    return h;
  }

  protected buildRequest(req: ChatRequest, key: string | null) {
    const body: Record<string, unknown> = {
      model: this.config.model,
      messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
      stream: req.stream,
    };
    if (req.opts.temperature !== undefined) body.temperature = req.opts.temperature;
    if (req.opts.maxTokens !== undefined) body.max_tokens = req.opts.maxTokens;
    if (req.json && this.jsonMode === "json_object") body.response_format = { type: "json_object" };
    if (req.json && this.jsonMode === "json_schema" && req.json.schema) {
      body.response_format = {
        type: "json_schema",
        json_schema: { name: "answer", schema: req.json.schema, strict: false },
      };
    }
    return {
      url: `${this.base()}/chat/completions`,
      init: { method: "POST", headers: this.headers(key), body: JSON.stringify(body), signal: req.opts.signal },
    };
  }

  protected async *readStream(res: AIHttpResponse, signal?: AbortSignal): AsyncIterable<ProviderChunk> {
    for await (const ev of readSse(readLines(res, signal))) {
      if (ev.data === "[DONE]") return;
      let json: unknown;
      try {
        json = JSON.parse(ev.data);
      } catch {
        throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "broken stream chunk" });
      }
      const parsed = ChunkSchema.safeParse(json);
      if (!parsed.success) throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "unexpected chunk" });
      const chunk = parsed.data;
      if (chunk.error) throwEmbedded(chunk.error);
      const choice = chunk.choices?.[0];
      if (choice?.finish_reason === "error") throw new AIError("unavailable", AI_MESSAGES.unavailable);
      yield {
        text: textOf(choice?.delta?.content),
        usage: toUsage(chunk.model, chunk.usage ?? chunk.x_groq?.usage),
      };
    }
  }

  protected readCompletion(body: unknown) {
    const parsed = CompletionSchema.safeParse(body);
    if (!parsed.success) throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "unexpected response" });
    if (parsed.data.error) throwEmbedded(parsed.data.error);
    const choice = parsed.data.choices?.[0];
    if (!choice) throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "no choices" });
    return { text: textOf(choice.message?.content), usage: toUsage(parsed.data.model, parsed.data.usage) };
  }

  protected readError(body: unknown): ProviderErrorInfo {
    return openAIErrorInfo(body, this.now());
  }

  /** `GET {baseUrl}/models`: LM Studio's loaded models, a provider's catalogue. */
  async listModels(): Promise<{ id: string; label: string }[]> {
    const res = await this.send((key) => ({
      url: `${this.base()}/models`,
      init: { method: "GET", headers: this.headers(key) },
    }));
    const parsed = ModelsSchema.safeParse(await res.json<unknown>());
    if (!parsed.success) throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "unexpected model list" });
    return parsed.data.data.map((m) => ({ id: m.id, label: m.id }));
  }
}
