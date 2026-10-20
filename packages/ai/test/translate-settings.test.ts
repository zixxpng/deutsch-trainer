import { describe, expect, it } from "vitest";
import { LANGUAGE_NAMES, buildMessages, checkOutput } from "../prompts/translate/v1.js";
import {
  AIError,
  DEFAULT_AI_SETTINGS,
  MockAIClient,
  NoAIClient,
  activeProvider,
  configFromPreset,
  hashText,
  isAIError,
  nextCustomId,
  removeProvider,
  setActiveProvider,
  translate,
  translateDetailed,
  translationCacheKey,
  upsertProvider,
} from "../src/index.js";

function memoryCache() {
  const map = new Map<string, string>();
  return {
    map,
    get: async (k: string) => map.get(k),
    put: async (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe("translate task", () => {
  it("uses the device translator first and caches the result", async () => {
    const cache = memoryCache();
    const calls: string[] = [];
    const device = {
      translate: async (text: string) => {
        calls.push(text);
        return "The house is big.";
      },
    };
    const ai = new MockAIClient({ jsonResponses: [] });
    const first = await translateDetailed({ text: "Das Haus ist groß.", to: "en" }, { device, ai, cache });
    expect(first).toEqual({ text: "The house is big.", via: "device" });
    const second = await translateDetailed({ text: " Das Haus ist groß. ", to: "en" }, { device, ai, cache });
    expect(second).toEqual({ text: "The house is big.", via: "cache" });
    expect(calls).toHaveLength(1);
    expect(ai.recordedJsonCalls).toHaveLength(0);
  });

  it("falls back to the AI provider with a validated JSON answer", async () => {
    const device = {
      translate: async () => {
        throw new AIError("unavailable", "nicht verfügbar");
      },
    };
    const ai = new MockAIClient({ jsonResponses: [{ translation: "I am learning German." }] });
    const cache = memoryCache();
    const out = await translateDetailed({ text: "Ich lerne Deutsch.", to: "en" }, { device, ai, cache });
    expect(out).toEqual({ text: "I am learning German.", via: "ai" });
    expect(cache.map.get(translationCacheKey("Ich lerne Deutsch.", "en"))).toBe("I am learning German.");
    const sent = ai.recordedJsonCalls[0]?.messages ?? [];
    expect(sent[0]?.content).toContain("English");
    expect(sent[1]?.content).toBe("Ich lerne Deutsch.");
  });

  it("retries once on an invalid answer, then reports bad_output", async () => {
    const ai = new MockAIClient({ jsonResponses: [{ text: "x" }, { translation: "" }] });
    await expect(translate({ text: "Guten Morgen", to: "en" }, { ai })).rejects.toSatisfy((e: unknown) =>
      isAIError(e, "bad_output"),
    );
  });

  it("rejects an answer that is the German text unchanged", async () => {
    const ai = new MockAIClient({ jsonResponses: [{ translation: "Wir gehen heute ins Kino." }] });
    await expect(translate({ text: "Wir gehen heute ins Kino.", to: "en" }, { ai })).rejects.toSatisfy((e: unknown) =>
      isAIError(e, "bad_output"),
    );
  });

  it("says not_configured without a device translator or AI (the feature shows German only)", async () => {
    await expect(translate({ text: "Hallo", to: "en" }, {})).rejects.toSatisfy((e: unknown) =>
      isAIError(e, "not_configured"),
    );
    await expect(translate({ text: "Hallo", to: "en" }, { ai: new NoAIClient() })).rejects.toSatisfy((e: unknown) =>
      isAIError(e, "not_configured"),
    );
  });

  it("does not send too long texts and returns empty text unchanged", async () => {
    const ai = new MockAIClient({ jsonResponses: [{ translation: "x" }] });
    await expect(translate({ text: "a".repeat(2001), to: "en" }, { ai })).rejects.toBeInstanceOf(AIError);
    expect(await translate({ text: "  ", to: "en" }, { ai })).toBe("");
    expect(ai.recordedJsonCalls).toHaveLength(0);
  });

  it("prompt v1 names every helper language and checks length", () => {
    expect(Object.keys(LANGUAGE_NAMES)).toHaveLength(12);
    expect(buildMessages({ text: "Hallo", to: "tr" })[0]?.content).toContain("Turkish");
    expect(checkOutput({ text: "Hallo", to: "en" }, { translation: "x".repeat(300) })).not.toBeNull();
    expect(checkOutput({ text: "Hallo", to: "en" }, { translation: "Hello" })).toBeNull();
  });

  it("hashes stably and differently", () => {
    expect(hashText("Haus")).toBe(hashText("Haus"));
    expect(hashText("Haus")).not.toBe(hashText("Maus"));
    expect(translationCacheKey("Haus", "en")).not.toBe(translationCacheKey("Haus", "tr"));
  });
});

describe("editing AI settings", () => {
  it("adds, activates, replaces and removes providers", () => {
    const gemini = configFromPreset("gemini");
    let s = upsertProvider(DEFAULT_AI_SETTINGS, gemini);
    expect(s.active).toBe("gemini");
    expect(activeProvider(s)?.id).toBe("gemini");

    const openrouter = configFromPreset("openrouter");
    s = upsertProvider(s, openrouter, { activate: false });
    expect(s.active).toBe("gemini");
    expect(s.providers.map((p) => p.id)).toEqual(["gemini", "openrouter"]);

    s = upsertProvider(s, { ...gemini, model: "gemini-other" });
    expect(s.providers).toHaveLength(2);
    expect(activeProvider(s)?.model).toBe("gemini-other");

    expect(setActiveProvider(s, "unknown")).toBe(s);
    expect(setActiveProvider(s, null).active).toBeNull();

    s = removeProvider(s, "gemini");
    expect(s.active).toBeNull();
    expect(activeProvider(s)).toBeNull();
    expect(removeProvider(s, "openrouter").providers).toEqual([]);
  });

  it("numbers custom providers", () => {
    let s = DEFAULT_AI_SETTINGS;
    expect(nextCustomId(s)).toBe("custom-1");
    s = upsertProvider(s, configFromPreset("custom", { id: "custom-1", baseUrl: "https://x.test/v1" }));
    expect(nextCustomId(s)).toBe("custom-2");
  });
});
