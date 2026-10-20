// Small pure helpers over the exam definitions (content/exams). WS-10 builds the exam centre on top.

import type { ExamBand } from "./schemas.js";

/** The result band for a score and the weakest area (both in percent), as the legacy levelOf() chose it. */
export function examBand(bands: readonly ExamBand[], score: number, minArea: number): ExamBand {
  const band = bands.find((b) => score >= b.minScore && (b.minArea === undefined || minArea >= b.minArea));
  const fallback = bands[bands.length - 1];
  if (!fallback) throw new Error("no exam bands defined");
  return band ?? fallback;
}

/** Whether a result passes: the score and every area must reach the thresholds. */
export function examPassed(pass: { minScore: number; minArea: number }, score: number, minArea: number): boolean {
  return score >= pass.minScore && minArea >= pass.minArea;
}
