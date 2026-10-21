// Prompt "translate", version 1 (WS-09). German text → the learner's helper language, for the AI fallback of the
// `translate` task (Chrome's on-device Translator is tried first). Versioned: change the wording in a new file (v2.ts)
// and bump PROMPT_ID, so cached translations from v1 are not mixed with v2.

import type { ChatMessage, HelperLang } from "@dt/core";
import { z } from "zod";

export const PROMPT_ID = "translate/v1";

/** English names, because the instruction is in English (models follow English instructions most reliably). */
export const LANGUAGE_NAMES: Readonly<Record<HelperLang, string>> = {
  en: "English",
  ar: "Arabic",
  tr: "Turkish",
  uk: "Ukrainian",
  ru: "Russian",
  fa: "Persian (Farsi)",
  fr: "French",
  es: "Spanish",
  pl: "Polish",
  ro: "Romanian",
  it: "Italian",
  pt: "Portuguese",
};

export interface TranslateInput {
  text: string;
  to: HelperLang;
}

/** What the model must return. */
export const TranslateOutputSchema = z.object({ translation: z.string().trim().min(1) }).strict();
export type TranslateOutput = z.infer<typeof TranslateOutputSchema>;

/** Longest input the task sends (a sentence or a short paragraph; long texts are split by the caller). */
export const MAX_INPUT_CHARS = 2000;

export function buildMessages(input: TranslateInput): ChatMessage[] {
  const language = LANGUAGE_NAMES[input.to];
  return [
    {
      role: "system",
      content: [
        `You translate German text for a learner of German into ${language}.`,
        "Translate the meaning faithfully and naturally. Keep names, numbers and line breaks.",
        "Do not explain, correct, comment or add anything. Do not translate into any other language.",
        'Answer with JSON only: {"translation": "<the translation>"}.',
      ].join(" "),
    },
    { role: "user", content: input.text },
  ];
}

/**
 * Extra checks on a schema-valid answer: an empty or wildly longer translation, or the German input returned
 * unchanged (for a text longer than a word), means the model did not translate.
 */
export function checkOutput(input: TranslateInput, output: TranslateOutput): string | null {
  const t = output.translation.trim();
  if (t.length > input.text.length * 4 + 200) return "translation is much longer than the text";
  if (input.text.trim().split(/\s+/).length > 2 && t === input.text.trim()) return "text returned untranslated";
  return null;
}
