import type { AIErrorCode } from "@dt/core";

/** Error thrown by AIClient methods; `code` tells features which no-AI fallback or message to show. */
export class AIError extends Error {
  readonly code: AIErrorCode;

  constructor(code: AIErrorCode, message: string) {
    super(message);
    this.name = "AIError";
    this.code = code;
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
