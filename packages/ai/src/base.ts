import type { AIClient, AIProviderConfig, ChatMessage, StreamEvent, Usage } from "@dt/core";
import { AIError, isAIError } from "./errors.js";
import {
  type AIHttp,
  type AIHttpInit,
  type AIHttpResponse,
  isAbortError,
  isTimeoutError,
  redact,
  retryAfterFromHeaders,
} from "./http.js";
import { jsonInstruction, jsonWithRetry, toJsonSchema } from "./json.js";
import { ABORTED_MESSAGE, AI_MESSAGES, MODEL_NOT_FOUND_MESSAGE, rateLimitMessage } from "./messages.js";

export type CallOptions = {
  temperature?: number | undefined;
  maxTokens?: number | undefined;
  signal?: AbortSignal | undefined;
};

export interface ChatClientDeps {
  /** NativeBridge.fetch (see httpFromBridge). */
  http: AIHttp;
  /** Reads the learner's key from the secure store at call time (via config.keyRef). Never logged or cached. */
  getKey?: (() => Promise<string | null>) | undefined;
  now?: (() => number) | undefined;
  /** Until the response headers arrive; defaults: 60 s cloud, 180 s local (models load on the first call). */
  timeoutMs?: number | undefined;
}

/**
 * After a 429 with a wait time, further calls fail fast until it has passed: the app respects retry-after and
 * never retries in a loop. One gate per client (and so per provider).
 */
export class RateLimitGate {
  private until = 0;
  constructor(private readonly now: () => number = Date.now) {}

  block(ms: number): void {
    this.until = Math.max(this.until, this.now() + ms);
  }

  remainingMs(): number {
    return Math.max(0, this.until - this.now());
  }

  check(): void {
    const wait = this.remainingMs();
    if (wait > 0) throw new AIError("rate_limited", rateLimitMessage(wait), { retryAfterMs: wait });
  }
}

export interface ChatRequest {
  messages: ChatMessage[];
  opts: CallOptions;
  stream: boolean;
  /** Set for json(): the JSON Schema of the expected answer, null when it can't be derived. */
  json?: { schema: Record<string, unknown> | null } | undefined;
}

export interface ProviderChunk {
  text?: string | undefined;
  usage?: Omit<Usage, "provider"> | undefined;
}

/** What a provider's error body says, normalised. */
export interface ProviderErrorInfo {
  message?: string | undefined;
  retryAfterMs?: number | undefined;
  /** Daily quota (show "Tageslimit"). */
  daily?: boolean | undefined;
  /** Overrides the status mapping, e.g. Gemini reports a bad key as 400. */
  code?: AIError["code"] | undefined;
  userMessage?: string | undefined;
}

/** Maps an HTTP status to the contract's error codes with German messages. */
export function errorForStatus(status: number, info: ProviderErrorInfo, key?: string | null): AIError {
  const details = {
    status,
    retryAfterMs: info.retryAfterMs,
    detail: info.message ? redact(info.message, key) : undefined,
  };
  if (info.code) return new AIError(info.code, info.userMessage ?? AI_MESSAGES[info.code], details);
  if (status === 401 || status === 403) return new AIError("auth", AI_MESSAGES.auth, details);
  if (status === 402 || status === 429) {
    return new AIError("rate_limited", rateLimitMessage(info.retryAfterMs, info.daily), details);
  }
  if (status === 404) return new AIError("unavailable", MODEL_NOT_FOUND_MESSAGE, details);
  if (status === 408) return new AIError("network", AI_MESSAGES.network, details);
  return new AIError("unavailable", AI_MESSAGES.unavailable, details);
}

