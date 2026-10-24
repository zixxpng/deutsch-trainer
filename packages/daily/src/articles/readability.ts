// Level estimation without AI (WS-05 task 5.3): the first Wiener Sachtextformel plus sentence length, long-word share
// and subordinate-clause rate, mapped to a CEFR level. The thresholds are a first estimate; the labelled eval of
// task 5.3 (100 texts, ≥ 75 % within ±1 level) still has to fit them. Each source also has a level band
// (MiniKlexikon writes for beginners, Wikipedia for adults), and the estimate is kept inside it.

import type { Level, ReadabilityMetrics } from "@dt/core";
import { LEVELS } from "@dt/core";
import { splitSentences, words } from "./text.js";

const SUBORDINATORS = new Set([
  "weil",
  "dass",
  "wenn",
  "obwohl",
  "obgleich",
  "sodass",
  "damit",
  "während",
  "nachdem",
  "bevor",
  "falls",
  "sofern",
  "indem",
  "solange",
  "sobald",
  "seitdem",
  "ob",
]);

/** Syllables of a German word: groups of vowels ("ei", "au", "eu", "ie" are one group, so one syllable). */
export function countSyllables(word: string): number {
  const groups = word.toLowerCase().match(/[aeiouyäöü]+/g);
  return Math.max(1, groups?.length ?? 0);
}

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;

/** Readability metrics of a text; `rareWordShare` counts words of more than 8 letters until WS-12 ships ranks. */
export function readabilityMetrics(text: string): ReadabilityMetrics {
  const ws = words(text);
  const sentences = splitSentences(text);
  if (ws.length === 0 || sentences.length === 0)
    return { wst: 1, avgSentenceLen: 0, rareWordShare: 0, subordinateRate: 0 };

  let many = 0; // ≥ 3 syllables
  let one = 0; // 1 syllable
  let long = 0; // > 6 letters
  let rare = 0; // > 8 letters
  let sub = 0;
  for (const w of ws) {
    const s = countSyllables(w);
    if (s >= 3) many++;
    if (s === 1) one++;
    if (w.length > 6) long++;
    if (w.length > 8) rare++;
    if (SUBORDINATORS.has(w.toLowerCase())) sub++;
  }
  const n = ws.length;
  const sl = n / sentences.length;
  // WSTF 1: 0.1935·MS + 0.1672·SL + 0.1297·IW − 0.0327·ES − 0.875 (MS, IW, ES in percent).
  const wst =
    0.1935 * ((100 * many) / n) + 0.1672 * sl + 0.1297 * ((100 * long) / n) - 0.0327 * ((100 * one) / n) - 0.875;
  return {
    wst: round(Math.min(15, Math.max(1, wst)), 1),
    avgSentenceLen: round(sl, 1),
    rareWordShare: round(rare / n, 2),
    subordinateRate: round(sub / sentences.length, 2),
  };
}

/** Upper WST bound of each level (C1 takes the rest). */
const WST_BOUNDS: readonly [Level, number][] = [
  ["A1", 4.5],
  ["A2", 6],
  ["B1", 8],
  ["B2", 10.5],
];

/**
 * The CEFR level of a text from its metrics, kept inside `band` (the source's levels) when given. Long sentences or
 * many long words push a text up one level. `confidence` grows with the distance to the nearest level boundary and
 * drops when the band had to correct the estimate.
 */
export function estimateLevel(
  metrics: ReadabilityMetrics,
  band?: readonly Level[],
): { level: Level; confidence: number } {
  let i = WST_BOUNDS.findIndex(([, max]) => metrics.wst <= max);
  if (i < 0) i = WST_BOUNDS.length;
  if ((metrics.avgSentenceLen > 18 || metrics.rareWordShare > 0.3) && i < WST_BOUNDS.length) i++;
  const nearest = Math.min(...WST_BOUNDS.map(([, b]) => Math.abs(metrics.wst - b)));
  let confidence = round(Math.min(0.9, 0.5 + nearest / 4), 2);

  let level = LEVELS[i] as Level;
  if (band && band.length > 0) {
    const order = (l: Level) => LEVELS.indexOf(l);
    const lo = Math.min(...band.map(order));
    const hi = Math.max(...band.map(order));
    const clamped = Math.min(hi, Math.max(lo, order(level)));
    if (clamped !== order(level)) confidence = round(confidence / 2, 2);
    level = LEVELS[clamped] as Level;
  }
  return { level, confidence };
}

/** Words per minute a learner reads at each level (slow, careful reading). */
const WPM: Record<Level, number> = { A1: 60, A2: 80, B1: 100, B2: 130, C1: 160, C2: 180 };

export const readingMinutes = (wordCount: number, level: Level): number =>
  Math.max(1, Math.round(wordCount / WPM[level]));

/** Word counts that fit each level (CLAUDE.md §7): A1 60–120, A2 120–200, B1 200–350, B2 350–600, C1 600+. */
export const LEVEL_WORDS: Record<Level, { min: number; max: number }> = {
  A1: { min: 60, max: 120 },
  A2: { min: 120, max: 200 },
  B1: { min: 200, max: 350 },
  B2: { min: 350, max: 600 },
  C1: { min: 600, max: 900 },
  C2: { min: 600, max: 1200 },
};
