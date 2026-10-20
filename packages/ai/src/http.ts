import type { NativeBridge } from "@dt/core";

/**
 * The HTTP function adapters call: `NativeBridge.fetch`, so CORS differences between builds stay in
 * `packages/platform`. `signal`, `headers` and `body` are the CCR-007 extensions; adapters work without them
 * (no incremental streaming, no retry-after header).
 */
export interface AIHttpInit {
  method?: string | undefined;
  headers?: Record<string, string> | undefined;
  body?: string | undefined;
  timeoutMs?: number | undefined;
  signal?: AbortSignal | undefined;
}

export interface AIHttpResponse {
  status: number;
  text(): Promise<string>;
  json<T>(): Promise<T>;
  headers?: { get(name: string): string | null } | undefined;
  body?: ReadableStream<Uint8Array> | null | undefined;
}

export type AIHttp = (url: string, init?: AIHttpInit) => Promise<AIHttpResponse>;

/** Uses the bridge's fetch for every provider request. */
export function httpFromBridge(bridge: Pick<NativeBridge, "fetch">): AIHttp {
  return (url, init) => bridge.fetch(url, init) as Promise<AIHttpResponse>;
}

/** Lines of a response body as they arrive (or all at once without a stream). Handles \n and \r\n. */
export async function* readLines(res: AIHttpResponse, signal?: AbortSignal): AsyncGenerator<string> {
  if (!res.body) {
    const text = await res.text();
    for (const line of text.split("\n")) yield line.endsWith("\r") ? line.slice(0, -1) : line;
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      if (signal?.aborted) throw signal.reason ?? new DOMException("Aborted", "AbortError");
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl = buffer.indexOf("\n");
      while (nl !== -1) {
        const line = buffer.slice(0, nl);
        buffer = buffer.slice(nl + 1);
        yield line.endsWith("\r") ? line.slice(0, -1) : line;
        nl = buffer.indexOf("\n");
      }
    }
    buffer += decoder.decode();
    if (buffer.length > 0) yield buffer.endsWith("\r") ? buffer.slice(0, -1) : buffer;
  } finally {
    // Stops the download when the caller leaves the loop early (e.g. "Stopp").
    reader.cancel().catch(() => {});
  }
}

/** Server-sent events: `data:` lines joined per event, comments (":") skipped. */
export async function* readSse(lines: AsyncIterable<string>): AsyncGenerator<{ event: string; data: string }> {
  let event = "message";
  let data: string[] = [];
  for await (const line of lines) {
    if (line === "") {
      if (data.length > 0) yield { event, data: data.join("\n") };
      event = "message";
      data = [];
      continue;
    }
    if (line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") data.push(value);
    else if (field === "event") event = value;
  }
  if (data.length > 0) yield { event, data: data.join("\n") };
}

/** Wait time from `retry-after` (seconds or HTTP date) or `retry-after-ms`; undefined when absent. */
export function retryAfterFromHeaders(
  headers: AIHttpResponse["headers"],
  now: number = Date.now(),
): number | undefined {
  if (!headers) return undefined;
  const ms = Number(headers.get("retry-after-ms"));
  if (Number.isFinite(ms) && ms > 0) return ms;
  const raw = headers.get("retry-after");
  if (!raw) return undefined;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(raw);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

/** "34s", "1.5s", "2m59.5s" → ms. */
export function parseDuration(text: string): number | undefined {
  const re = /(\d+(?:\.\d+)?)(ms|h|m|s)/g;
  let total = 0;
  let matched = false;
  for (const m of text.matchAll(re)) {
    matched = true;
    const n = Number(m[1]);
    total += m[2] === "h" ? n * 3_600_000 : m[2] === "m" ? n * 60_000 : m[2] === "s" ? n * 1000 : n;
  }
  return matched ? total : undefined;
}

const KEY_PATTERNS = [
  /\bAIza[0-9A-Za-z_-]{10,}/g,
  /\bsk-[0-9A-Za-z_*-]{8,}/g,
  /\bgsk_[0-9A-Za-z]{8,}/g,
  /\bcsk-[0-9A-Za-z]{8,}/g,
];

/** Removes the key (and anything that looks like an API key) from provider messages before they are kept. */
export function redact(text: string, key?: string | null): string {
  let out = key && key.length >= 4 ? text.split(key).join("[Schlüssel]") : text;
  for (const re of KEY_PATTERNS) out = out.replace(re, "[Schlüssel]");
  return out.length > 500 ? `${out.slice(0, 500)}…` : out;
}

export function isAbortError(e: unknown): boolean {
  const name = (e as { name?: string } | null)?.name;
  return name === "AbortError";
}

export function isTimeoutError(e: unknown): boolean {
  return (e as { name?: string } | null)?.name === "TimeoutError";
}
