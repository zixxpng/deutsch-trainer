import type { AIErrorCode } from "@dt/core";

export interface AIErrorDetails {
  /** HTTP status of the provider's answer, when there was one. */
  status?: number | undefined;
  /** How long the provider asked us to wait (rate limits). */
  retryAfterMs?: number | undefined;
  /** Provider's own message with keys redacted; for bug reports, never the main UI text. */
  detail?: string | undefined;
}

/** Error thrown by AIClient methods; `code` tells features which no-AI fallback or message to show. */
export class AIError extends Error {
  readonly code: AIErrorCode;
  readonly status: number | undefined;
  readonly retryAfterMs: number | undefined;
  readonly detail: string | undefined;

  constructor(code: AIErrorCode, message: string, details: AIErrorDetails = {}) {
    super(message);
    this.name = "AIError";
    this.code = code;
    this.status = details.status;
    this.retryAfterMs = details.retryAfterMs;
    this.detail = details.detail;
  }
}

export function isAIError(e: unknown, code?: AIErrorCode): e is AIError {
  return e instanceof AIError && (code === undefined || e.code === code);
}

interface SafeParser {
  safeParse(v: unknown): { success: true; data: unknown } | { success: false; error: { message: string } };
}

/** True for Zod schemas (and anything else with a compatible safeParse). */
export function isSafeParser(schema: unknown): schema is SafeParser {
  return typeof (schema as SafeParser | null)?.safeParse === "function";
}
