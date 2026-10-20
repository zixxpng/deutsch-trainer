import type { CoachResult, StreamEvent } from "@dt/core";
import { CoachResultSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import { GeminiClient } from "../src/adapters/gemini.js";
import type { AIError } from "../src/errors.js";
import { isAIError } from "../src/errors.js";
import { configFromPreset } from "../src/presets.js";
import { TEST_KEY, fixture, getKey, queuedHttp } from "./fake-http.js";

const messages = [
  { role: "system" as const, content: "Du bist Verkäuferin in einer Bäckerei." },
  { role: "user" as const, content: "Hallo!" },
  { role: "assistant" as const, content: "Guten Tag!" },
  { role: "user" as const, content: "Ich hätte gern ein Brot." },
];

function client(...replies: Parameters<typeof queuedHttp>) {
  const fake = queuedHttp(...replies);
  let now = 1_000_000;
  const c = new GeminiClient(configFromPreset("gemini"), { http: fake.http, getKey, now: () => now });
  const tick = (ms: number) => {
    now += ms;
  };
  return { client: c, calls: fake.calls, tick };
}

async function collect(stream: AsyncIterable<StreamEvent>) {
  const events: StreamEvent[] = [];
  for await (const e of stream) events.push(e);
  return events;
}

async function rejection(p: Promise<unknown>): Promise<AIError> {
  const e = await p.then(
    () => null,
    (err: unknown) => err,
  );
  if (!isAIError(e)) throw new Error(`expected an AIError, got ${String(e)}`);
  return e;
}

describe("GeminiClient with documentation-based fixtures", () => {
  it("streams via SSE, sends the key in a header and the system text as systemInstruction", async () => {
    const { client: c, calls } = client({ body: fixture("gemini/stream.sse"), chunkSize: 5 });
    const events = await collect(c.stream(messages, { temperature: 0.7, maxTokens: 200 }));
    expect(
      events
        .filter((e) => e.type === "delta")
        .map((e) => (e as { text: string }).text)
        .join(""),
    ).toBe("Guten Tag, was darf es für Sie sein?");
    expect(events.at(-1)).toEqual({
      type: "done",
      usage: { model: "gemini-3.8-flash", provider: "gemini", inputTokens: 9, outputTokens: 11 },
    });
    const req = calls[0];
    expect(req?.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:streamGenerateContent?alt=sse",
    );
    expect(req?.url).not.toContain(TEST_KEY);
    expect(req?.init.headers?.["x-goog-api-key"]).toBe(TEST_KEY);
    expect(req?.body).toEqual({
      contents: [
        { role: "user", parts: [{ text: "Hallo!" }] },
        { role: "model", parts: [{ text: "Guten Tag!" }] },
        { role: "user", parts: [{ text: "Ich hätte gern ein Brot." }] },
      ],
      systemInstruction: { parts: [{ text: "Du bist Verkäuferin in einer Bäckerei." }] },
      generationConfig: { temperature: 0.7, maxOutputTokens: 200 },
    });
  });

  it("streams without a body stream too (plain v1 bridge)", async () => {
    const { client: c } = client({ body: fixture("gemini/stream.sse"), stream: false });
    const events = await collect(c.stream(messages));
    expect(events.map((e) => e.type)).toEqual(["delta", "delta", "done"]);
  });

  it("JSON mode: responseMimeType and responseJsonSchema from the Zod schema", async () => {
    const { client: c, calls } = client({ body: fixture("gemini/json-reply.json") });
    const result = await c.json<CoachResult>(messages, CoachResultSchema);
    expect(result).toMatchObject({ goalsDone: ["g1"] });
    const req = calls[0];
    expect(req?.url).toMatch(/:generateContent$/);
    const config = req?.body?.generationConfig as Record<string, unknown>;
    expect(config.responseMimeType).toBe("application/json");
    expect(config.responseJsonSchema).toMatchObject({
      type: "object",
      required: ["corrections", "goalsDone", "hints"],
    });
    expect(JSON.stringify(req?.body?.systemInstruction)).toContain("single JSON value");
  });

  it("repairs code fences and trailing commas without a second request", async () => {
    const { client: c, calls } = client({ body: fixture("gemini/malformed-json.json") });
    expect((await c.json<CoachResult>(messages, CoachResultSchema)).hints).toHaveLength(3);
    expect(calls).toHaveLength(1);
  });

  it("retries once with the error, then gives up with bad_output", async () => {
    const broken = JSON.stringify({
      candidates: [{ content: { parts: [{ text: "Leider weiß ich das nicht." }] }, finishReason: "STOP" }],
    });
    const { client: c, calls } = client({ body: broken }, { body: broken });
    const err = await rejection(c.json<CoachResult>(messages, CoachResultSchema));
    expect(err.code).toBe("bad_output");
    expect(calls).toHaveLength(2);
    const retry = calls[1]?.body?.contents as { role: string; parts: { text: string }[] }[];
    expect(retry.at(-1)?.parts[0]?.text).toMatch(/could not be used: invalid JSON/);
  });

  it("maps an invalid key (HTTP 400 with API_KEY_INVALID) to auth without leaking the key", async () => {
    const { client: c } = client({ status: 400, body: fixture("gemini/error-400-api-key.json") });
    const err = await rejection(c.json<CoachResult>(messages, CoachResultSchema));
    expect(err.code).toBe("auth");
    expect(err.message).toMatch(/Schlüssel wurde abgelehnt/);
    expect(`${err.message} ${err.detail}`).not.toContain(TEST_KEY);
  });

  it("maps the region restriction to unavailable with its own message", async () => {
    const { client: c } = client({ status: 400, body: fixture("gemini/error-400-location.json") });
    const err = await rejection(c.json(messages, {}));
    expect(err.code).toBe("unavailable");
    expect(err.message).toMatch(/Region/);
  });

  it("429: reads RetryInfo, says how long to wait and blocks calls until then (no loop)", async () => {
    const {
      client: c,
      calls,
      tick,
    } = client({ status: 429, body: fixture("gemini/error-429-retry.json") }, { body: fixture("gemini/stream.sse") });
    const events = await collect(c.stream(messages));
    expect(events).toEqual([expect.objectContaining({ type: "error", code: "rate_limited" })]);
    expect((events[0] as { message: string }).message).toMatch(/in etwa 34 Sekunden/);
    const blocked = await rejection(c.json(messages, {}));
    expect(blocked.code).toBe("rate_limited");
    expect(calls).toHaveLength(1);
    tick(34_000);
    expect((await collect(c.stream(messages))).at(-1)?.type).toBe("done");
    expect(calls).toHaveLength(2);
  });

  it("429 for the daily free quota says so", async () => {
    const { client: c } = client({ status: 429, body: fixture("gemini/error-429-daily.json") });
    const err = await rejection(c.json(messages, {}));
    expect(err.message).toMatch(/Tageslimit/);
    expect(err.retryAfterMs).toBe(52_000);
  });

  it("maps 503 to unavailable and a blocked prompt to bad_output", async () => {
    const overloaded = client({ status: 503, body: fixture("gemini/error-503.json") });
    expect((await rejection(overloaded.client.json(messages, {}))).code).toBe("unavailable");
    const blocked = client({ body: fixture("gemini/blocked.json") });
    const err = await rejection(blocked.client.json(messages, {}));
    expect(err.code).toBe("bad_output");
    expect(err.message).toMatch(/blockiert/);
  });

  it("reports network failures and missing keys", async () => {
    const offline = new GeminiClient(configFromPreset("gemini"), {
      http: async () => {
        throw new TypeError("Failed to fetch");
      },
      getKey,
    });
    expect(await collect(offline.stream(messages))).toEqual([
      expect.objectContaining({ type: "error", code: "network" }),
    ]);
    const noKey = new GeminiClient(configFromPreset("gemini"), { http: queuedHttp().http, getKey: async () => null });
    expect((await rejection(noKey.json(messages, {}))).code).toBe("not_configured");
  });

  it("lists the models that can generate text", async () => {
    const { client: c, calls } = client({ body: fixture("gemini/models.json") });
    expect(await c.listModels()).toEqual([
      { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash" },
      { id: "gemini-flash-latest", label: "Gemini Flash Latest" },
    ]);
    expect(calls[0]?.init.method).toBe("GET");
  });
});
