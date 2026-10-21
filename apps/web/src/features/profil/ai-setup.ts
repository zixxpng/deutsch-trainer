// Logic of "KI einrichten" without React: which choice a stored config belongs to, which presets a build offers,
// and the connection test (a model list request, so it costs no generation quota).

import { type AISettings, type PresetId, type ProviderPreset, createAIClient, presetOf, presetsFor } from "@dt/ai";
import type { AIProviderConfig, BuildTarget, NativeBridge } from "@dt/core";
import { PROVIDER_TEXT } from "./texts.js";

export type AIChoice = "none" | "local" | "openrouter" | "key";

export function choiceOf(config: AIProviderConfig | null): AIChoice {
  if (!config) return "none";
  const preset = presetOf(config);
  if (preset.local) return "local";
  if (preset.id === "openrouter") return "openrouter";
  return "key";
}

export const providerName = (config: Pick<AIProviderConfig, "id">) => PROVIDER_TEXT[presetOf(config).id].name;

/** Local programs this build can reach (none in the single file or on Android). */
export const localPresets = (target: BuildTarget): ProviderPreset[] => presetsFor(target).filter((p) => p.local);

/** Providers for "Eigener Schlüssel": cloud providers with browser access in the web build, all in the apps. */
export const keyPresets = (target: BuildTarget): ProviderPreset[] =>
  presetsFor(target).filter((p) => !p.local && p.id !== "openrouter");

/** Whether OpenRouter's redirect can come back here (not to a file:// page). */
export const canRedirect = (target: BuildTarget, protocol: string) =>
  target !== "single-file" && (protocol === "https:" || protocol === "http:");

export interface ModelOption {
  id: string;
  label: string;
  recommended: boolean;
}

/**
 * Orders a provider's model list for the picker: the preset's default first (marked "empfohlen"); OpenRouter only
 * free models; Gemini only Gemini models.
 */
export function modelOptions(presetId: PresetId, models: { id: string; label: string }[], defaultModel: string | null) {
  let list = models;
  if (presetId === "openrouter") list = models.filter((m) => m.id.endsWith(":free") || m.id === "openrouter/free");
  if (presetId === "gemini") list = models.filter((m) => m.id.startsWith("gemini"));
  const out: ModelOption[] = list.map((m) => ({ id: m.id, label: m.label, recommended: m.id === defaultModel }));
  if (defaultModel && !out.some((m) => m.id === defaultModel)) {
    out.unshift({ id: defaultModel, label: defaultModel, recommended: true });
  }
  return out.sort((a, b) => Number(b.recommended) - Number(a.recommended));
}

/**
 * Tests a config with a key the learner typed but has not saved yet: the key is handed to the client directly,
 * nothing is written to the secure store. Returns the provider's models; throws AIError with a German message.
 */
export async function testConnection(
  config: AIProviderConfig,
  key: string | null,
  bridge: Pick<NativeBridge, "fetch" | "secureStore">,
): Promise<{ id: string; label: string }[]> {
  const probe = {
    fetch: bridge.fetch,
    secureStore: {
      get: async (ref: string) => (key !== null && ref === config.keyRef ? key : bridge.secureStore.get(ref)),
      set: async () => undefined,
      remove: async () => undefined,
    },
  };
  const client = createAIClient(config, { bridge: probe, timeoutMs: 20_000 }) as {
    listModels?: () => Promise<{ id: string; label: string }[]>;
  };
  if (!client.listModels) return [];
  return client.listModels();
}

/** True when the active provider needs a key that is not on this device (a backup restored without keys). */
export async function isKeyMissing(
  settings: AISettings,
  secure: Pick<NativeBridge["secureStore"], "get">,
): Promise<boolean> {
  const active = settings.providers.find((p) => p.id === settings.active);
  if (!active?.keyRef || !presetOf(active).needsKey) return false;
  return (await secure.get(active.keyRef)) === null;
}

/** "OLLAMA_ORIGINS=https://example.org ollama serve": what the learner runs to allow this page. */
export const ollamaCommand = (origin: string) => `OLLAMA_ORIGINS=${origin} ollama serve`;
