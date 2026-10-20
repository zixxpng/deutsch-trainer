import { describe, expect, it } from "vitest";
import { z } from "zod";
import { RateLimitGate, errorForStatus } from "../src/base.js";
import { isAIError } from "../src/errors.js";
import { httpFromBridge, parseDuration, readLines, readSse, redact, retryAfterFromHeaders } from "../src/http.js";
import { extractJson, jsonWithRetry, parseJsonOutput, repairJson, toJsonSchema } from "../src/json.js";
import { rateLimitMessage } from "../src/messages.js";
import { respond } from "./fake-http.js";

async function all<T>(it: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const x of it) out.push(x);
  return out;
}

describe("JSON helper", () => {
  it("extracts JSON from fences and prose", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(extractJson('Klar! Hier: {"a":{"b":2}} Viel Erfolg.')).toBe('{"a":{"b":2}}');
    expect(extractJson("Liste: [1, 2] fertig")).toBe("[1, 2]");
    expect(extractJson("﻿  [true]")).toBe("[true]");
    expect(extractJson("keine Daten")).toBe("keine Daten");
  });

  it("removes trailing commas and comments but never touches strings", () => {
    expect(JSON.parse(repairJson('{"a": [1, 2,], "b": {"c": 3,},}'))).toEqual({ a: [1, 2], b: { c: 3 } });
    expect(JSON.parse(repairJson('{"s": "Komma, }", // Kommentar\n "t": "a/*b*/c" /* weg */}'))).toEqual({
      s: "Komma, }",
      t: "a/*b*/c",
    });
    expect(JSON.parse(repairJson('{"q": "Er sagte: \\"Ja,\\" und ging.",}'))).toEqual({
      q: 'Er sagte: "Ja," und ging.',
    });
    expect(repairJson('{"u": "„Hallo“, sagte sie"}')).toBe('{"u": "„Hallo“, sagte sie"}');
  });

  it("parses, repairs and validates, with readable errors", () => {
    const schema = z.object({ answer: z.string(), score: z.number() });
    expect(parseJsonOutput('{"answer":"ja","score":1,"extra":true}', schema)).toEqual({
      ok: true,
      data: { answer: "ja", score: 1 },
    });
    expect(parseJsonOutput('```\n{"answer":"ja","score":1,}\n```', schema)).toMatchObject({ ok: true });
    const wrong = parseJsonOutput('{"answer":3}', schema);
    expect(wrong.ok).toBe(false);
    expect(!wrong.ok && wrong.error).toMatch(/answer: Expected string.*score: Required/);
    expect(parseJsonOutput("nicht json", schema)).toMatchObject({
      ok: false,
      error: expect.stringMatching(/^invalid JSON/),
    });
    expect(parseJsonOutput('{"x":1}', {})).toEqual({ ok: true, data: { x: 1 } });
  });

  it("retries exactly once with the error message, then bad_output", async () => {
    const seen: string[][] = [];
    const replies = ["kaputt", "immer noch kaputt", '{"ok":true}'];
    const call = jsonWithRetry({
      messages: [{ role: "user", content: "Frage" }],
      schema: z.object({ ok: z.boolean() }),
      complete: async (msgs) => {
        seen.push(msgs.map((m) => m.content));
        return replies.shift() as string;
      },
    });
    await expect(call).rejects.toSatisfy((e: unknown) => isAIError(e, "bad_output"));
    expect(seen).toHaveLength(2);
    expect(seen[1]).toEqual(["Frage", "kaputt", expect.stringMatching(/^Your previous reply could not be used/)]);
  });

  it("derives JSON Schemas from Zod schemas only", async () => {
    expect(await toJsonSchema(z.object({ a: z.enum(["x", "y"]) }))).toEqual({
      type: "object",
      properties: { a: { type: "string", enum: ["x", "y"] } },
      required: ["a"],
      additionalProperties: false,
    });
    expect(await toJsonSchema({ safeParse: () => ({ success: true, data: 1 }) })).toBeNull();
    expect(await toJsonSchema(null)).toBeNull();
  });
});

