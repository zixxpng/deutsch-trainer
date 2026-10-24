import type { AIProviderConfig, BuildTarget } from "@dt/core";
import type { JsonMode } from "./adapters/openai-compatible.js";

export type PresetId = "gemini" | "ollama" | "lmstudio" | "openrouter" | "groq" | "cerebras" | "mistral" | "custom";

export interface ProviderPreset {
  id: PresetId;
  /** Product name shown in the setup screen. */
  label: string;
  api: "gemini" | "openai-compatible" | "ollama";
  /** Empty for "custom": the learner enters it. */
  baseUrl: string;
  /**
   * PROVISIONAL default model, taken from the provider's documentation in October 2026; the evals (WS-03, WS-04)
   * replace these with the recommended models. null: the learner picks one of the models installed locally.
   */
  defaultModel: string | null;
  /** Usable from the web build: the provider allows browser requests (CORS). */
  webCompatible: boolean;
  /** Runs on the learner's computer (not offered on Android or in the single file). */
  local: boolean;
  needsKey: boolean;
  /** Where the learner creates a key. */
  keyUrl?: string | undefined;
  jsonMode: JsonMode;
  /** Owner decision 1: Gemini is the default provider. */
  isDefault?: true | undefined;
  /**
   * The provider's light models (more requests per minute and per day on the free tier). High-volume features such
   * as role-play use the newest one the learner's key lists (see pickLiteModel); the chosen model stays the fallback.
   */
  liteModels?: RegExp | undefined;
  docsUrl: string;
}

/**
 * Presets for the setup screen. Free limits and privacy notes live in docs/plan/guides/free-ai.md and the
 * translation files; check them before each release.
 */
export const PROVIDER_PRESETS: Readonly<Record<PresetId, ProviderPreset>> = {
  gemini: {
    id: "gemini",
    label: "Google AI Studio (Gemini)",
    api: "gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-3.8-flash", // provisional: newest stable Flash in the Gemini model list, Oct 2026
    webCompatible: true,
    local: false,
    needsKey: true,
    keyUrl: "https://aistudio.google.com/apikey",
    jsonMode: "json_schema",
    isDefault: true,
    liteModels: /^gemini-(?:\d+(?:\.\d+)?-)?flash-lite(?:-[a-z0-9-]+)?$/,
    docsUrl: "https://ai.google.dev/gemini-api/docs/models",
  },
  ollama: {
    id: "ollama",
    label: "Ollama",
    api: "ollama",
    baseUrl: "http://localhost:11434",
    defaultModel: null,
    webCompatible: true, // after the learner allows the page's origin (OLLAMA_ORIGINS)
    local: true,
    needsKey: false,
    jsonMode: "json_schema",
    docsUrl: "https://docs.ollama.com/api",
  },
  lmstudio: {
    id: "lmstudio",
    label: "LM Studio",
    api: "openai-compatible",
    baseUrl: "http://localhost:1234/v1",
    defaultModel: null,
    webCompatible: true, // after the learner switches on CORS in LM Studio's server settings
    local: true,
    needsKey: false,
    jsonMode: "json_schema",
    docsUrl: "https://lmstudio.ai/docs/app/api",
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    api: "openai-compatible",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openrouter/free", // provisional: OpenRouter's free-models router; evals pick a fixed free model
    webCompatible: true,
    local: false,
    needsKey: true,
    keyUrl: "https://openrouter.ai/settings/keys",
    jsonMode: "json_schema",
    docsUrl: "https://openrouter.ai/docs/guides/routing/routers/free-router",
  },
  groq: {
    id: "groq",
    label: "Groq",
    api: "openai-compatible",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "openai/gpt-oss-120b", // provisional: listed as a production model in Groq's docs, Oct 2026
    webCompatible: false,
    local: false,
    needsKey: true,
    keyUrl: "https://console.groq.com/keys",
    jsonMode: "json_object",
    docsUrl: "https://console.groq.com/docs/models",
  },
  cerebras: {
    id: "cerebras",
    label: "Cerebras",
    api: "openai-compatible",
    baseUrl: "https://api.cerebras.ai/v1",
    defaultModel: "gpt-oss-120b", // provisional: listed as a production model in Cerebras' docs, Oct 2026
    webCompatible: false, // not verified; assume no browser access (guides/free-ai.md)
    local: false,
    needsKey: true,
    keyUrl: "https://cloud.cerebras.ai",
    jsonMode: "json_object",
    docsUrl: "https://inference-docs.cerebras.ai/models/overview",
  },
  mistral: {
    id: "mistral",
    label: "Mistral",
    api: "openai-compatible",
    baseUrl: "https://api.mistral.ai/v1",
    defaultModel: "mistral-small-latest", // provisional: alias of the current GA Mistral Small, Oct 2026
    webCompatible: false,
    local: false,
    needsKey: true,
    keyUrl: "https://console.mistral.ai/api-keys",
    jsonMode: "json_object",
    docsUrl: "https://docs.mistral.ai/models",
  },
  custom: {
    id: "custom",
    label: "Eigener Anbieter",
    api: "openai-compatible",
    baseUrl: "",
    defaultModel: null,
    webCompatible: true, // depends on the endpoint; "Verbindung testen" shows whether the browser may call it
    local: false,
    needsKey: false,
    jsonMode: "none",
    docsUrl: "https://platform.openai.com/docs/api-reference/chat",
  },
};

