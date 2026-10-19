// Personal and reflexive pronouns with every (person, case) reading.

import type { Case } from "./kasus.js";

export type PronPerson = "1sg" | "2sg" | "3sgm" | "3sgf" | "3sgn" | "1pl" | "2pl" | "3pl" | "formal" | "3refl";

export interface PronReading {
  person: PronPerson;
  case: Case;
  reflexive: boolean;
}

const R = (person: PronPerson, cases: Case[], reflexive = false): PronReading[] =>
  cases.map((c) => ({ person, case: c, reflexive }));

const TABLE: Record<string, PronReading[]> = {
  ich: R("1sg", ["N"]),
  mich: R("1sg", ["A"], true),
  mir: R("1sg", ["D"], true),
  du: R("2sg", ["N"]),
  dich: R("2sg", ["A"], true),
  dir: R("2sg", ["D"], true),
  er: R("3sgm", ["N"]),
  ihn: R("3sgm", ["A"]),
  ihm: [...R("3sgm", ["D"]), ...R("3sgn", ["D"])],
  sie: [...R("3sgf", ["N", "A"]), ...R("3pl", ["N", "A"]), ...R("formal", ["N", "A"])],
  ihr: [...R("3sgf", ["D"]), ...R("2pl", ["N"])],
  es: R("3sgn", ["N", "A"]),
  wir: R("1pl", ["N"]),
  uns: R("1pl", ["A", "D"], true),
  euch: R("2pl", ["A", "D"], true),
  ihnen: [...R("3pl", ["D"]), ...R("formal", ["D"])],
  sich: R("3refl", ["A", "D"], true),
};

export function pronounReadings(lower: string): PronReading[] {
  return TABLE[lower] ?? [];
}

export function isPersonalPronoun(lower: string): boolean {
  return lower in TABLE;
}

export type PronounRelation = "case" | "reflexive" | "person";

/** How two pronoun forms differ: same person in another case, reflexive confusion, or another person. */
export function comparePronouns(expected: string, learner: string): PronounRelation | null {
  const re = pronounReadings(expected);
  const rl = pronounReadings(learner);
  if (re.length === 0 || rl.length === 0) return null;
  if (re.some((a) => rl.some((b) => a.person === b.person))) return "case";
  if (expected === "sich" || learner === "sich") return "reflexive";
  return "person";
}

/** Cases the expected pronoun can stand for. */
export function pronounCases(lower: string): Case[] {
  return [...new Set(pronounReadings(lower).map((r) => r.case))];
}
