import type { CoachResult, StreamEvent } from "@dt/core";
import { CoachResultSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import { type JsonMode, OpenAICompatibleClient } from "../src/adapters/openai-compatible.js";
import { type AIError, isAIError } from "../src/errors.js";
import { type PresetId, configFromPreset } from "../src/presets.js";
import { type FakeReply, TEST_KEY, fixture, getKey, queuedHttp } from "./fake-http.js";

const messages = [
  { role: "system" as const, content: "Du bist ein freundlicher Nachbar." },
  { role: "user" as const, content: "Hallo!" },
];

function client(
  preset: PresetId,
  opts: { jsonMode?: JsonMode; local?: boolean; now?: () => number },
  ...replies: FakeReply[]
) {
  const fake = queuedHttp(...replies);
  const config = configFromPreset(preset, preset === "lmstudio" ? { model: "qwen3-14b" } : {});
  const c = new OpenAICompatibleClient(
    config,
    { http: fake.http, getKey: opts.local ? async () => null : getKey, now: opts.now },
    { jsonMode: opts.jsonMode, local: opts.local },
  );
  return { client: c, calls: fake.calls };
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

const text = (events: StreamEvent[]) =>
  events
    .filter((e) => e.type === "delta")
    .map((e) => (e as { text: string }).text)
    .join("");

describe("OpenAICompatibleClient with documentation-based fixtures", () => {
  it("streams SSE chunks (OpenRouter comments, [DONE]) with a bearer key and usage", async () => {
    const { client: c, calls } = client(
      "openrouter",
      { jsonMode: "json_schema" },
      { body: fixture("openai/stream.sse") },
    );
    const events = await collect(c.stream(messages, { temperature: 0.8, maxTokens: 300 }));
    expect(text(events)).toBe("Guten Tag, was darf es für Sie sein?");
    expect(events.at(-1)).toEqual({
      type: "done",
      usage: { model: "openai/gpt-oss-120b", provider: "openrouter", inputTokens: 9, outputTokens: 11 },
    });
    expect(calls[0]?.url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(calls[0]?.init.headers?.authorization).toBe(`Bearer ${TEST_KEY}`);
    expect(calls[0]?.body).toEqual({
      model: "openrouter/free",
      messages,
      stream: true,
      temperature: 0.8,
      max_tokens: 300,
    });
  });

  it("reads Groq's usage from x_groq", async () => {
    const { client: c } = client("groq", { jsonMode: "json_object" }, { body: fixture("openai/stream-groq.sse") });
    const events = await collect(c.stream(messages));
    expect(text(events)).toBe("Hallo!");
    expect(events.at(-1)).toMatchObject({ usage: { inputTokens: 9, outputTokens: 3, provider: "groq" } });
  });

  it("turns an error in the middle of a stream into one error event", async () => {
    const { client: c } = client("openrouter", {}, { body: fixture("openai/stream-error.sse") });
    const events = await collect(c.stream(messages));
    expect(events).toEqual([
      { type: "delta", text: "Guten " },
      expect.objectContaining({ type: "error", code: "unavailable" }),
    ]);
  });

  it("JSON mode per provider: json_schema, json_object (schema in the instruction) or none", async () => {
    const schemaCall = client("openrouter", { jsonMode: "json_schema" }, { body: fixture("openai/json-reply.json") });
    await schemaCall.client.json<CoachResult>(messages, CoachResultSchema);
    const rf = schemaCall.calls[0]?.body?.response_format as { type: string; json_schema: { schema: unknown } };
    expect(rf.type).toBe("json_schema");
    expect(rf.json_schema.schema).toMatchObject({ type: "object" });

    const objectCall = client("mistral", { jsonMode: "json_object" }, { body: fixture("openai/json-reply.json") });
    expect((await objectCall.client.json<CoachResult>(messages, CoachResultSchema)).goalsDone).toEqual(["g1"]);
    expect(objectCall.calls[0]?.body?.response_format).toEqual({ type: "json_object" });
    const sys = (objectCall.calls[0]?.body?.messages as { content: string }[])[0]?.content;
    expect(sys).toMatch(/JSON Schema/);

    const noneCall = client("custom", { jsonMode: "none" }, { body: fixture("openai/json-reply.json") });
    await noneCall.client.json<CoachResult>(messages, CoachResultSchema);
    expect(noneCall.calls[0]?.body?.response_format).toBeUndefined();
  });

  it("repairs fenced JSON with comments and trailing commas from a local model", async () => {
    const { client: c, calls } = client("lmstudio", { local: true }, { body: fixture("openai/malformed-json.json") });
    expect((await c.json<CoachResult>(messages, CoachResultSchema)).hints).toHaveLength(3);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.init.headers?.authorization).toBeUndefined();
    expect(calls[0]?.url).toBe("http://localhost:1234/v1/chat/completions");
  });

  it("maps 401 (OpenAI style and Mistral style) to auth", async () => {
    for (const body of [fixture("openai/error-401.json"), fixture("openai/mistral-401.json")]) {
      const { client: c } = client("mistral", {}, { status: 401, body });
      const err = await rejection(c.json(messages, {}));
      expect(err.code).toBe("auth");
      expect(err.status).toBe(401);
    }
  });

  it("429 with retry-after: rate_limited, the wait in the message, no request until it passed", async () => {
    let now = 5_000;
    const { client: c, calls } = client(
      "groq",
      { now: () => now },
      { status: 429, body: fixture("openai/error-429.json"), headers: { "retry-after": "2" } },
      { body: fixture("openai/stream-groq.sse") },
    );
    const first = await collect(c.stream(messages));
    expect(first[0]).toMatchObject({ type: "error", code: "rate_limited" });
    expect((first[0] as { message: string }).message).toMatch(/in etwa 2 Sekunden/);
    expect((await collect(c.stream(messages)))[0]).toMatchObject({ code: "rate_limited" });
    expect(calls).toHaveLength(1);
    now += 2_000;
    expect(text(await collect(c.stream(messages)))).toBe("Hallo!");
    expect(calls).toHaveLength(2);
  });

  it("OpenRouter's daily free limit: reset time from error.metadata.headers", async () => {
    const reset = 1_760_918_400_000;
    const { client: c } = client(
      "openrouter",
      { now: () => reset - 3_600_000 * 10 },
      { status: 429, body: fixture("openai/openrouter-429-daily.json") },
    );
    const err = await rejection(c.json(messages, {}));
    expect(err.code).toBe("rate_limited");
    expect(err.retryAfterMs).toBe(3_600_000 * 10);
    expect(err.message).toMatch(/Tageslimit/);
  });

  it("maps 5xx and errors inside a 200 answer to unavailable", async () => {
    const server = client("cerebras", {}, { status: 500, body: fixture("openai/error-500.json") });
    expect((await rejection(server.client.json(messages, {}))).code).toBe("unavailable");
    const embedded = client("openrouter", {}, { body: fixture("openai/openrouter-200-error.json") });
    const err = await rejection(embedded.client.json(messages, {}));
    expect(err.code).toBe("unavailable");
    expect(err.status).toBe(502);
  });

  it("explains local network failures differently", async () => {
    const c = new OpenAICompatibleClient(
      configFromPreset("lmstudio", { model: "qwen3-14b" }),
      {
        http: async () => {
          throw new TypeError("Failed to fetch");
        },
      },
      { local: true },
    );
    const [event] = await collect(c.stream(messages));
    expect(event).toMatchObject({ type: "error", code: "network" });
    expect((event as { message: string }).message).toMatch(/auf deinem Computer/);
  });

  it("lists models (LM Studio's loaded models)", async () => {
    const { client: c, calls } = client("lmstudio", { local: true }, { body: fixture("openai/models.json") });
    expect((await c.listModels()).map((m) => m.id)).toEqual(["qwen3-14b", "gemma-3-12b-it"]);
    expect(calls[0]?.url).toBe("http://localhost:1234/v1/models");
  });

  it("is not configured without a model or, for cloud providers, without a key reference", () => {
    const http = queuedHttp().http;
    expect(new OpenAICompatibleClient(configFromPreset("lmstudio"), { http }, { local: true }).configured()).toBe(
      false,
    );
    const { keyRef: _k, ...noKey } = configFromPreset("groq");
    expect(new OpenAICompatibleClient(noKey, { http }).configured()).toBe(false);
    expect(new OpenAICompatibleClient(configFromPreset("groq"), { http }).configured()).toBe(true);
  });
});
