// Section 1: Basics

export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export type Skill = "grammatik" | "wortschatz" | "lesen" | "hoeren" | "schreiben" | "sprechen";

/** Language for explanations and glosses (UI stays German). */
export type HelperLang = "en" | "ar" | "tr" | "uk" | "ru" | "fa" | "fr" | "es" | "pl" | "ro" | "it" | "pt";

export type FeatureId =
  | "heute"
  | "onboarding"
  | "kurs"
  | "ueben"
  | "grammatik"
  | "karteikarten"
  | "lesen"
  | "hoeren"
  | "sprechen"
  | "pruefung"
  | "profil"
  | "feedback";

/** Seeded random generator; generators must use this, never Math.random. */
export interface Rng {
  next(): number;
  int(maxExclusive: number): number;
  pick<T>(a: readonly T[]): T;
  shuffle<T>(a: T[]): T[];
}

/** Where a piece of content comes from. Required on everything external. */
export interface SourceRef {
  kind: "original" | "generated" | "external" | "user";
  /** "CC-BY-NC" only while the app is free and without ads (owner decision, CCR-060). */
  license: "proprietary-own" | "CC0" | "CC-BY" | "CC-BY-SA" | "CC-BY-NC" | "PD" | "link-only" | "user-owned";
  attribution?: string | undefined;
  sourceUrl?: string | undefined;
  generatedBy?: string | undefined;
  reviewed?: boolean | undefined;
}