/** Presets offered in a build: the web build only lists providers with browser access; local models need a computer. */
export function presetsFor(target: BuildTarget): ProviderPreset[] {
  return Object.values(PROVIDER_PRESETS).filter((p) => {
    if (target === "claude-artifact") return false;
    if (target === "web") return p.webCompatible;
    if (target === "single-file") return p.webCompatible && !p.local; // file:// pages have no origin to allow
    if (target === "app-android") return !p.local;
    return true;
  });
}

/** The key reference a preset's key is stored under (in the secure store, never in settings). */
export const keyRefFor = (id: string) => `ai.key.${id}`;

/**
 * Builds the stored provider config for a preset. Custom providers get ids "custom-1", "custom-2", …
 * Gemini is reported as kind "openai-compatible" until CCR-008 adds "gemini" (Gemini also serves that API);
 * createAIClient routes it by its id.
 */
export function configFromPreset(
  presetId: PresetId,
  over: { id?: string; model?: string; baseUrl?: string; webCompatible?: boolean } = {},
): AIProviderConfig {
  const p = PROVIDER_PRESETS[presetId];
  const id = presetId === "custom" ? (over.id ?? "custom-1") : presetId;
  const config: AIProviderConfig = {
    id,
    kind: p.api === "ollama" ? "ollama" : "openai-compatible",
    baseUrl: over.baseUrl ?? p.baseUrl,
    roles: ["chat", "json"],
    webCompatible: over.webCompatible ?? p.webCompatible,
  };
  const model = over.model ?? p.defaultModel ?? undefined;
  if (model) config.model = model;
  if (p.needsKey || presetId === "custom") config.keyRef = keyRefFor(id);
  return config;
}

export function presetOf(config: Pick<AIProviderConfig, "id">): ProviderPreset {
  return PROVIDER_PRESETS[(config.id in PROVIDER_PRESETS ? config.id : "custom") as PresetId];
}

const UNSUITABLE_MODEL = /tts|image|audio|live|embedding|exp/;

function versionOf(id: string): number {
  const m = /(\d+(?:\.\d+)?)/.exec(id);
  return m ? Number(m[1]) : 0;
}

/**
 * The light model a high-volume feature should use instead of the learner's chosen one: the newest stable light
 * model among `available` (the ids the learner's key lists), a preview only when there is no stable one.
 * Undefined when the provider has no light models, the chosen model already is one, or none is available.
 */
export function pickLiteModel(config: Pick<AIProviderConfig, "id" | "model">, available: readonly string[]) {
  const pattern = presetOf(config).liteModels;
  if (!pattern || (config.model && pattern.test(config.model))) return undefined;
  const candidates = available.filter((id) => pattern.test(id) && !UNSUITABLE_MODEL.test(id));
  const rank = (id: string) => (/preview/.test(id) ? 0 : /latest/.test(id) ? 1 : 2);
  return [...candidates].sort((a, b) => rank(b) - rank(a) || versionOf(b) - versionOf(a))[0];
}
