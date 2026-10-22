// AI for features, from the learner's stored choice (Profil → KI einrichten). `@dt/ai` loads on first use.
// Every caller keeps its no-AI path: a NoAIClient's calls fail with code "not_configured".

import type { AIClient, HelperLang } from "@dt/core";
import { getPlatform } from "./platform.js";

const TRANSLATION_TTL_MS = 90 * 86_400_000;

declare const __ENV_GOOGLE_KEY__: string | undefined;

/** The active AI client (NoAIClient for "Ohne KI"). Create it per use: settings may change in between. */
export async function getAIClient(): Promise<AIClient> {
  const [platform, ai] = await Promise.all([getPlatform(), import("@dt/ai")]);
  let settings = ai.parseAISettings(await platform.store.settings.get(ai.AI_SETTINGS_KEY));

  const envKey = typeof __ENV_GOOGLE_KEY__ === "string" ? __ENV_GOOGLE_KEY__.trim() : "";
  if (envKey) {
    const existingKey = await platform.bridge.secureStore.get("ai.key.gemini");
    if (!existingKey) {
      await platform.bridge.secureStore.set("ai.key.gemini", envKey);
    }
    const geminiProvider = settings.providers.find((p) => p.id === "gemini");
    if (!geminiProvider) {
      settings = ai.upsertProvider(
        settings,
        {
          id: "gemini",
          kind: "openai-compatible",
          model: "gemini-3.5-flash",
          keyRef: "ai.key.gemini",
          roles: ["chat", "json"],
          webCompatible: true,
        },
        { activate: true },
      );
      await platform.store.settings.set(ai.AI_SETTINGS_KEY, settings);
    }
  }

  return ai.createActiveClient(settings, { bridge: platform.bridge });
}

/**
 * The `translate` task, wired to the device: cache (IndexedDB, 90 days), Chrome's on-device Translator if switched
 * on, then the AI provider. Rejects with an AIError "not_configured" when neither exists: show the German only.
 */
export async function translateText(text: string, to: HelperLang, signal?: AbortSignal): Promise<string> {
  const [platform, ai] = await Promise.all([getPlatform(), import("@dt/ai")]);
  const settings = ai.parseAISettings(await platform.store.settings.get(ai.AI_SETTINGS_KEY));
  const cache = platform.store.cache;
  return ai.translate(
    { text, to },
    {
      device: ai.createTranslatorClient(settings),
      ai: ai.createActiveClient(settings, { bridge: platform.bridge }),
      cache: {
        get: (key) => cache.get<string>(key),
        put: (key, value) => cache.put(key, value, { kind: "translation", ttlMs: TRANSLATION_TTL_MS }),
      },
      signal,
    },
  );
}
