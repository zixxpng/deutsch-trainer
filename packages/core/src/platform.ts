// Section 7: Platform adapters

import type { LearnerState, LearningEvent } from "./learner.js";
import type { FeatureId, HelperLang, Level, SourceRef } from "./types.js";

export type BuildTarget = "app-desktop" | "app-android" | "web" | "single-file" | "claude-artifact";

/** Differences between builds live behind this bridge. */
export interface NativeBridge {
  target: BuildTarget;
  /** fetch that ignores CORS in the apps (Tauri http plugin) and is plain fetch on the web. */
  fetch(
    url: string,
    init?: {
      method?: string;
      headers?: Record<string, string>;
      body?: string;
      timeoutMs?: number;
    },
  ): Promise<{
    status: number;
    text(): Promise<string>;
    json<T>(): Promise<T>;
  }>;
  canFetchCrossOrigin(url: string): boolean; // false on the web for sources without CORS
  openExternal(url: string): Promise<void>; // YouTube app, original article
  pickFile(accept: string[]): Promise<File | null>;
  saveFile(name: string, data: Blob): Promise<boolean>;
  backupFolder?: {
    choose(): Promise<string | null>;
    write(name: string, data: Blob): Promise<void>;
  }; // apps only
  secureStore: {
    get(key: string): Promise<string | null>;
    set(key: string, value: string): Promise<void>;
    remove(key: string): Promise<void>;
  };
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type StreamEvent =
  | { type: "delta"; text: string }
  | { type: "done"; usage?: Usage }
  | { type: "error"; code: AIErrorCode; message: string };

export type AIErrorCode = "not_configured" | "rate_limited" | "auth" | "network" | "bad_output" | "unavailable";

export interface Usage {
  inputTokens?: number;
  outputTokens?: number;
  model: string;
  provider: string;
}

export interface AIProviderConfig {
  id: string; // "ollama", "lmstudio", "openrouter", "groq", "cerebras", "mistral", "custom-1", "claude-artifact", "chrome-translator"
  kind: "openai-compatible" | "ollama" | "claude-sample" | "chrome-translator";
  baseUrl?: string; // e.g. "http://localhost:11434", "https://openrouter.ai/api/v1"
  model?: string;
  keyRef?: string; // reference into NativeBridge.secureStore, never the key itself
  roles: ("chat" | "json" | "translate")[]; // what this provider is used for
  webCompatible: boolean; // usable from the web build (CORS)
}

export interface AIClient {
  configured(): boolean;
  provider(): AIProviderConfig | null;
  stream(
    messages: ChatMessage[],
    opts?: { temperature?: number; maxTokens?: number; signal?: AbortSignal },
  ): AsyncIterable<StreamEvent>;
  /** JSON output validated against a Zod schema; repairs or retries once, then throws "bad_output". */
  json<T>(
    messages: ChatMessage[],
    schema: unknown /* ZodType<T> */,
    opts?: { temperature?: number; maxTokens?: number; signal?: AbortSignal },
  ): Promise<T>;
  translate?(text: string, to: HelperLang): Promise<string>;
}

export interface ProgressStore {
  append(e: LearningEvent | LearningEvent[]): Promise<void>;
  query(q: {
    since?: number;
    feature?: FeatureId;
    itemKey?: string;
    limit?: number;
  }): Promise<LearningEvent[]>;
  state(): Promise<LearnerState>; // derived, cached
  subscribe(cb: (s: LearnerState) => void): () => void;
}

export interface BackupService {
  create(opts: {
    includeKeys: boolean;
    includeMedia: boolean;
  }): Promise<Blob>; // BackupFile (section 9) as JSON or zip
  restore(file: File, mode: "replace" | "merge"): Promise<{ events: number; cards: number }>;
  lastBackupAt(): Promise<number | null>;
}

export interface Lexicon {
  lookup(form: string): Promise<LexEntry[]>; // inflected forms resolve to lemmas
}

export interface LexEntry {
  lemma: string;
  pos: "noun" | "verb" | "adj" | "adv" | "prep" | "conj" | "pron" | "other";
  gender?: "m" | "f" | "n";
  plural?: string | null;
  genitive?: string;
  verb?: {
    present3: string;
    preterite: string;
    participle: string;
    aux: "haben" | "sein" | "both";
    separable?: string;
    reflexive?: boolean;
  };
  governs?: string[]; // "auf + A"
  ipa?: string;
  glosses: Partial<Record<HelperLang, string[]>>;
  examples?: { de: string; en?: string }[];
  frequencyRank?: number;
  level?: Level;
  source: SourceRef;
}
