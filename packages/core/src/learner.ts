// Section 5: Learning events and learner state

import type { PresentationMode } from "./content.js";
import type { GradeResult } from "./grading.js";
import type { CardState } from "./srs.js";
import type { ErrorTag } from "./taxonomy.js";
import type { FeatureId, Level, Skill } from "./types.js";

export interface LearningEvent {
  id: string; // UUID v7 (time-ordered); makes sync idempotent
  ts: number; // ms epoch
  feature: FeatureId;
  skill: Skill;
  itemKey?: string | undefined; // exercise key, card id, article id, scenario id, listening id
  topicId?: string | undefined;
  level?: Level | undefined;
  mode?: PresentationMode | "review" | "quiz" | "chat" | "essay" | "mock-exam" | "placement" | undefined;
  difficulty?: number | undefined; // engine's difficulty estimate at the time
  outcome: {
    verdict: GradeResult["verdict"];
    score: number;
    errors?: ErrorTag[] | undefined;
  };
  durationMs?: number | undefined;
  meta?: Record<string, string | number | boolean> | undefined;
}

export interface TopicRating {
  r: number;
  n: number;
  updated: number;
}

export interface LearnerState {
  version: 1;
  ratings: Record<string, TopicRating>; // topic id → Elo
  skills: Record<Skill, { r: number; n: number; cefr: Level | null; confidence: number }>;
  errorProfile: Partial<Record<ErrorTag, number>>; // decayed counts
  srs: Record<string, CardState>; // item key or card id → FSRS state
  streak: { days: number; lastDay: string; freezes: number };
  placement?:
    | {
        date: string;
        level: Level;
        perSkill: Partial<Record<Skill, Level>>;
      }
    | undefined;
}
