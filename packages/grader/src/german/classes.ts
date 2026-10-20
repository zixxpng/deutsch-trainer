// Word-class tests on tokens (no lexicon needed).

import { type Token, isCapitalised } from "../normalise.js";
import { isDeterminerForm } from "./kasus.js";
import { isFiniteParadigmForm, paradigmReadings } from "./paradigms.js";
import { isPersonalPronoun } from "./pronouns.js";
import {
  ADVERBS,
  CONNECTOR_ADVERBS,
  CONTRACTIONS,
  COORDINATORS,
  INFINITIVE_CONJ,
  MODAL_PARTICLES,
  NEGATION,
  PREPOSITIONS,
  QUESTION_WORDS,
  SEPARABLE_PARTICLES,
  SUBORDINATORS,
} from "./words.js";

const PRON_ADV =
  /^(?:da|wo)r?(an|auf|aus|bei|durch|für|gegen|hinter|in|mit|nach|neben|über|um|unter|von|vor|zu|zwischen)$/;

export const RELATIVE_ONLY = new Set(["dessen", "deren", "denen", "derer"]);

export const isPrep = (w: string): boolean => PREPOSITIONS.has(w) || w in CONTRACTIONS;
export const prepBase = (w: string): string => CONTRACTIONS[w]?.prep ?? w;
export const pronAdvPrep = (w: string): string | null => {
  if (w === "da" || w === "wo" || w === "dar" || w === "wor") return null;
  const m = PRON_ADV.exec(w);
  return m ? (m[1] ?? null) : null;
};
export const isConnector = (w: string): boolean =>
  SUBORDINATORS.has(w) || COORDINATORS.has(w) || CONNECTOR_ADVERBS.has(w) || INFINITIVE_CONJ.has(w);
export const isNegation = (w: string): boolean => NEGATION.has(w);
export const isKeinForm = (w: string): boolean => /^kein(e|en|em|er|es)?$/.test(w);
export const isQuestionWord = (w: string): boolean => QUESTION_WORDS.has(w);
export const isAdverb = (w: string): boolean => ADVERBS.has(w);
export const isModalParticle = (w: string): boolean => MODAL_PARTICLES.has(w);
export const isSeparableParticle = (w: string): boolean => SEPARABLE_PARTICLES.has(w);
export const isDet = (w: string): boolean => isDeterminerForm(w);
export const isPron = (w: string): boolean => isPersonalPronoun(w);

/** Closed-class word (function word) that is never a content word. */
export function isClosedClass(w: string): boolean {
  return (
    isDet(w) ||
    isPron(w) ||
    isPrep(w) ||
    pronAdvPrep(w) !== null ||
    isConnector(w) ||
    isNegation(w) ||
    isQuestionWord(w) ||
    isAdverb(w) ||
    isModalParticle(w) ||
    RELATIVE_ONLY.has(w) ||
    w === "zu" ||
    w === "es"
  );
}

const SEP_RE =
  "(?:ab|an|auf|aus|bei|ein|fest|fort|her|hin|los|mit|nach|vor|weg|zu|zurück|zusammen|teil|statt|kennen|vorbei|weiter|heim|um)";
const GE_PARTICIPLE = new RegExp(`^${SEP_RE}?ge\\p{L}{2,}(?:t|en)$`, "u");
const IERT_PARTICIPLE = /^\p{L}{3,}iert$/u;
const INSEP_PARTICIPLE = new RegExp(
  `^${SEP_RE}?(?:be|emp|ent|er|miss|ver|zer|über|unter|durch|hinter|wider|voll)\\p{L}{2,}(?:t|en)$`,
  "u",
);

/** Shape of a past participle (gemacht, angerufen, telefoniert, verkauft, unterschrieben). */
export function hasParticipleShape(w: string): boolean {
  if (paradigmReadings(w).some((r) => r.mood === "part")) return true;
  return GE_PARTICIPLE.test(w) || IERT_PARTICIPLE.test(w) || INSEP_PARTICIPLE.test(w);
}

/** Partizip I used as an adjective (weinende, beschließenden). */
export function isPresentParticipleAdj(w: string): boolean {
  return /\p{L}{2,}end(?:e|en|em|er|es)?$/u.test(w) && !/^(?:jugend|tugend|abend)/.test(w);
}

/** Lowercase infinitive shape (machen, lächeln, wandern). */
export const hasInfinitiveShape = (w: string): boolean => /\p{L}{2,}(?:en|eln|ern|n)$/u.test(w);

export function isVerbLemma(lemma: string): boolean {
  return !isCapitalised(lemma) && /(?:en|eln|ern)$/.test(lemma) && !isDet(lemma.toLowerCase());
}

/** A noun as written: capitalised and not merely at the start of a sentence. */
export function looksLikeNoun(t: Token): boolean {
  return t.kind === "word" && isCapitalised(t.norm) && !(t.sentenceStart && isClosedClass(t.lower));
}

/** Attributive position: lowercase word directly before a noun (adjective or participle). */
export function inAttributivePosition(t: Token, next: Token | undefined): boolean {
  if (t.kind !== "word" || !next || next.kind !== "word") return false;
  if (isCapitalised(t.norm) && !t.sentenceStart) return false;
  if (isClosedClass(t.lower) || isFiniteParadigmForm(t.lower)) return false;
  return isCapitalised(next.norm) && !isClosedClass(next.lower);
}

/** Could this token be a finite verb? Used to locate the verb in an expected (correct) sentence. */
export function isVerbCandidate(t: Token, next: Token | undefined): boolean {
  if (t.kind !== "word") return false;
  const w = t.lower;
  if (isFiniteParadigmForm(w)) return true;
  if (isClosedClass(w) || RELATIVE_ONLY.has(w)) return false;
  if (isCapitalised(t.norm) && !t.sentenceStart) return false;
  if (inAttributivePosition(t, next)) return false;
  return true;
}
