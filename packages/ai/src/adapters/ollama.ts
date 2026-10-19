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
import { type AIHttpResponse, readLines } from "../http.js";
import { AI_MESSAGES, LOCAL_NETWORK_MESSAGE } from "../messages.js";

export const OLLAMA_BASE_URL = "http://localhost:11434";

const ChatSchema = z
  .object({
    model: z.string().optional(),
    message: z.object({ content: z.string().optional() }).passthrough().optional(),
    done: z.boolean().optional(),
    prompt_eval_count: z.number().optional(),
    eval_count: z.number().optional(),
    error: z.string().optional(),
  })
  .passthrough();
const TagsSchema = z.object({
  models: z
    .array(
      z
        .object({
          name: z.string(),
          size: z.number().optional(),
          details: z.object({ parameter_size: z.string().optional() }).passthrough().optional(),
        })
        .passthrough(),
    )
    .default([]),
});

export interface OllamaModel {
  id: string;
  label: string;
  sizeBytes?: number | undefined;
}

function read(raw: unknown): { text: string; usage?: Omit<Usage, "provider"> | undefined } {
  const parsed = ChatSchema.safeParse(raw);
  if (!parsed.success)
    throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "unexpected Ollama response" });
  const r = parsed.data;
  if (r.error) throw errorForStatus(/not found/i.test(r.error) ? 404 : 500, { message: r.error });
  const usage =
    r.done && (r.prompt_eval_count !== undefined || r.eval_count !== undefined)
      ? { model: r.model ?? "", inputTokens: r.prompt_eval_count, outputTokens: r.eval_count }
      : undefined;
  return { text: r.message?.content ?? "", usage };
}

/**
 * Ollama's native API on the learner's computer: `POST /api/chat` (NDJSON stream), `GET /api/tags` (installed
 * models), structured output via `format`. The web app needs the page's origin in OLLAMA_ORIGINS.
 */
export class OllamaClient extends BaseChatClient {
  constructor(config: AIProviderConfig, deps: ChatClientDeps) {
    super(config, deps);
    this.requiresKey = false;
    this.nativeJsonSchema = true;
    this.networkMessage = LOCAL_NETWORK_MESSAGE;
    this.defaultTimeoutMs = 180_000;
  }

  private base(): string {
    return (this.config.baseUrl || OLLAMA_BASE_URL).replace(/\/+$/, "");
  }

  private headers(key: string | null): Record<string, string> {
    const h: Record<string, string> = { "content-type": "application/json" };
    if (key) h.authorization = `Bearer ${key}`;
    return h;
  }

  protected buildRequest(req: ChatRequest, key: string | null) {
    const options: Record<string, number> = {};
    if (req.opts.temperature !== undefined) options.temperature = req.opts.temperature;
    if (req.opts.maxTokens !== undefined) options.num_predict = req.opts.maxTokens;
    const body: Record<string, unknown> = {
      model: this.config.model,
      messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
      stream: req.stream,
    };
    if (Object.keys(options).length > 0) body.options = options;
    if (req.json) body.format = req.json.schema ?? "json";
    return {
      url: `${this.base()}/api/chat`,
      init: { method: "POST", headers: this.headers(key), body: JSON.stringify(body), signal: req.opts.signal },
    };
  }

  protected async *readStream(res: AIHttpResponse, signal?: AbortSignal): AsyncIterable<ProviderChunk> {
    for await (const line of readLines(res, signal)) {
      if (!line.trim()) continue;
      let json: unknown;
      try {
        json = JSON.parse(line);
      } catch {
        throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "broken stream line" });
      }
      yield read(json);
    }
  }

  protected readCompletion(body: unknown) {
    return read(body);
  }

  protected readError(body: unknown): ProviderErrorInfo {
    const o = body as { error?: unknown } | null;
    return { message: typeof o?.error === "string" ? o.error : typeof body === "string" ? body : undefined };
  }

  /** Installed models (`ollama list`); the setup screen offers them and detects a running Ollama with it. */
  async listModels(): Promise<OllamaModel[]> {
    const res = await this.send((key) => ({
      url: `${this.base()}/api/tags`,
      init: { method: "GET", headers: this.headers(key) },
    }));
    const parsed = TagsSchema.safeParse(await res.json<unknown>());
    if (!parsed.success) throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "unexpected model list" });
    return parsed.data.models.map((m) => ({
      id: m.name,
      label: m.details?.parameter_size ? `${m.name} (${m.details.parameter_size})` : m.name,
      sizeBytes: m.size,
    }));
  }
}
