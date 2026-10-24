// @dt/ai — AI client interfaces, providers, and stubs

export {
  NoAIClient,
  MockAIClient,
  type MockAIClientOptions,
} from "./client.js";
export { AIError, isAIError, type AIErrorDetails } from "./errors.js";
export {
  AI_MESSAGES,
  LOCAL_NETWORK_MESSAGE,
  MODEL_NOT_FOUND_MESSAGE,
  REGION_MESSAGE,
  BLOCKED_MESSAGE,
  rateLimitMessage,
} from "./messages.js";

// Plumbing (9.3)
export {
  type AIHttp,
  type AIHttpInit,
  type AIHttpResponse,
  httpFromBridge,
  readLines,
  readSse,
  redact,
  retryAfterFromHeaders,
  parseDuration,
} from "./http.js";
export {
  extractJson,
  repairJson,
  parseJsonOutput,
  jsonWithRetry,
  toJsonSchema,
  type JsonOutcome,
} from "./json.js";
export {
  BaseChatClient,
  RateLimitGate,
  errorForStatus,
  type CallOptions,
  type ChatClientDeps,
  type ProviderErrorInfo,
} from "./base.js";

// Adapters
export { GeminiClient, GEMINI_BASE_URL, geminiErrorInfo } from "./adapters/gemini.js";
export {
  OpenAICompatibleClient,
  openAIErrorInfo,
  type JsonMode,
  type OpenAICompatibleOptions,
} from "./adapters/openai-compatible.js";
export { OllamaClient, OLLAMA_BASE_URL, type OllamaModel } from "./adapters/ollama.js";
export {
  ChromeTranslatorClient,
  detectChromeTranslator,
  type TranslatorAvailability,
  type TranslatorFactoryLike,
  type TranslatorLike,
} from "./adapters/chrome-translator.js";

// Presets and settings
export {
  PROVIDER_PRESETS,
  configFromPreset,
  keyRefFor,
  pickLiteModel,
  presetOf,
  presetsFor,
  type PresetId,
  type ProviderPreset,
} from "./presets.js";
export {
  AIProviderConfigSchema,
  AISettingsSchema,
  AI_SETTINGS_KEY,
  DEFAULT_AI_SETTINGS,
  activeProvider,
  createAIClient,
  createActiveClient,
  nextCustomId,
  removeProvider,
  setActiveProvider,
  upsertProvider,
  createTranslatorClient,
  parseAISettings,
  type AISettings,
  type CreateClientDeps,
} from "./settings.js";

// OpenRouter one-click connect (OAuth PKCE)
export {
  OPENROUTER_AUTH_URL,
  OPENROUTER_KEYS_URL,
  PKCE_STORAGE_KEY,
  beginOpenRouterConnect,
  completeOpenRouterConnect,
  codeChallengeS256,
  createCodeVerifier,
  readAuthCode,
  stripAuthCode,
  type ConnectResult,
  type CryptoLike,
  type SessionStorageLike,
} from "./oauth/openrouter.js";

// AI tasks owned by WS-09 (contracts section 9)
export {
  NO_TRANSLATION_MESSAGE,
  TOO_LONG_MESSAGE,
  hashText,
  translate,
  translateDetailed,
  translationCacheKey,
  type DeviceTranslator,
  type TranslateDeps,
  type TranslateResult,
  type TranslationCache,
  type TranslationSource,
} from "./tasks/translate.js";
export {
  PROMPT_ID as TRANSLATE_PROMPT_ID,
  TranslateOutputSchema,
  type TranslateInput,
} from "../prompts/translate/v1.js";

// Roleplay Scripted & Offline tasks owned by WS-04
export {
  executeScriptedTurn,
  getScriptedDialogue,
  hasScriptedDialogue,
  normalizeLearnerText,
  runGuidedTurn,
  type GuidedTurnResult,
  type ScriptedDialogue,
  type ScriptedIntent,
  type ScriptedNode,
  type ScriptedTurnResult,
} from "./tasks/scripted-dialogue.js";

// Roleplay 2.0 AI conversation engine owned by WS-04
export {
  MAX_LEARNER_INPUT_CHARS,
  ROLEPLAY_PROMPT_ID,
  buildActorTurnMessages,
  buildCoachMessages,
  getRecommendedCoachingMode,
  parseProgress,
  roleplayCoach,
  roleplaySimplify,
  roleplayTurn,
  visiblePartnerText,
  type Difficulty,
  type RoleplayCoachInput,
  type RoleplayProgress,
  type RoleplayTurnInput,
} from "./tasks/roleplay.js";
