import type { AIClient, HelperLang } from "@dt/core";
import {
  MAX_INPUT_CHARS,
  PROMPT_ID,
  type TranslateInput,
  TranslateOutputSchema,
  buildMessages,
  checkOutput,
} from "../../prompts/translate/v1.js";
import { AIError, isAIError } from "../errors.js";
import { AI_MESSAGES } from "../messages.js";

/** Chrome's on-device translator (ChromeTranslatorClient) or anything with the same method. */
export interface DeviceTranslator {
  translate(text: string, to: HelperLang): Promise<string>;
}

/** Where finished translations are kept (the app passes the content cache); a translation is never fetched twice. */
export interface TranslationCache {
  get(key: string): Promise<string | undefined>;
  put(key: string, value: string): Promise<void>;
}

export interface TranslateDeps {
  /** Tried first: on the device, free, no key. null where the browser has no Translator API. */
  device?: DeviceTranslator | null | undefined;
  /** Tried second: the learner's AI provider (only if it is configured). */
  ai?: AIClient | null | undefined;
  cache?: TranslationCache | null | undefined;
  signal?: AbortSignal | undefined;
}

export type TranslationSource = "cache" | "device" | "ai";

export interface TranslateResult {
  text: string;
  via: TranslationSource;
}

/** cyrb53: a fast 53-bit string hash for cache keys (not for security). */
export function hashText(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Cache key of a translation; includes the prompt version so a new prompt does not reuse old answers. */
export const translationCacheKey = (text: string, to: HelperLang) =>
  `translate:${PROMPT_ID}:${to}:${text.length}:${hashText(text)}`;

export const NO_TRANSLATION_MESSAGE =
  "Für diese Übersetzung brauchst du Chrome auf dem Computer oder einen KI-Anbieter (Profil → KI einrichten).";
export const TOO_LONG_MESSAGE = "Der Text ist zu lang für eine Übersetzung. Wähle einen kürzeren Abschnitt.";

/**
 * The `translate` AI task (contracts section 9): German → helper language. Order: cache, Chrome's on-device
 * Translator, then the learner's AI provider (JSON, validated, one retry inside `json`). Results are cached.
 * Throws AIError: "not_configured" when neither translator is available (the feature then shows German only, its
 * no-AI fallback), or the AI provider's error code.
 */
export async function translateDetailed(input: TranslateInput, deps: TranslateDeps): Promise<TranslateResult> {
  const text = input.text.trim();
  if (!text) return { text: "", via: "cache" };
  if (text.length > MAX_INPUT_CHARS) throw new AIError("bad_output", TOO_LONG_MESSAGE);

  const key = translationCacheKey(text, input.to);
  const cached = await deps.cache?.get(key).catch(() => undefined);
  if (cached) return { text: cached, via: "cache" };

  const remember = async (value: string, via: TranslationSource): Promise<TranslateResult> => {
    await deps.cache?.put(key, value).catch(() => undefined);
    return { text: value, via };
  };

  let deviceError: unknown = null;
  if (deps.device) {
    try {
      const out = (await deps.device.translate(text, input.to)).trim();
      if (out) return remember(out, "device");
    } catch (e) {
      deviceError = e; // e.g. the language pair is not offered on this device: try the AI provider
    }
  }

  const ai = deps.ai;
  const canUseAi = !!ai && ai.configured() && (ai.provider()?.roles.includes("json") ?? false);
  if (!canUseAi) {
    if (deviceError && isAIError(deviceError) && deviceError.code !== "not_configured") throw deviceError;
    throw new AIError("not_configured", NO_TRANSLATION_MESSAGE);
  }

  const output = await ai.json<{ translation: string }>(
    buildMessages({ text, to: input.to }),
    TranslateOutputSchema,
    deps.signal ? { temperature: 0, signal: deps.signal } : { temperature: 0 },
  );
  const problem = checkOutput({ text, to: input.to }, output);
  if (problem) throw new AIError("bad_output", AI_MESSAGES.bad_output, { detail: problem });
  return remember(output.translation.trim(), "ai");
}

/** Contract form of the task: just the translated text. */
export async function translate(input: TranslateInput, deps: TranslateDeps): Promise<string> {
  return (await translateDetailed(input, deps)).text;
}