describe("HTTP helpers", () => {
  it("reads lines across chunk boundaries, CRLF and multi-byte characters", async () => {
    const body = "a: Grüße\r\nb: ö\n\nletzte";
    for (const chunkSize of [1, 2, 3, 100]) {
      expect(await all(readLines(respond({ body, chunkSize })))).toEqual(["a: Grüße", "b: ö", "", "letzte"]);
    }
    expect(await all(readLines(respond({ body, stream: false })))).toEqual(["a: Grüße", "b: ö", "", "letzte"]);
  });

  it("parses server-sent events (multi-line data, comments, event names)", async () => {
    const body = ": ping\n\nevent: update\ndata: eins\ndata: zwei\n\ndata:ohne Leerzeichen\n\ndata: offen";
    expect(await all(readSse(readLines(respond({ body }))))).toEqual([
      { event: "update", data: "eins\nzwei" },
      { event: "message", data: "ohne Leerzeichen" },
      { event: "message", data: "offen" },
    ]);
  });

  it("stops reading when the caller aborts", async () => {
    const controller = new AbortController();
    controller.abort(new DOMException("Stopp", "AbortError"));
    await expect(all(readLines(respond({ body: "x\ny" }), controller.signal))).rejects.toMatchObject({
      name: "AbortError",
    });
  });

  it("reads retry-after as seconds, HTTP date or milliseconds", () => {
    const now = Date.UTC(2026, 9, 19, 12);
    expect(retryAfterFromHeaders(new Headers({ "retry-after": "7" }), now)).toBe(7000);
    expect(retryAfterFromHeaders(new Headers({ "retry-after": new Date(now + 60_000).toUTCString() }), now)).toBe(
      60_000,
    );
    expect(retryAfterFromHeaders(new Headers({ "retry-after-ms": "1500" }), now)).toBe(1500);
    expect(retryAfterFromHeaders(new Headers({ "retry-after": "bald" }), now)).toBeUndefined();
    expect(retryAfterFromHeaders(undefined, now)).toBeUndefined();
    expect(parseDuration("34s")).toBe(34_000);
    expect(parseDuration("2m59.5s")).toBe(179_500);
    expect(parseDuration("1h")).toBe(3_600_000);
    expect(parseDuration("gleich")).toBeUndefined();
  });

  it("redacts keys from provider messages", () => {
    expect(redact("Incorrect API key provided: sk-abc123xyz456. Find your key", "sk-abc123xyz456")).toBe(
      "Incorrect API key provided: [Schlüssel]. Find your key",
    );
    expect(redact("key AIzaSyA-1234567890abcdef invalid")).toBe("key [Schlüssel] invalid");
    expect(redact("gsk_ABCDEFGH12345678 and csk-abcdefgh1234")).toBe("[Schlüssel] and [Schlüssel]");
    expect(redact("x".repeat(600))).toHaveLength(501);
  });

  it("calls the bridge's fetch", async () => {
    const seen: string[] = [];
    const http = httpFromBridge({
      fetch: async (url) => {
        seen.push(url);
        return { status: 204, text: async () => "", json: async <T>() => ({}) as T };
      },
    });
    expect((await http("https://example.org")).status).toBe(204);
    expect(seen).toEqual(["https://example.org"]);
  });
});

describe("errors and rate limits", () => {
  it("maps statuses to error codes", () => {
    expect(errorForStatus(401, {}).code).toBe("auth");
    expect(errorForStatus(403, {}).code).toBe("auth");
    expect(errorForStatus(402, {}).code).toBe("rate_limited");
    expect(errorForStatus(404, {}).code).toBe("unavailable");
    expect(errorForStatus(408, {}).code).toBe("network");
    expect(errorForStatus(422, {}).code).toBe("unavailable");
    expect(errorForStatus(529, {}).code).toBe("unavailable");
    expect(errorForStatus(400, { code: "auth" }).code).toBe("auth");
  });

  it("words wait times in German", () => {
    expect(rateLimitMessage(undefined)).toMatch(/später/);
    expect(rateLimitMessage(1_200)).toMatch(/in etwa 2 Sekunden/);
    expect(rateLimitMessage(150_000)).toMatch(/in etwa 3 Minuten/);
    expect(rateLimitMessage(7_200_000)).toMatch(/in ein paar Stunden/);
    expect(rateLimitMessage(12 * 3_600_000)).toMatch(/Tageslimit/);
    expect(rateLimitMessage(5_000, true)).toMatch(/Tageslimit/);
  });

  it("the gate blocks until the wait has passed", () => {
    let now = 0;
    const gate = new RateLimitGate(() => now);
    gate.check();
    gate.block(10_000);
    gate.block(1_000);
    expect(() => gate.check()).toThrow(/Limit/);
    now = 9_999;
    expect(gate.remainingMs()).toBe(1);
    now = 10_000;
    expect(() => gate.check()).not.toThrow();
  });
});
