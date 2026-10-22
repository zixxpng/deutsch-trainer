import type { AIProviderConfig, Usage } from "@dt/core";
import { z } from "zod";
import {
  BaseChatClient,
  type ChatClientDeps,
  type ChatRequest,
  type ProviderChunk,
  type ProviderErrorInfo,
  errorForStatus,
  splitSystem,
} from "../base.js";
import { AIError } from "../errors.js";
import { type AIHttpInit, type AIHttpResponse, parseDuration, readLines, readSse } from "../http.js";
import { AI_MESSAGES, BLOCKED_MESSAGE, REGION_MESSAGE } from "../messages.js";

/** Gemini API (Google AI Studio), REST v1beta. Browser calls are supported; the key goes in a header, never the URL. */
export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

const PartSchema = z.object({ text: z.string().optional(), thought: z.boolean().optional() }).passthrough();
const ErrorBodySchema = z
  .object({
    code: z.number().optional(),
    message: z.string().optional(),
    status: z.string().optional(),
    details: z.array(z.record(z.unknown())).optional(),
  })
  .passthrough();
const ResponseSchema = z
  .object({
    candidates: z
      .array(
        z
          .object({
            content: z
              .object({ parts: z.array(PartSchema).optional() })
              .passthrough()
              .optional(),
            finishReason: z.string().optional(),
          })
          .passthrough(),
      )
      .optional(),
    promptFeedback: z.object({ blockReason: z.string().optional() }).passthrough().optional(),
    usageMetadata: z
      .object({ promptTokenCount: z.number().optional(), candidatesTokenCount: z.number().optional() })
      .passthrough()
      .optional(),
    modelVersion: z.string().optional(),
    error: ErrorBodySchema.optional(),
  })
  .passthrough();
const ModelsSchema = z.object({
  models: z
    .array(
      z
        .object({
          name: z.string(),
          displayName: z.string().optional(),
          supportedGenerationMethods: z.array(z.string()).optional(),
        })
        .passthrough(),
    )
    .default([]),
  nextPageToken: z.string().optional(),
});

const BLOCK_REASONS = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION"]);

export function geminiErrorInfo(body: unknown): ProviderErrorInfo {
  const parsed = z.object({ error: ErrorBodySchema }).safeParse(body);
  if (!parsed.success) return { message: typeof body === "string" ? body : undefined };
  const { message = "", status = "", details = [] } = parsed.data.error;
  const info: ProviderErrorInfo = { message };
  for (const d of details) {
    const type = String(d["@type"] ?? "");
    if (type.endsWith("RetryInfo") && typeof d.retryDelay === "string") info.retryAfterMs = parseDuration(d.retryDelay);
    if (type.endsWith("ErrorInfo") && d.reason === "API_KEY_INVALID") info.code = "auth";
    if (type.endsWith("QuotaFailure") && JSON.stringify(d.violations ?? "").includes("PerDay")) info.daily = true;
  }
  if (/api key not valid/i.test(message)) info.code = "auth";
  if (status === "FAILED_PRECONDITION" && /location/i.test(message)) {
    info.code = "unavailable";
    info.userMessage = REGION_MESSAGE;
  }
  return info;
}

/** Text of the first candidate, without thought parts; throws when the reply was blocked. */
function readResponse(raw: unknown, allowEmpty: boolean): { text: string; usage?: Omit<Usage, "provider"> } {
  const parsed = ResponseSchema.safeParse(raw);
  if (!parsed.success)
    throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "unexpected Gemini response" });
  const r = parsed.data;
  if (r.error) throw errorForStatus(r.error.code ?? 500, geminiErrorInfo({ error: r.error }));
  if (r.promptFeedback?.blockReason)
    throw new AIError("bad_output", BLOCKED_MESSAGE, { detail: r.promptFeedback.blockReason });
  const candidate = r.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
  if (!text && candidate?.finishReason && BLOCK_REASONS.has(candidate.finishReason)) {
    throw new AIError("bad_output", BLOCKED_MESSAGE, { detail: candidate.finishReason });
  }
  if (!text && !allowEmpty && !candidate) throw new AIError("bad_output", AI_MESSAGES.bad_output);
  const usage: Omit<Usage, "provider"> | undefined =
    r.usageMetadata || r.modelVersion
      ? {
          model: r.modelVersion ?? "",
          inputTokens: r.usageMetadata?.promptTokenCount,
          outputTokens: r.usageMetadata?.candidatesTokenCount,
        }
      : undefined;
  return usage ? { text, usage } : { text };
}