async function readBody(res: AIHttpResponse): Promise<unknown> {
  const text = await res.text().catch(() => "");
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Shared request, streaming, error and JSON logic. Adapters describe their wire format: how to build a request,
 * read a stream, read a completion and read an error body.
 */
export abstract class BaseChatClient implements AIClient {
  readonly gate: RateLimitGate;
  protected readonly config: AIProviderConfig;
  protected readonly deps: ChatClientDeps;
  protected readonly now: () => number;
  /** Shown for network failures (local providers explain OLLAMA_ORIGINS and co.). */
  protected networkMessage = AI_MESSAGES.network;
  protected requiresKey = true;
  protected defaultTimeoutMs = 60_000;
  /** Whether the provider gets the schema natively; otherwise it goes into the instruction. */
  protected nativeJsonSchema = false;

  constructor(config: AIProviderConfig, deps: ChatClientDeps) {
    this.config = config;
    this.deps = deps;
    this.now = deps.now ?? Date.now;
    this.gate = new RateLimitGate(this.now);
  }

  configured(): boolean {
    return !!this.config.model && (!this.requiresKey || !!this.config.keyRef);
  }

  provider(): AIProviderConfig {
    return this.config;
  }

  protected abstract buildRequest(req: ChatRequest, key: string | null): { url: string; init: AIHttpInit };
  protected abstract readStream(res: AIHttpResponse, signal?: AbortSignal): AsyncIterable<ProviderChunk>;
  protected abstract readCompletion(body: unknown): { text: string; usage?: Omit<Usage, "provider"> | undefined };
  protected abstract readError(body: unknown, res: AIHttpResponse): ProviderErrorInfo;

  protected async key(): Promise<string | null> {
    const key = this.deps.getKey ? await this.deps.getKey() : null;
    if (this.requiresKey && !key) throw new AIError("not_configured", AI_MESSAGES.not_configured);
    return key;
  }

  /** Sends a request with the rate-limit gate, key, timeout and error mapping applied. */
  protected async send(build: (key: string | null) => { url: string; init: AIHttpInit }): Promise<AIHttpResponse> {
    this.gate.check();
    const key = await this.key();
    const { url, init } = build(key);
    let res: AIHttpResponse;
    try {
      res = await this.deps.http(url, { timeoutMs: this.deps.timeoutMs ?? this.defaultTimeoutMs, ...init });
    } catch (e) {
      throw this.networkError(e);
    }
    if (res.status >= 200 && res.status < 300) return res;
    const info = this.readError(await readBody(res), res);
    const retryAfterMs = info.retryAfterMs ?? retryAfterFromHeaders(res.headers, this.now());
    const err = errorForStatus(res.status, { ...info, retryAfterMs }, key);
    if (err.code === "rate_limited" && retryAfterMs !== undefined) this.gate.block(retryAfterMs);
    throw err;
  }

  protected networkError(e: unknown): AIError {
    if (isAIError(e)) return e;
    if (isAbortError(e)) return new AIError("network", ABORTED_MESSAGE);
    if (isTimeoutError(e)) return new AIError("network", this.networkMessage, { detail: "timeout" });
    return new AIError("network", this.networkMessage, { detail: redact(String((e as Error)?.message ?? e)) });
  }

  protected usage(u: Omit<Usage, "provider"> | undefined): Usage {
    return { model: u?.model ?? this.config.model ?? "", provider: this.config.id, ...withoutModel(u) };
  }

  async *stream(messages: ChatMessage[], opts: CallOptions = {}): AsyncIterable<StreamEvent> {
    let usage: Omit<Usage, "provider"> | undefined;
    try {
      const res = await this.send((key) => this.buildRequest({ messages, opts, stream: true }, key));
      for await (const chunk of this.readStream(res, opts.signal)) {
        if (chunk.text) yield { type: "delta", text: chunk.text };
        if (chunk.usage) usage = { ...usage, ...chunk.usage };
      }
    } catch (e) {
      const err = this.networkError(e);
      yield { type: "error", code: err.code, message: err.message };
      return;
    }
    yield { type: "done", usage: this.usage(usage) };
  }

  /** One non-streamed reply as text. */
  protected async complete(req: Omit<ChatRequest, "stream">): Promise<string> {
    const res = await this.send((key) => this.buildRequest({ ...req, stream: false }, key));
    let body: unknown;
    try {
      body = await res.json<unknown>();
    } catch (e) {
      throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: String((e as Error).message) });
    }
    const out = this.readCompletion(body);
    // Provider-level errors inside a 200 (OpenRouter does this) surface as thrown AIErrors from readCompletion.
    return out.text;
  }

  async json<T>(messages: ChatMessage[], schema: unknown, opts: CallOptions = {}): Promise<T> {
    const jsonSchema = await toJsonSchema(schema);
    const instruction: ChatMessage = {
      role: "system",
      content: jsonInstruction(jsonSchema, !this.nativeJsonSchema),
    };
    return jsonWithRetry<T>({
      messages: [instruction, ...messages],
      schema,
      complete: (msgs) => this.complete({ messages: msgs, opts, json: { schema: jsonSchema } }),
    });
  }
}

function withoutModel(u: Omit<Usage, "provider"> | undefined): Partial<Usage> {
  if (!u) return {};
  const out: Partial<Usage> = {};
  if (u.inputTokens !== undefined) out.inputTokens = u.inputTokens;
  if (u.outputTokens !== undefined) out.outputTokens = u.outputTokens;
  return out;
}

/** Splits chat messages into the system text and the conversation (Gemini, some local models). */
export function splitSystem(messages: ChatMessage[]): { system: string; rest: ChatMessage[] } {
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
  return { system, rest: messages.filter((m) => m.role !== "system") };
}
