import type { AIClient, AIProviderConfig, ChatMessage, HelperLang, StreamEvent } from "@dt/core";
import type { CallOptions } from "../base.js";
import { AIError } from "../errors.js";
import { TRANSLATE_ONLY_MESSAGE } from "../messages.js";

/** Chrome's on-device Translator API (desktop Chrome); declared here because TypeScript's DOM types lack it. */
export type TranslatorAvailability = "unavailable" | "downloadable" | "downloading" | "available";

export interface TranslatorLike {
  translate(text: string): Promise<string>;
  destroy?: () => void;
}

export interface TranslatorFactoryLike {
  availability(opts: { sourceLanguage: string; targetLanguage: string }): Promise<TranslatorAvailability>;
  create(opts: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (m: EventTarget) => void;
  }): Promise<TranslatorLike>;
}

/** The global `Translator`, or null where the API doesn't exist (other browsers, the apps, Node). */
export function detectChromeTranslator(scope: unknown = globalThis): TranslatorFactoryLike | null {
  const t = (scope as { Translator?: Partial<TranslatorFactoryLike> } | null)?.Translator;
  return t && typeof t.availability === "function" && typeof t.create === "function"
    ? (t as TranslatorFactoryLike)
    : null;
}

const UNAVAILABLE = "Die Übersetzung im Browser ist für diese Sprache nicht verfügbar.";

/**
 * Translation only (roles ["translate"]): German into the helper language, on the device, no key. The language
 * model downloads once; Chrome may require the first create() to happen in a click handler.
 * stream() and json() report that this provider can't chat.
 */
export class ChromeTranslatorClient implements AIClient {
  private readonly translators = new Map<string, Promise<TranslatorLike>>();
  private readonly config: AIProviderConfig = {
    id: "chrome-translator",
    kind: "chrome-translator",
    roles: ["translate"],
    webCompatible: true,
  };

  constructor(
    private readonly factory: TranslatorFactoryLike | null = detectChromeTranslator(),
    private readonly sourceLanguage = "de",
  ) {}

  configured(): boolean {
    return this.factory !== null;
  }

  provider(): AIProviderConfig | null {
    return this.factory ? this.config : null;
  }

  async availability(to: HelperLang): Promise<TranslatorAvailability> {
    if (!this.factory) return "unavailable";
    try {
      return await this.factory.availability({ sourceLanguage: this.sourceLanguage, targetLanguage: to });
    } catch {
      return "unavailable";
    }
  }

  async *stream(_messages: ChatMessage[], _opts?: CallOptions): AsyncIterable<StreamEvent> {
    yield { type: "error", code: "unavailable", message: TRANSLATE_ONLY_MESSAGE };
  }

  async json<T>(_messages: ChatMessage[], _schema: unknown, _opts?: CallOptions): Promise<T> {
    throw new AIError("unavailable", TRANSLATE_ONLY_MESSAGE);
  }

  /** `onProgress` gets 0..1 while the language model downloads. */
  async translate(text: string, to: HelperLang, onProgress?: (loaded: number) => void): Promise<string> {
    const factory = this.factory;
    if (!factory) throw new AIError("not_configured", UNAVAILABLE);
    if ((await this.availability(to)) === "unavailable") throw new AIError("unavailable", UNAVAILABLE);
    let pending = this.translators.get(to);
    if (!pending) {
      pending = factory.create({
        sourceLanguage: this.sourceLanguage,
        targetLanguage: to,
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => onProgress?.((e as Event & { loaded?: number }).loaded ?? 0));
        },
      });
      this.translators.set(to, pending);
      pending.catch(() => this.translators.delete(to));
    }
    try {
      return await (await pending).translate(text);
    } catch (e) {
      throw new AIError("unavailable", UNAVAILABLE, { detail: String((e as Error)?.message ?? e) });
    }
  }
}
