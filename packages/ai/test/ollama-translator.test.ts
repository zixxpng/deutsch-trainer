import type { CoachResult, StreamEvent } from "@dt/core";
import { CoachResultSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import {
  ChromeTranslatorClient,
  type TranslatorAvailability,
  type TranslatorFactoryLike,
  detectChromeTranslator,
} from "../src/adapters/chrome-translator.js";
import { OllamaClient } from "../src/adapters/ollama.js";
import { isAIError } from "../src/errors.js";
import { configFromPreset } from "../src/presets.js";
import { fixture, queuedHttp } from "./fake-http.js";

const messages = [{ role: "user" as const, content: "Hallo!" }];

async function collect(stream: AsyncIterable<StreamEvent>) {
  const events: StreamEvent[] = [];
  for await (const e of stream) events.push(e);
  return events;
}

function ollama(...replies: Parameters<typeof queuedHttp>) {
  const fake = queuedHttp(...replies);
  return {
    client: new OllamaClient(configFromPreset("ollama", { model: "gemma3:12b" }), { http: fake.http }),
    calls: fake.calls,
  };
}

describe("OllamaClient with documentation-based fixtures", () => {
  it("streams NDJSON from /api/chat without a key and reports usage", async () => {
    const { client, calls } = ollama({ body: fixture("ollama/stream.ndjson"), chunkSize: 3 });
    const events = await collect(client.stream(messages, { temperature: 0.2, maxTokens: 50 }));
    expect(
      events
        .filter((e) => e.type === "delta")
        .map((e) => (e as { text: string }).text)
        .join(""),
    ).toBe("Guten Tag, was darf es für Sie sein?");
    expect(events.at(-1)).toEqual({
      type: "done",
      usage: { model: "gemma3:12b", provider: "ollama", inputTokens: 9, outputTokens: 11 },
    });
    expect(calls[0]?.url).toBe("http://localhost:11434/api/chat");
    expect(calls[0]?.init.headers?.authorization).toBeUndefined();
    expect(calls[0]?.body).toEqual({
      model: "gemma3:12b",
      messages,
      stream: true,
      options: { temperature: 0.2, num_predict: 50 },
    });
  });

  it("JSON: passes the JSON Schema as format and validates the answer", async () => {
    const { client, calls } = ollama({ body: fixture("ollama/json-reply.json") });
    expect((await client.json<CoachResult>(messages, CoachResultSchema)).goalsDone).toEqual(["g1"]);
    expect(calls[0]?.body?.format).toMatchObject({ type: "object" });
    expect(calls[0]?.body?.stream).toBe(false);
  });

  it("falls back to format 'json' when there is no Zod schema", async () => {
    const { client, calls } = ollama({ body: fixture("ollama/json-reply.json") });
    await client.json(messages, {});
    expect(calls[0]?.body?.format).toBe("json");
  });

  it("maps a missing model (404) to unavailable with the model message", async () => {
    const { client } = ollama({ status: 404, body: fixture("ollama/error-404.json") });
    const err = await client.json(messages, {}).catch((e: unknown) => e);
    expect(isAIError(err, "unavailable")).toBe(true);
    expect((err as Error).message).toMatch(/Modell/);
  });

  it("explains that Ollama isn't reachable (not running, or origin not allowed)", async () => {
    const client = new OllamaClient(configFromPreset("ollama", { model: "gemma3:12b" }), {
      http: async () => {
        throw new TypeError("NetworkError when attempting to fetch resource.");
      },
    });
    const [event] = await collect(client.stream(messages));
    expect(event).toMatchObject({ type: "error", code: "network" });
    expect((event as { message: string }).message).toMatch(/erlaubt/);
  });

  it("lists installed models from /api/tags", async () => {
    const { client, calls } = ollama({ body: fixture("ollama/tags.json") });
    expect(await client.listModels()).toEqual([
      { id: "gemma3:12b", label: "gemma3:12b (12.2B)", sizeBytes: 8149190253 },
      { id: "qwen3:14b", label: "qwen3:14b (14.8B)", sizeBytes: 9276198565 },
    ]);
    expect(calls[0]?.url).toBe("http://localhost:11434/api/tags");
  });

  it("needs a chosen model to count as configured", () => {
    expect(new OllamaClient(configFromPreset("ollama"), { http: queuedHttp().http }).configured()).toBe(false);
  });
});

function fakeTranslatorApi(availability: TranslatorAvailability = "available") {
  const created: string[] = [];
  const factory: TranslatorFactoryLike = {
    async availability() {
      return availability;
    },
    async create(opts) {
      created.push(opts.targetLanguage);
      const target = new EventTarget();
      opts.monitor?.(target);
      target.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded: 1 }));
      return { translate: async (text: string) => `[${opts.targetLanguage}] ${text}` };
    },
  };
  return { factory, created };
}

describe("ChromeTranslatorClient", () => {
  it("is detected only where the Translator API exists", () => {
    expect(detectChromeTranslator({})).toBeNull();
    expect(detectChromeTranslator({ Translator: { availability() {} } })).toBeNull();
    const { factory } = fakeTranslatorApi();
    expect(detectChromeTranslator({ Translator: factory })).toBe(factory);
    expect(new ChromeTranslatorClient(null).configured()).toBe(false);
    expect(new ChromeTranslatorClient(null).provider()).toBeNull();
  });

  it("translates German into the helper language and reuses the translator per language", async () => {
    const { factory, created } = fakeTranslatorApi();
    const client = new ChromeTranslatorClient(factory);
    const progress: number[] = [];
    expect(await client.translate("der Tisch", "en", (p) => progress.push(p))).toBe("[en] der Tisch");
    expect(await client.translate("die Lampe", "en")).toBe("[en] die Lampe");
    expect(await client.translate("das Buch", "uk")).toBe("[uk] das Buch");
    expect(created).toEqual(["en", "uk"]);
    expect(progress).toEqual([1]);
    expect(client.provider()).toMatchObject({ kind: "chrome-translator", roles: ["translate"] });
  });

  it("reports unavailable languages and refuses chat", async () => {
    const client = new ChromeTranslatorClient(fakeTranslatorApi("unavailable").factory);
    expect(await client.availability("fa")).toBe("unavailable");
    await expect(client.translate("Hallo", "fa")).rejects.toSatisfy((e: unknown) => isAIError(e, "unavailable"));
    expect(await collect(client.stream(messages))).toEqual([
      expect.objectContaining({ type: "error", code: "unavailable" }),
    ]);
    await expect(client.json(messages, {})).rejects.toSatisfy((e: unknown) => isAIError(e, "unavailable"));
    await expect(new ChromeTranslatorClient(null).translate("Hallo", "en")).rejects.toSatisfy((e: unknown) =>
      isAIError(e, "not_configured"),
    );
  });
});
