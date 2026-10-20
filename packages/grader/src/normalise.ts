// L0 normaliser and tokeniser (WS-03 task 3.2).
// Tokens keep their character offsets in the learner's original answer, so every error span is reported in
// learner-answer coordinates even when the text was normalised (NFC, quotes, dashes, whitespace).

export type TokenKind = "word" | "number" | "punct";

export interface Token {
  /** Raw slice of the original string. */
  text: string;
  /** NFC, unified apostrophes and dashes; case preserved. */
  norm: string;
  lower: string;
  /** Lowercase with ä→a, ö→o, ü→u, ß→ss (umlaut- and ß-insensitive key). */
  fold: string;
  start: number;
  end: number;
  kind: TokenKind;
  /** First word of a sentence (start of the answer or after . ! ?). */
  sentenceStart: boolean;
}

const TOKEN_RE =
  /(\d+(?:[.,]\d+)*)|([\p{L}\p{M}][\p{L}\p{M}\p{N}]*(?:['’ʼ\-‐‑‒][\p{L}\p{M}\p{N}]+)*)|(\.\.\.|…)|([,;:.!?])/gu;

const APOSTROPHES = /[’ʼ]/g;
const DASHES = /[‐‑‒]/g;

export function normWord(s: string): string {
  return s.normalize("NFC").replace(APOSTROPHES, "'").replace(DASHES, "-");
}

export function fold(lower: string): string {
  return lower.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
}

export function makeToken(text: string, start: number, kind: TokenKind, sentenceStart: boolean): Token {
  const norm = normWord(text);
  const lower = norm.toLowerCase();
  return { text, norm, lower, fold: fold(lower), start, end: start + text.length, kind, sentenceStart };
}

/** Splits an answer into word, number and punctuation tokens. Quotes, dashes and ellipses are dropped. */
export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let sentenceStart = true;
  for (const m of input.matchAll(TOKEN_RE)) {
    const start = m.index ?? 0;
    if (m[3] !== undefined) continue; // ellipsis separates gaps ("kommt … an")
    if (m[1] !== undefined) {
      tokens.push(makeToken(m[1], start, "number", sentenceStart));
      sentenceStart = false;
    } else if (m[2] !== undefined) {
      tokens.push(makeToken(m[2], start, "word", sentenceStart));
      sentenceStart = false;
    } else if (m[4] !== undefined) {
      tokens.push(makeToken(m[4], start, "punct", false));
      if (m[4] === "." || m[4] === "!" || m[4] === "?") sentenceStart = true;
    }
  }
  return tokens;
}

/** Whole-string normalisation used for quick equality checks: NFC, no quotes, single spaces, no final punctuation. */
export function normaliseAnswer(input: string): string {
  return input
    .normalize("NFC")
    .replace(/[„“”"‚‘«»‹›]/g, "")
    .replace(APOSTROPHES, "'")
    .replace(/\s*(\.\.\.|…)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\s.!?;:,]+$/u, "")
    .trim();
}

export const isCapitalised = (s: string): boolean => {
  const c = s.charAt(0);
  return c !== c.toLowerCase() && c === c.toUpperCase();
};

/** Word tokens only. */
export const words = (tokens: Token[]): Token[] => tokens.filter((t) => t.kind !== "punct");

/** Text before the first gap marker in an exercise sentence, used to decide whether a gap starts a sentence. */
export function gapIsSentenceInitial(context: string | undefined): boolean {
  if (context === undefined) return true;
  const idx = context.indexOf("___");
  if (idx < 0) return true;
  const before = context.slice(0, idx).replace(/[„“”"‚‘«»\s]/g, "");
  return before === "" || /[.!?:]$/.test(before);
}
