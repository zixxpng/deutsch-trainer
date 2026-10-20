import { DEFAULT_AI_SETTINGS, configFromPreset, upsertProvider } from "@dt/ai";
import { describe, expect, it } from "vitest";
import {
  canRedirect,
  choiceOf,
  isKeyMissing,
  keyPresets,
  localPresets,
  modelOptions,
  ollamaCommand,
  testConnection,
} from "../src/features/profil/ai-setup.js";
import { profilFeature } from "../src/features/profil/index.js";
import { DEFAULT_PROFILE, LearnerProfileSchema } from "../src/platform/profile.js";

describe("KI einrichten logic", () => {
  it("maps stored providers to the four choices", () => {
    expect(choiceOf(null)).toBe("none");
    expect(choiceOf(configFromPreset("ollama"))).toBe("local");
    expect(choiceOf(configFromPreset("lmstudio"))).toBe("local");
    expect(choiceOf(configFromPreset("openrouter"))).toBe("openrouter");
    expect(choiceOf(configFromPreset("gemini"))).toBe("key");
    expect(choiceOf(configFromPreset("custom", { id: "custom-2" }))).toBe("key");
  });

  it("offers only browser-compatible providers in the web build", () => {
    expect(keyPresets("web").map((p) => p.id)).toEqual(["gemini", "custom"]);
    expect(keyPresets("app-desktop").map((p) => p.id)).toEqual(["gemini", "groq", "cerebras", "mistral", "custom"]);
    expect(localPresets("web").map((p) => p.id)).toEqual(["ollama", "lmstudio"]);
    expect(localPresets("single-file")).toEqual([]);
    expect(localPresets("app-android")).toEqual([]);
  });

  it("allows the OpenRouter redirect only from http(s) pages", () => {
    expect(canRedirect("web", "https:")).toBe(true);
    expect(canRedirect("single-file", "file:")).toBe(false);
    expect(canRedirect("web", "file:")).toBe(false);
  });

  it("orders models with the recommended one first and filters per provider", () => {
    const or = modelOptions(
      "openrouter",
      [
        { id: "paid/model", label: "paid" },
        { id: "a/b:free", label: "a/b:free" },
      ],
      "openrouter/free",
    );
    expect(or.map((m) => m.id)).toEqual(["openrouter/free", "a/b:free"]);
    expect(or[0]?.recommended).toBe(true);
    const gem = modelOptions(
      "gemini",
      [
        { id: "gemini-x", label: "X" },
        { id: "gemini-3.8-flash", label: "Flash" },
        { id: "imagen", label: "I" },
      ],
      "gemini-3.8-flash",
    );
    expect(gem.map((m) => m.id)).toEqual(["gemini-3.8-flash", "gemini-x"]);
    expect(modelOptions("ollama", [{ id: "gemma3", label: "gemma3" }], null)).toEqual([
      { id: "gemma3", label: "gemma3", recommended: false },
    ]);
  });

  it("tests a typed key without storing it", async () => {
    const seen: Record<string, string>[] = [];
    const stored: string[] = [];
    const bridge = {
      fetch: async (_url: string, init?: { headers?: Record<string, string> }) => {
        seen.push(init?.headers ?? {});
        return {
          status: 200,
          text: async () => "",
          json: async <T>() => ({ models: [{ name: "models/gemini-3.8-flash" }] }) as T,
        };
      },
      secureStore: {
        get: async () => null,
        set: async (k: string) => {
          stored.push(k);
        },
        remove: async () => undefined,
      },
    };
    const models = await testConnection(configFromPreset("gemini"), "typed-key", bridge);
    expect(models.map((m) => m.id)).toEqual(["gemini-3.8-flash"]);
    expect(seen[0]?.["x-goog-api-key"]).toBe("typed-key");
    expect(stored).toEqual([]);
  });

  it("notices a key missing after a restore without keys", async () => {
    const s = upsertProvider(DEFAULT_AI_SETTINGS, configFromPreset("gemini"));
    expect(await isKeyMissing(s, { get: async () => null })).toBe(true);
    expect(await isKeyMissing(s, { get: async () => "k" })).toBe(false);
    expect(
      await isKeyMissing(upsertProvider(DEFAULT_AI_SETTINGS, configFromPreset("ollama")), { get: async () => null }),
    ).toBe(false);
    expect(ollamaCommand("https://x.org")).toBe("OLLAMA_ORIGINS=https://x.org ollama serve");
  });
});

describe("Profil feature", () => {
  it("registers its four routes and finds its pages in the search", async () => {
    expect(profilFeature.routes).toHaveLength(4);
    const hits = await profilFeature.search?.("sicherung");
    expect(hits?.map((h) => h.href)).toEqual(["/profil/daten"]);
    expect(await profilFeature.search?.("  ")).toEqual([]);
  });

  it("the default profile is valid and English is the first helper language", () => {
    expect(LearnerProfileSchema.parse(DEFAULT_PROFILE).helperLang).toBe("en");
    expect(LearnerProfileSchema.safeParse({ ...DEFAULT_PROFILE, dailyMinutes: 1 }).success).toBe(false);
  });
});
