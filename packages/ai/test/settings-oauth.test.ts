import { createHash } from "node:crypto";
import { createWebNativeBridge } from "@dt/platform";
import { describe, expect, it } from "vitest";
import { GeminiClient } from "../src/adapters/gemini.js";
import { OllamaClient } from "../src/adapters/ollama.js";
import { OpenAICompatibleClient } from "../src/adapters/openai-compatible.js";
import { NoAIClient } from "../src/client.js";
import { isAIError } from "../src/errors.js";
import {
  CONNECT_EXPIRED_MESSAGE,
  OPENROUTER_KEYS_URL,
  PKCE_STORAGE_KEY,
  type SessionStorageLike,
  beginOpenRouterConnect,
  codeChallengeS256,
  completeOpenRouterConnect,
  createCodeVerifier,
  readAuthCode,
  stripAuthCode,
} from "../src/oauth/openrouter.js";
import { PROVIDER_PRESETS, configFromPreset, keyRefFor, presetOf, presetsFor } from "../src/presets.js";
import {
  AI_SETTINGS_KEY,
  DEFAULT_AI_SETTINGS,
  createAIClient,
  createActiveClient,
  createTranslatorClient,
  parseAISettings,
} from "../src/settings.js";
import { fixture, queuedHttp } from "./fake-http.js";

const memoryStore = () => {
  const m = new Map<string, string>();
  return {
    get: async (k: string) => m.get(k) ?? null,
    set: async (k: string, v: string) => {
      m.set(k, v);
    },
    remove: async (k: string) => {
      m.delete(k);
    },
  };
};

describe("provider presets", () => {
  it("Gemini is the default (owner decision 1) and every cloud preset names a provisional default model", () => {
    expect(
      Object.values(PROVIDER_PRESETS)
        .filter((p) => p.isDefault)
        .map((p) => p.id),
    ).toEqual(["gemini"]);
    for (const id of ["gemini", "openrouter", "groq", "cerebras", "mistral"] as const) {
      expect(PROVIDER_PRESETS[id].defaultModel).toEqual(expect.any(String));
      expect(PROVIDER_PRESETS[id].needsKey).toBe(true);
    }
    expect(PROVIDER_PRESETS.ollama.defaultModel).toBeNull();
    expect(PROVIDER_PRESETS.lmstudio.defaultModel).toBeNull();
  });

  it("offers per build only what works there", () => {
    const ids = (t: Parameters<typeof presetsFor>[0]) => presetsFor(t).map((p) => p.id);
    expect(ids("web")).toEqual(["gemini", "ollama", "lmstudio", "openrouter", "custom"]);
    expect(ids("single-file")).toEqual(["gemini", "openrouter", "custom"]);
    expect(ids("app-android")).toEqual(["gemini", "openrouter", "groq", "cerebras", "mistral", "custom"]);
    expect(ids("app-desktop")).toHaveLength(8);
    expect(ids("claude-artifact")).toEqual([]);
  });

  it("builds configs with key references, never keys", () => {
    expect(configFromPreset("groq")).toEqual({
      id: "groq",
      kind: "openai-compatible",
      baseUrl: "https://api.groq.com/openai/v1",
      model: "openai/gpt-oss-120b",
      keyRef: "ai.key.groq",
      roles: ["chat", "json"],
      webCompatible: false,
    });
    expect(configFromPreset("ollama").keyRef).toBeUndefined();
    expect(configFromPreset("ollama").kind).toBe("ollama");
    const custom = configFromPreset("custom", { id: "custom-2", baseUrl: "https://x.example/v1", model: "m" });
    expect(custom).toMatchObject({ id: "custom-2", keyRef: keyRefFor("custom-2") });
    expect(presetOf(custom).id).toBe("custom");
  });
});

