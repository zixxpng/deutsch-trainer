// Verdict, score, SRS rating and confidence (WS-03 task 3.5).

import type { GradeResult, PresentationMode } from "@dt/core";
import type { Finding } from "./types.js";

export type Verdict = GradeResult["verdict"];

const RANK: Record<Verdict, number> = { correct: 3, acceptable: 2, partial: 1, wrong: 0 };
export const verdictRank = (v: Verdict): number => RANK[v];

/** correct = matches an accepted answer; acceptable = different but right; partial = only minor errors; wrong = a major error. */
export function verdictOf(findings: Finding[], acceptableNotes: number): Verdict {
  if (findings.some((f) => f.severity === "major")) return "wrong";
  if (findings.length > 0) return "partial";
  return acceptableNotes > 0 ? "acceptable" : "correct";
}

/** Score in 0..1. Wrong answers keep some credit for the words that were right. */
export function scoreOf(verdict: Verdict, findings: Finding[], matched: number, total: number): number {
  switch (verdict) {
    case "correct":
      return 1;
    case "acceptable":
      return 0.9;
    case "partial":
      return Math.max(0.6, round2(1 - 0.1 * findings.length));
    case "wrong": {
      const majors = findings.filter((f) => f.severity === "major").length;
      const credit = total > 0 ? matched / total : 0;
      return Math.max(0, Math.min(0.45, round2(0.5 * credit - 0.1 * Math.max(0, majors - 1))));
    }
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface RatingContext {
  durationMs?: number | undefined;
  mode?: PresentationMode | undefined;
  expectedWords: number;
}

/** FSRS rating: wrong → Again (1), partial → Hard (2), correct/acceptable → Good (3); a fast correct answer typed in a hard mode → Easy (4). */
export function srsRating(verdict: Verdict, ctx: RatingContext): 1 | 2 | 3 | 4 {
  if (verdict === "wrong") return 1;
  if (verdict === "partial") return 2;
  if (verdict === "correct" && ctx.durationMs !== undefined && (ctx.mode === "type" || ctx.mode === "write")) {
    const fast = Math.max(3000, 1500 * ctx.expectedWords);
    if (ctx.durationMs > 0 && ctx.durationMs <= fast) return 4;
  }
  return 3;
}

/** Confidence of a verdict: how sure the deterministic layers are. Below 0.7 the UI offers "Meine Antwort stimmt auch". */
export function confidenceOf(
  verdict: Verdict,
  findings: Finding[],
  noteConfidence: number,
  identical: boolean,
): number {
  if (verdict === "correct") return identical ? 1 : 0.98;
  if (verdict === "acceptable") return noteConfidence;
  const relevant = verdict === "wrong" ? findings.filter((f) => f.severity === "major") : findings;
  return round2(Math.min(...relevant.map((f) => f.confidence), 1));
}
