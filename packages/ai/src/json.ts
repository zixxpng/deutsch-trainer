import type { ChatMessage } from "@dt/core";
import type { ZodTypeAny } from "zod";
import { AIError, isSafeParser } from "./errors.js";
import { AI_MESSAGES } from "./messages.js";

/**
 * Pulls the JSON out of a model reply: the first fenced block if there is one, otherwise the span from the first
 * "{" or "[" to the last matching closer (drops "Here is the JSON:" and similar prose).
 */
export function extractJson(text: string): string {
  let t = text.replace(/^﻿/, "").trim();
  const fence = /```(?:json|JSON)?\s*\n?([\s\S]*?)```/.exec(t);
  if (fence?.[1] !== undefined) t = fence[1].trim();
  if (t.startsWith("{") || t.startsWith("[")) return t;
  const obj = t.indexOf("{");
  const arr = t.indexOf("[");
  const start = obj === -1 ? arr : arr === -1 ? obj : Math.min(obj, arr);
  if (start === -1) return t;
  const end = t.lastIndexOf(t[start] === "{" ? "}" : "]");
  return end > start ? t.slice(start, end + 1) : t.slice(start);
}

/** Removes trailing commas and // or /* *\/ comments outside strings; leaves string contents untouched. */
export function repairJson(text: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i] as string;
    if (inString) {
      out += c;
      if (c === "\\") {
        out += text[i + 1] ?? "";
        i += 1;
      } else if (c === '"') {
        inString = false;
      }
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
    } else if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
    } else if (c === "/" && text[i + 1] === "*") {
      const close = text.indexOf("*/", i + 2);
      i = close === -1 ? text.length : close + 1;
    } else if (c === ",") {
      let j = i + 1;
      while (j < text.length && /\s/.test(text[j] as string)) j += 1;
      if (text[j] !== "}" && text[j] !== "]") out += c;
    } else {
      out += c;
    }
  }
  return out;
}

export type JsonOutcome<T> = { ok: true; data: T } | { ok: false; error: string };

function summarizeZod(error: { issues?: { path: (string | number)[]; message: string }[]; message: string }): string {
  const issues = error.issues ?? [];
  if (issues.length === 0) return error.message.slice(0, 300);
  return issues
    .slice(0, 5)
    .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("; ");
}

/** Parses (repairing if needed) and validates a model reply. */
export function parseJsonOutput<T>(text: string, schema: unknown): JsonOutcome<T> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    try {
      value = JSON.parse(repairJson(extractJson(text)));
    } catch (e) {
      return { ok: false, error: `invalid JSON (${(e as Error).message})` };
    }
  }
  if (!isSafeParser(schema)) return { ok: true, data: value as T };
  const parsed = schema.safeParse(value);
  if (parsed.success) return { ok: true, data: parsed.data as T };
  return { ok: false, error: `does not match the schema: ${summarizeZod(parsed.error as never)}` };
}

const schemaCache = new WeakMap<object, Record<string, unknown> | null>();

/** JSON Schema of a Zod schema for providers with structured output; null for anything else. */
export async function toJsonSchema(schema: unknown): Promise<Record<string, unknown> | null> {
  if (!isSafeParser(schema) || typeof (schema as { _def?: unknown })._def !== "object") return null;
  const cached = schemaCache.get(schema);
  if (cached !== undefined) return cached;
  let out: Record<string, unknown> | null = null;
  try {
    const { zodToJsonSchema } = await import("zod-to-json-schema");
    const { $schema: _drop, ...rest } = zodToJsonSchema(schema as unknown as ZodTypeAny, {
      $refStrategy: "none",
      target: "jsonSchema7",
    }) as Record<string, unknown>;
    out = rest;
  } catch {
    out = null;
  }
  schemaCache.set(schema, out);
  return out;
}

/** System instruction added to JSON calls (technical, for the model; feature prompts stay in prompts/<feature>). */
export function jsonInstruction(jsonSchema: Record<string, unknown> | null, includeSchema: boolean): string {
  const base = "Reply with a single JSON value only: no explanations, no Markdown, no code fences.";
  return includeSchema && jsonSchema ? `${base} It must match this JSON Schema:\n${JSON.stringify(jsonSchema)}` : base;
}

export function retryInstruction(error: string): string {
  return `Your previous reply could not be used: ${error}. Reply again with the corrected JSON only.`;
}

/**
 * The JSON contract of AIClient.json: one request, and if the reply can't be parsed or validated, exactly one
 * retry that shows the model its error; then bad_output. Provider errors (rate limit, auth …) are never retried.
 */
export async function jsonWithRetry<T>(opts: {
  messages: ChatMessage[];
  schema: unknown;
  complete: (messages: ChatMessage[]) => Promise<string>;
}): Promise<T> {
  let messages = opts.messages;
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await opts.complete(messages);
    const outcome = parseJsonOutput<T>(text, opts.schema);
    if (outcome.ok) return outcome.data;
    lastError = outcome.error;
    messages = [
      ...opts.messages,
      { role: "assistant", content: text },
      { role: "user", content: retryInstruction(outcome.error) },
    ];
  }
  throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: lastError.slice(0, 500) });
}
