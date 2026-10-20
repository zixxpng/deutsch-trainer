import { readFileSync } from "node:fs";
import type { AIHttp, AIHttpInit, AIHttpResponse } from "../src/http.js";

/** Reads a documentation-based fixture (see fixtures/README.md). */
export const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

export interface Recorded {
  url: string;
  init: AIHttpInit;
  body: Record<string, unknown> | undefined;
}

export interface FakeReply {
  status?: number;
  body: string;
  headers?: Record<string, string>;
  /** false: no body stream (a v1 bridge); the adapter must fall back to text(). */
  stream?: boolean;
  /** Bytes per chunk; small sizes split lines and UTF-8 characters across chunks. */
  chunkSize?: number;
}

export function respond(r: FakeReply): AIHttpResponse {
  const bytes = new TextEncoder().encode(r.body);
  const size = r.chunkSize ?? 7;
  const body =
    r.stream === false
      ? null
      : new ReadableStream<Uint8Array>({
          start(c) {
            for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size));
            c.close();
          },
        });
  return {
    status: r.status ?? 200,
    headers: new Headers(r.headers ?? {}),
    body,
    text: async () => r.body,
    json: async <T>() => JSON.parse(r.body) as T,
  };
}

/** An AIHttp that records requests and answers with the handler's replies. */
export function fakeHttp(handler: (req: Recorded) => FakeReply | Promise<FakeReply>) {
  const calls: Recorded[] = [];
  const http: AIHttp = async (url, init = {}) => {
    const req: Recorded = { url, init, body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(req);
    return respond(await handler(req));
  };
  return { http, calls };
}

/** Replies in order; fails the test when more requests arrive than replies were queued. */
export function queuedHttp(...replies: FakeReply[]) {
  return fakeHttp(() => {
    const next = replies.shift();
    if (!next) throw new Error("fake-http: no reply queued");
    return next;
  });
}

export const TEST_KEY = "AIza-test-key-000000000000000000";
export const getKey = async () => TEST_KEY;
