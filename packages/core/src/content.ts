// Section 3: Content types

import type { RubricId } from "./grading.js";
import type { Level, Rng, Skill, SourceRef } from "./types.js";

export interface ExerciseBase {
  id: string;
  key: string;
  topicId: string;
  level: Level;
  skill: Skill;
  prompt: string;
  explanation: string;
  refId?: string | undefined;
  lemmaHint?: string | undefined;
  tags?: string[] | undefined;
  source: SourceRef;
}

/**
 * Ported Kasus engine data. Placeholder until WS-02 ports the engine and defines the shape (CCR-002).
 */
export type KasusPhrase = Record<string, unknown>;

export type Exercise =
  | (ExerciseBase & { kind: "choice"; sentence?: string | undefined; options: string[]; answer: string })
  | (ExerciseBase & { kind: "gap"; sentence: string; answers: string[][]; options?: string[] | undefined })
  | (ExerciseBase & {
      kind: "tiles";
      pre: string;
      post: string;
      tiles: string[];
      decoys?: string[] | undefined;
      alternatives?: string[][] | undefined;
    })
  | (ExerciseBase & {
      kind: "rewrite";
      original: string; // sentence to rewrite; not `source`, which ExerciseBase uses for SourceRef (CCR-001)
      instruction: string;
      models: string[];
      target?: string | undefined;
    })
  | (ExerciseBase & {
      kind: "open";
      question: string;
      rubricId: RubricId;
      minWords?: number | undefined;
      maxWords?: number | undefined;
    })
  | (ExerciseBase & { kind: "dictation"; audioId: string; transcript: string })
  | (ExerciseBase & { kind: "kasus"; phrase: KasusPhrase });

/** How an exercise is presented; the adaptive engine chooses. */
export type PresentationMode = "choose" | "type" | "write" | "tiles" | "speak-aloud";

export interface Generator {
  id: string;
  topicId: string;
  level: Level;
  make(rng: Rng): Exercise;
  byIndex?(i: number, rng: Rng): Exercise | null;
}

export interface Topic {
  id: string;
  level: Level;
  category: string;
  title: string;
  subtitle: string;
  rule: string;
  refId?: string | undefined;
  generators: string[];
  hidden?: boolean | undefined;
}

export interface Chapter {
  id: string;
  level: Level;
  number: number;
  title: string;
  themes: string;
  intro: { summary: string; words: VocabEntry[] };
  modules: Module[];
  grammar: {
    title: string;
    refId?: string | undefined;
    practice: { topicId: string; generatorIdx?: number[] | undefined }[];
  }[];
  vocabulary: VocabEntry[];
  portrait?: { title: string; summary: string } | undefined;
  film?: { title: string; summary: string; words: VocabEntry[] } | undefined;
  exam?: string | undefined;
  strategy?: { title: string; tip: string } | undefined;
  redemittel: string[];
  source: SourceRef;
}

export interface Module {
  skills: ("L" | "H" | "S" | "W")[];
  summary: string;
  words: VocabEntry[];
  redemittel: string[];
  scenarioIds: string[];
  everyday?: string | undefined;
  reading?: Reading | undefined;
  listeningIds?: string[] | undefined;
}

export interface Reading {
  title: string;
  text: string;
  questions: { q: string; answer: string; distractors: string[] }[];
}

export interface VocabEntry {
  lemma: string;
  kind: "N" | "V" | "Adj" | "Adv" | "A" | "P" | "K";
  article?: "der" | "die" | "das" | undefined;
  plural?: string | null | undefined;
  definition: string;
  example?: string | undefined;
  level?: Level | undefined;
}

export interface GrammarRef {
  id: string;
  group: string;
  level: Level;
  title: string;
  keywords: string;
  short: string;
  examples?: string[] | undefined;
  bodyHtml: string;
}

export interface RedemittelCategory {
  id: string;
  side: "S" | "W";
  title: string;
  description: string;
}

export interface Redemittel {
  categoryId: string;
  text: string;
}
