import type { Exercise, GradeResult, GradeTask, PresentationMode, Rng } from "@dt/core";
import type { AnswerInput } from "@dt/engine";
import type { ReactNode } from "react";
import type { PracticeSettings } from "../data/practice.js";

/** Grades one answer with @dt/grader (the session adds level, mode and answer time). */
export type GradeFn = (
  task: GradeTask,
  answer: string,
  opts: { mode: PresentationMode; startedAt: number },
) => Promise<GradeResult>;

export interface PlayerProps {
  exercise: Exercise;
  /** Meta line above the prompt (topic, mode, "Wiederholung"). */
  meta?: ReactNode;
  rng: Rng;
  grade: GradeFn;
  settings: PracticeSettings;
  /** Called when the learner goes on: the answer is recorded only then (legacy: "Tippfehler" can still be fixed). */
  onDone: (input: AnswerInput) => void;
}