/**
 * Default provider (owner decision 1): the learner's free Google AI Studio key. Streaming via
 * `streamGenerateContent?alt=sse`, JSON via `responseMimeType` + `responseJsonSchema`.
 */
export class GeminiClient extends BaseChatClient {
  constructor(config: AIProviderConfig, deps: ChatClientDeps) {
    super(config, deps);
    this.nativeJsonSchema = true;
  }

  private base(): string {
    return (this.config.baseUrl || GEMINI_BASE_URL).replace(/\/+$/, "");
  }

  private headers(key: string | null): Record<string, string> {
    return { "content-type": "application/json", "x-goog-api-key": key ?? "" };
  }

  protected buildRequest(req: ChatRequest, key: string | null) {
    const model = (this.config.model ?? "").replace(/^models\//, "");
    const { system, rest } = splitSystem(req.messages);
    const generationConfig: Record<string, unknown> = {};
    if (req.opts.temperature !== undefined) generationConfig.temperature = req.opts.temperature;
    if (req.opts.maxTokens !== undefined) generationConfig.maxOutputTokens = req.opts.maxTokens;
    if (req.json) {
      generationConfig.responseMimeType = "application/json";
      if (req.json.schema) generationConfig.responseJsonSchema = req.json.schema;
    }
    const body: Record<string, unknown> = {
      contents: rest.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    if (Object.keys(generationConfig).length > 0) body.generationConfig = generationConfig;
    const method = req.stream ? "streamGenerateContent?alt=sse" : "generateContent";
    return {
      url: `${this.base()}/models/${encodeURIComponent(model)}:${method}`,
      init: { method: "POST", headers: this.headers(key), body: JSON.stringify(body), signal: req.opts.signal },
    };
  }

  protected async *readStream(res: AIHttpResponse, signal?: AbortSignal): AsyncIterable<ProviderChunk> {
    for await (const ev of readSse(readLines(res, signal))) {
      let json: unknown;
      try {
        json = JSON.parse(ev.data);
      } catch {
        throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "broken stream chunk" });
      }
      const { text, usage } = readResponse(json, true);
      yield { text, usage };
    }
  }

  protected readCompletion(body: unknown) {
    return readResponse(body, false);
  }

  protected readError(body: unknown): ProviderErrorInfo {
    return geminiErrorInfo(body);
  }

  protected override async send(
    build: (key: string | null) => { url: string; init: AIHttpInit },
  ): Promise<AIHttpResponse> {
    try {
      return await super.send(build);
    } catch (err) {
      if (err instanceof AIError && (err.code === "unavailable" || err.code === "rate_limited")) {
        // Fallback when a model is overloaded / unavailable (e.g. gemini-3.8-flash experiencing 503 high demand)
        const fallbackBuild = (key: string | null) => {
          const req = build(key);
          const fallbackUrl = req.url.includes("models/gemini-3.8-flash")
            ? req.url.replace("models/gemini-3.8-flash", "models/gemini-3.5-flash")
            : req.url.includes("models/gemini-3.5-flash")
              ? req.url.replace("models/gemini-3.5-flash", "models/gemini-3-flash-preview")
              : req.url;
          if (fallbackUrl !== req.url) {
            return { ...req, url: fallbackUrl };
          }
          return req;
        };
        try {
          return await super.send(fallbackBuild);
        } catch {
          throw err;
        }
      }
      throw err;
    }
  }

  /** Models this key can use for text generation, e.g. for the setup screen's model picker. */
  async listModels(): Promise<{ id: string; label: string }[]> {
    const res = await this.send((key) => ({
      url: `${this.base()}/models?pageSize=1000`,
      init: { method: "GET", headers: this.headers(key) },
    }));
    const parsed = ModelsSchema.safeParse(await res.json<unknown>());
    if (!parsed.success) throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: "unexpected model list" });
    return parsed.data.models
      .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes("generateContent"))
      .map((m) => {
        const id = m.name.replace(/^models\//, "");
        return { id, label: m.displayName ?? id };
      });
  }
}