describe("settings and the client factory", () => {
  const bridge = { fetch: createWebNativeBridge().fetch, secureStore: memoryStore() };

  it("routes configs to adapters; null or unknown kinds give NoAIClient", () => {
    expect(createAIClient(configFromPreset("gemini"), { bridge })).toBeInstanceOf(GeminiClient);
    expect(createAIClient(configFromPreset("ollama"), { bridge })).toBeInstanceOf(OllamaClient);
    const lm = createAIClient(configFromPreset("lmstudio", { model: "m" }), { bridge });
    expect(lm).toBeInstanceOf(OpenAICompatibleClient);
    expect((lm as OpenAICompatibleClient).jsonMode).toBe("json_schema");
    expect(createAIClient(null, { bridge })).toBeInstanceOf(NoAIClient);
    const sample = {
      id: "claude-artifact",
      kind: "claude-sample" as const,
      roles: ["chat" as const],
      webCompatible: false,
    };
    expect(createAIClient(sample, { bridge })).toBeInstanceOf(NoAIClient);
  });

  it("parses stored settings and falls back to 'Ohne KI' for anything invalid", () => {
    const stored = { version: 1, active: "gemini", providers: [configFromPreset("gemini")] };
    expect(parseAISettings(stored)).toEqual({ ...stored, chromeTranslator: true });
    expect(parseAISettings({ version: 2 })).toEqual(DEFAULT_AI_SETTINGS);
    expect(parseAISettings({ ...stored, providers: [{ id: "x", kind: "magic" }] })).toEqual(DEFAULT_AI_SETTINGS);
    expect(AI_SETTINGS_KEY).toBe("ai.settings");
    expect(createActiveClient(parseAISettings(stored), { bridge })).toBeInstanceOf(GeminiClient);
    expect(createActiveClient(DEFAULT_AI_SETTINGS, { bridge }).configured()).toBe(false);
  });

  it("creates the Chrome translator only when switched on and present", () => {
    const factory = {
      availability: async () => "available" as const,
      create: async () => ({ translate: async (t: string) => t }),
    };
    expect(createTranslatorClient(DEFAULT_AI_SETTINGS, factory)?.configured()).toBe(true);
    expect(createTranslatorClient({ ...DEFAULT_AI_SETTINGS, chromeTranslator: false }, factory)).toBeNull();
    expect(createTranslatorClient(DEFAULT_AI_SETTINGS, null)).toBeNull();
  });

  it("end to end through the web bridge: key from the secure store, streamed body from fetch", async () => {
    const secureStore = memoryStore();
    await secureStore.set("ai.key.gemini", "AIza-from-secure-store");
    const seen: { url: string; headers: Record<string, string> }[] = [];
    const fetchImpl = async (url: RequestInfo | URL, init?: RequestInit) => {
      seen.push({ url: String(url), headers: init?.headers as Record<string, string> });
      return new Response(fixture("gemini/stream.sse"), { headers: { "content-type": "text/event-stream" } });
    };
    const web = createWebNativeBridge("web", { fetchImpl, secureStore });
    const client = createAIClient(configFromPreset("gemini"), { bridge: web });
    let text = "";
    for await (const e of client.stream([{ role: "user", content: "Hallo" }])) if (e.type === "delta") text += e.text;
    expect(text).toBe("Guten Tag, was darf es für Sie sein?");
    expect(seen[0]?.headers["x-goog-api-key"]).toBe("AIza-from-secure-store");
    expect(seen[0]?.url).not.toContain("AIza");
  });
});

function memorySession(): SessionStorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
    removeItem: (k) => {
      data.delete(k);
    },
  };
}

