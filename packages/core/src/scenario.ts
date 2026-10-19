// Scenario (role-play) v2

import type { Level, SourceRef } from "./types.js";

export interface Scenario {
  id: string;
  level: Level;
  group: "alltag" | "beruf" | "studium" | "pruefung" | "kapitel" | "frei";
  chapterId?: string | undefined;
  type: "dialog" | "monolog" | "text";
  title: string;
  situation: string;
  learnerRole: string;
  persona?:
    | {
        name: string;
        role: string;
        register: "du" | "Sie";
        traits: string[];
        speakingStyle: string;
        hiddenAgenda?: string | undefined;
        opening: string;
      }
    | undefined;
  goals: { id: string; text: string }[];
  stages?: { id: string; goalIds: string[]; complication?: string | undefined }[] | undefined;
  levelConstraints?: string | undefined;
  targetVocab?: string[] | undefined;
  redemittel: string[];
  grammarFocus?: string | undefined;
  minWords?: number | undefined;
  model?: string | undefined;
  example?: string | undefined;
  source: SourceRef;
}
