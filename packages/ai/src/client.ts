import type { AIClient, AIProviderConfig, ChatMessage, HelperLang, StreamEvent } from "@dt/core";
import { AIError, isSafeParser } from "./errors.js";

type CallOptions = {
  temperature?: number | undefined;
  maxTokens?: number | undefined;
  signal?: AbortSignal | undefined;
};

export class NoAIClient implements AIClient {
  configured(): boolean {
    return false;
  }

  provider(): AIProviderConfig | null {
    return null;
  }

  async *stream(_messages: ChatMessage[], _opts?: CallOptions): AsyncIterable<StreamEvent> {
    yield {
      type: "error",
      code: "not_configured",
      message: "Kein KI-Anbieter konfiguriert.",
    };
  }

  async json<T>(_messages: ChatMessage[], _schema: unknown, _opts?: CallOptions): Promise<T> {
    throw new AIError("not_configured", "Kein KI-Anbieter konfiguriert.");
  }

  async translate(_text: string, _to: HelperLang): Promise<string> {
    throw new AIError("not_configured", "Kein KI-Anbieter konfiguriert.");
  }
}

export interface MockAIClientOptions {
  provider?: AIProviderConfig;
  streamResponses?: string[];
  /** Raw model outputs, replayed in order. Like a real client, an invalid output is retried once with the next one. */
  jsonResponses?: unknown[];
  translations?: Record<string, string>;
}

export class MockAIClient implements AIClient {
  private customProvider: AIProviderConfig;
  private streamQueue: string[] = [];
  private jsonQueue: unknown[] = [];
  private translationMap: Record<string, string> = {};

  public recordedStreamCalls: { messages: ChatMessage[] }[] = [];
  public recordedJsonCalls: { messages: ChatMessage[]; schema: unknown }[] = [];
  public recordedTranslateCalls: { text: string; to: HelperLang }[] = [];

  constructor(opts?: MockAIClientOptions) {
    this.customProvider = opts?.provider ?? {
      id: "mock",
      kind: "openai-compatible",
      roles: ["chat", "json", "translate"],
      webCompatible: true,
    };
    if (opts?.streamResponses) {
      this.streamQueue = [...opts.streamResponses];
    }
    if (opts?.jsonResponses) {
      this.jsonQueue = [...opts.jsonResponses];
    }
    if (opts?.translations) {
      this.translationMap = { ...opts.translations };
    }
  }

  configured(): boolean {
    return true;
  }

  provider(): AIProviderConfig | null {
    return this.customProvider;
  }

  async *stream(messages: ChatMessage[], _opts?: CallOptions): AsyncIterable<StreamEvent> {
    this.recordedStreamCalls.push({ messages });
    const text = this.streamQueue.shift() ?? "Mock streaming response";

    // Split text into words to simulate streaming chunks
    const chunks = text.split(" ");
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i] + (i < chunks.length - 1 ? " " : "");
      yield { type: "delta", text: chunk };
    }

    yield {
      type: "done",
      usage: {
        inputTokens: 10,
        outputTokens: text.length,
        model: "mock-model",
        provider: "mock",
      },
    };
  }

  async json<T>(messages: ChatMessage[], schema: unknown, _opts?: CallOptions): Promise<T> {
    this.recordedJsonCalls.push({ messages, schema });
    if (this.jsonQueue.length === 0) {
      throw new Error("MockAIClient: no JSON response queued.");
    }
    let lastError = "";
    for (let attempt = 0; attempt < 2 && this.jsonQueue.length > 0; attempt++) {
      const output = this.jsonQueue.shift();
      if (!isSafeParser(schema)) return output as T;
      const parsed = schema.safeParse(output);
      if (parsed.success) return parsed.data as T;
      lastError = parsed.error.message;
    }
    throw new AIError("bad_output", `Die KI-Antwort hatte nicht das erwartete Format. ${lastError}`);
  }

  async translate(text: string, to: HelperLang): Promise<string> {
    this.recordedTranslateCalls.push({ text, to });
    const key = `${to}:${text}`;
    return this.translationMap[key] ?? `[${to}] ${text}`;
  }
}
