// AI for features, from the learner's stored choice (Profil → KI einrichten). `@dt/ai` loads on first use.
// Every caller keeps its no-AI path: a NoAIClient's calls fail with code "not_configured".

import type { AIClient, HelperLang } from "@dt/core";
import { getPlatform } from "./platform.js";

const TRANSLATION_TTL_MS = 90 * 86_400_000;
const MODEL_LIST_TTL_MS = 7 * 86_400_000;

/** The active AI client (NoAIClient for "Ohne KI"). Create it per use: settings may change in between. */
export async function getAIClient(): Promise<AIClient> {
  const [platform, ai] = await Promise.all([getPlatform(), import("@dt/ai")]);
  const settings = ai.parseAISettings(await platform.store.settings.get(ai.AI_SETTINGS_KEY));
  return ai.createActiveClient(settings, { bridge: platform.bridge });
}

/**
 * Clients for a high-volume feature (role-play: one request per message). `client` uses the provider's newest light
 * model when the learner's key lists one (more requests per minute and per day on free tiers); `fallback` is the
 * learner's chosen model, for when the light one is unavailable. The model list is cached for a week.
 */
export async function getHighVolumeClients(): Promise<{ client: AIClient; fallback: AIClient | null; lite: boolean }> {
  const [platform, ai] = await Promise.all([getPlatform(), import("@dt/ai")]);
  const settings = ai.parseAISettings(await platform.store.settings.get(ai.AI_SETTINGS_KEY));
  const config = ai.activeProvider(settings);
  const deps = { bridge: platform.bridge };
  const chosen = ai.createAIClient(config, deps);
  if (!config || !chosen.configured() || !ai.presetOf(config).liteModels) {
    return { client: chosen, fallback: null, lite: false };
  }
  const cacheKey = `ai.models.${config.id}`;
  let models = await platform.store.cache.get<string[]>(cacheKey).catch(() => undefined);
  if (!Array.isArray(models)) {
    const lister = chosen as AIClient & { listModels?: () => Promise<{ id: string }[]> };
    models = lister.listModels
      ? await lister.listModels().then(
          (list) => list.map((m) => m.id),
          () => [],
        )
      : [];
    if (models.length > 0)
      await platform.store.cache.put(cacheKey, models, { kind: "models", ttlMs: MODEL_LIST_TTL_MS });
  }
  const lite = ai.pickLiteModel(config, models);
  if (!lite) return { client: chosen, fallback: null, lite: false };
  return { client: ai.createAIClient({ ...config, model: lite }, deps), fallback: chosen, lite: true };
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
