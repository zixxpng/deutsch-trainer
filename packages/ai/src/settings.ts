import type { AIClient, AIProviderConfig, NativeBridge } from "@dt/core";
import { z } from "zod";
import { ChromeTranslatorClient, type TranslatorFactoryLike } from "./adapters/chrome-translator.js";
import { GeminiClient } from "./adapters/gemini.js";
import { OllamaClient } from "./adapters/ollama.js";
import { OpenAICompatibleClient } from "./adapters/openai-compatible.js";
import type { ChatClientDeps } from "./base.js";
import { NoAIClient } from "./client.js";
import { type AIHttp, httpFromBridge } from "./http.js";
import { presetOf } from "./presets.js";

/** Validates provider configs read from settings or backups (the contract type has no schema in @dt/core). */
export const AIProviderConfigSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["openai-compatible", "ollama", "claude-sample", "chrome-translator"]),
  baseUrl: z.string().optional(),
  model: z.string().optional(),
  keyRef: z.string().optional(),
  roles: z.array(z.enum(["chat", "json", "translate"])).min(1),
  webCompatible: z.boolean(),
});

/** Stored under AI_SETTINGS_KEY in the settings table. Keys are never part of it, only keyRefs. */
export const AISettingsSchema = z.object({
  version: z.literal(1),
  /** Provider used for chat and JSON; null = "Ohne KI". */
  active: z.string().nullable(),
  providers: z.array(AIProviderConfigSchema),
  /** Use Chrome's on-device translation first where available. */
  chromeTranslator: z.boolean().default(true),
});
export type AISettings = z.infer<typeof AISettingsSchema>;

export const AI_SETTINGS_KEY = "ai.settings";
export const DEFAULT_AI_SETTINGS: AISettings = { version: 1, active: null, providers: [], chromeTranslator: true };

/** Reads stored settings; anything invalid (older version, hand-edited) falls back to "Ohne KI". */
export function parseAISettings(value: unknown): AISettings {
  const parsed = AISettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_AI_SETTINGS;
}

export interface CreateClientDeps {
  /** The bridge whose fetch and secure store the client uses. */
  bridge: Pick<NativeBridge, "fetch" | "secureStore">;
  /** Overrides bridge.fetch (tests). */
  http?: AIHttp | undefined;
  now?: (() => number) | undefined;
  timeoutMs?: number | undefined;
}

/** The client for a stored provider config; NoAIClient for null or a kind this build can't use. */
export function createAIClient(config: AIProviderConfig | null | undefined, deps: CreateClientDeps): AIClient {
  if (!config) return new NoAIClient();
  const keyRef = config.keyRef;
  const chatDeps: ChatClientDeps = {
    http: deps.http ?? httpFromBridge(deps.bridge),
    getKey: keyRef ? () => deps.bridge.secureStore.get(keyRef) : undefined,
    now: deps.now,
    timeoutMs: deps.timeoutMs,
  };
  if (config.id === "gemini") return new GeminiClient(config, chatDeps);
  switch (config.kind) {
    case "ollama":
      return new OllamaClient(config, chatDeps);
    case "openai-compatible": {
      const preset = presetOf(config);
      return new OpenAICompatibleClient(config, chatDeps, {
        jsonMode: preset.jsonMode,
        local: preset.local,
        requiresKey: preset.needsKey,
      });
    }
    case "chrome-translator":
      return new ChromeTranslatorClient();
    default:
      // "claude-sample" belongs to the personal claude.ai edition (9.10, Wave 3).
      return new NoAIClient();
  }
}

/** The active chat client from stored settings. */
export function createActiveClient(settings: AISettings, deps: CreateClientDeps): AIClient {
  return createAIClient(settings.providers.find((p) => p.id === settings.active) ?? null, deps);
}

/** Chrome's translator when switched on and present in this browser. */
export function createTranslatorClient(
  settings: AISettings,
  factory?: TranslatorFactoryLike | null,
): ChromeTranslatorClient | null {
  if (!settings.chromeTranslator) return null;
  const client = factory === undefined ? new ChromeTranslatorClient() : new ChromeTranslatorClient(factory);
  return client.configured() ? client : null;
}

// Editing the stored settings (the "KI einrichten" screen). Pure: each returns a new settings object.

/** The active provider's config, or null for "Ohne KI". */
export function activeProvider(settings: AISettings): AIProviderConfig | null {
  return settings.providers.find((p) => p.id === settings.active) ?? null;
}

/** Adds or replaces a provider (by id) and, by default, makes it the active one. */
export function upsertProvider(
  settings: AISettings,
  config: AIProviderConfig,
  opts: { activate?: boolean } = {},
): AISettings {
  const providers = settings.providers.some((p) => p.id === config.id)
    ? settings.providers.map((p) => (p.id === config.id ? config : p))
    : [...settings.providers, config];
  return { ...settings, providers, active: (opts.activate ?? true) ? config.id : settings.active };
}

/** Removes a provider; if it was active, the app falls back to "Ohne KI". The caller deletes its key. */
export function removeProvider(settings: AISettings, id: string): AISettings {
  return {
    ...settings,
    providers: settings.providers.filter((p) => p.id !== id),
    active: settings.active === id ? null : settings.active,
  };
}

/** Switches to a stored provider, or to "Ohne KI" with null. Unknown ids are ignored. */
export function setActiveProvider(settings: AISettings, id: string | null): AISettings {
  if (id !== null && !settings.providers.some((p) => p.id === id)) return settings;
  return { ...settings, active: id };
}

/** The next free id for a custom provider: "custom-1", "custom-2", … */
export function nextCustomId(settings: AISettings): string {
  const used = new Set(settings.providers.map((p) => p.id));
  let n = 1;
  while (used.has(`custom-${n}`)) n++;
  return `custom-${n}`;
}