describe("OpenRouter one-click connect (OAuth PKCE)", () => {
  it("makes RFC 7636 verifiers and S256 challenges", async () => {
    const verifier = createCodeVerifier();
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    // Checked against Node's own SHA-256 + base64url as an independent implementation.
    expect(await codeChallengeS256(verifier)).toBe(createHash("sha256").update(verifier).digest("base64url"));
  });

  it("starts: verifier in session storage, auth URL with callback and challenge", async () => {
    const storage = memorySession();
    const url = new URL(
      await beginOpenRouterConnect({ callbackUrl: "https://app.example/#/profil/ki", storage, now: () => 1 }),
    );
    const pending = JSON.parse(storage.data.get(PKCE_STORAGE_KEY) as string);
    expect(url.origin + url.pathname).toBe("https://openrouter.ai/auth");
    expect(url.searchParams.get("callback_url")).toBe("https://app.example/#/profil/ki");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).toBe(await codeChallengeS256(pending.verifier));
    expect(pending.createdAt).toBe(1);
  });

  it("finds the code in the query or inside a hash route, and strips it afterwards", () => {
    expect(readAuthCode("https://app.example/?code=abc#/profil")).toBe("abc");
    expect(readAuthCode("https://app.example/#/profil/ki?code=xyz&tab=2")).toBe("xyz");
    expect(readAuthCode("https://app.example/#/profil")).toBeNull();
    expect(readAuthCode("kein url")).toBeNull();
    expect(stripAuthCode("https://app.example/?code=abc#/profil/ki?code=xyz&tab=2")).toBe(
      "https://app.example/#/profil/ki?tab=2",
    );
  });

  it("completes: exchanges code and verifier, saves the key, removes the verifier", async () => {
    const storage = memorySession();
    await beginOpenRouterConnect({ callbackUrl: "https://app.example/", storage, now: () => 1000 });
    const verifier = JSON.parse(storage.data.get(PKCE_STORAGE_KEY) as string).verifier;
    const fake = queuedHttp({ body: fixture("openrouter/key-exchange.json") });
    const saved: [string, string][] = [];
    const result = await completeOpenRouterConnect({
      href: "https://app.example/?code=one-time-code",
      storage,
      http: fake.http,
      saveKey: async (ref, key) => {
        saved.push([ref, key]);
      },
      now: () => 2000,
    });
    expect(result).toEqual({ status: "connected", keyRef: "ai.key.openrouter" });
    expect(saved).toEqual([["ai.key.openrouter", "sk-or-v1-fixture-not-a-real-key-0000000000000000"]]);
    expect(fake.calls[0]?.url).toBe(OPENROUTER_KEYS_URL);
    expect(fake.calls[0]?.body).toEqual({
      code: "one-time-code",
      code_verifier: verifier,
      code_challenge_method: "S256",
    });
    expect(storage.data.has(PKCE_STORAGE_KEY)).toBe(false);
  });

  it("ignores page loads without a code and rejects stale or refused attempts", async () => {
    const storage = memorySession();
    const base = { storage, http: queuedHttp().http, saveKey: async () => {} };
    expect(await completeOpenRouterConnect({ ...base, href: "https://app.example/" })).toEqual({ status: "no_code" });

    const noPending = completeOpenRouterConnect({ ...base, href: "https://app.example/?code=c" });
    await expect(noPending).rejects.toThrow(CONNECT_EXPIRED_MESSAGE);

    await beginOpenRouterConnect({ callbackUrl: "https://app.example/", storage, now: () => 0 });
    const stale = completeOpenRouterConnect({ ...base, href: "https://app.example/?code=c", now: () => 16 * 60_000 });
    await expect(stale).rejects.toSatisfy((e: unknown) => isAIError(e, "auth"));

    await beginOpenRouterConnect({ callbackUrl: "https://app.example/", storage, now: () => 0 });
    const refused = completeOpenRouterConnect({
      ...base,
      http: queuedHttp({ status: 403, body: '{"error":{"code":403,"message":"Invalid code"}}' }).http,
      href: "https://app.example/?code=c",
      now: () => 1,
    });
    await expect(refused).rejects.toSatisfy((e: unknown) => isAIError(e, "auth"));
    expect(storage.data.has(PKCE_STORAGE_KEY)).toBe(false);
  });
});
