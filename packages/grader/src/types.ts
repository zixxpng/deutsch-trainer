// Internal types of the grader.

import type { ErrorTag, Severity } from "@dt/core";
import type { Token } from "./normalise.js";
import type { MessageParams } from "./taxonomy.js";

export type Mode = "exact" | "tiles" | "rewrite" | "dictation";

/** One error found by a layer, before it becomes a GradeError. */
export interface Finding {
  tag: ErrorTag;
  severity: Severity;
  variant: string;
  params: MessageParams;
  /** Character span in the learner's answer (end exclusive; start = end for a missing word). */
  start: number;
  end: number;
  suggestion?: string | undefined;
  confidence: number;
  kind: "pair" | "missing" | "extra" | "order" | "punct" | "task";
  /** Indices into the expected sentence words this finding concerns. */
  exp: number[];
}

/** What the grader knows about the task beyond the two strings. */
export interface TaskInfo {
  mode: Mode;
  lemmaHint?: string | undefined;
  voc: boolean;
  swiss: boolean;
  /** Konjunktiv / Passiv / tense targets named by the task (rewrite target, instruction). */
  target: string;
  /** Word stems from the rewrite source sentence (for weak-preterite detection). */
  sourceStems: string[];
  /** Exact task: the first answer word does not start the exercise sentence. */
  gapMidSentence: boolean;
}

/** The expected answer embedded in its sentence. */
export interface Expected {
  /** All words of the expected sentence (for exact tasks: the exercise sentence with the answer filled in). */
  sentence: Token[];
  /** Sentence indices of the answer words (all indices for full-sentence tasks). */
  answer: number[];
  /** Punctuation after a sentence word index. */
  boundaries: Map<number, string>;
  /** Clause number of each sentence word. */
  clauseOf: number[];
  /** Clause contains a finite auxiliary or modal verb. */
  clauseHasAux: boolean[];
}
