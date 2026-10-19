// Section 4: Grading types

import type { AIClient, ChatMessage } from "./platform.js";
import type { ErrorTag, Severity } from "./taxonomy.js";
import type { HelperLang, Level } from "./types.js";

export type RubricId =
  | "short-answer" // reading/listening open question
  | "message-a1"
  | "message-a2"
  | "letter-b1"
  | "forum-b2"
  | "essay-b2"
  | "essay-c1"
  | "chat-turn"
  | "speaking-monolog";

export type GradeTask =
  | {
      type: "exact";
      exerciseId: string;
      accepted: string[];
      lemmaHint?: string | undefined;
      voc?: boolean | undefined;
    }
  | { type: "tiles"; exerciseId: string; accepted: string[][] }
  | {
      type: "rewrite";
      exerciseId: string;
      source: string;
      instruction: string;
      models: string[];
      target?: string | undefined;
    }
  | {
      type: "open";
      exerciseId?: string | undefined;
      question: string;
      context?: string | undefined;
      rubricId: RubricId;
      level: Level;
      points?: string[] | undefined;
    }
  | { type: "dictation"; transcript: string }
  | {
      type: "chat-turn";
      scenarioId: string;
      history: ChatMessage[];
      level: Level;
    };

export interface GradeError {
  start: number;
  end: number; // character span in the learner's answer
  text: string;
  suggestion?: string | undefined;
  tag: ErrorTag;
  severity: Severity;
  message: string; // simple German
  helper?: string | undefined; // same in the helper language, if requested
  refId?: string | undefined;
}

export interface GradeResult {
  verdict: "correct" | "acceptable" | "partial" | "wrong";
  score: number; // 0..1
  layer: "exact" | "rules" | "languagetool" | "ai";
  errors: GradeError[];
  corrected?: string | undefined;
  explanation?: string | undefined;
  rubric?: { criterion: string; score: number; max: number; comment: string }[] | undefined;
  cefr?: Level | undefined;
  confidence: number; // 0..1; below 0.7 the UI offers "Meine Antwort stimmt auch"
  srsRating: 1 | 2 | 3 | 4; // FSRS: Again, Hard, Good, Easy
}

export interface Grader {
  grade(
    task: GradeTask,
    answer: string,
    ctx: {
      level: Level;
      helperLang?: HelperLang | undefined;
      ai?: AIClient | undefined;
      languageTool?: boolean | undefined;
    },
  ): Promise<GradeResult>;
}
