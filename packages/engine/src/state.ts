// Engine state and the ratings over it (legacy 42-adapt.js: RTG, IT, PL, SEEN). Pure functions; nothing mutates.
//
// `EngineState` is derived from the learning event log like `LearnerState` (D9): `ratings` is exactly
// `LearnerState.ratings`; `items`, `seen` and `placement` are the engine's own memory (CCR-022 asks where they live).

import type { Exercise, TopicRating } from "@dt/core";
import {
  type GenericMode,
  KASUSOFF,
  LVBASE,
  type LegacyTier,
  MODEOFF,
  TARGET,
  type Tier,
  type TopicMode,
} from "./constants.js";
import type { LeitnerReview } from "./review.js";
import type { TopicIndex } from "./topics.js";

/** Per-item memory (legacy `kt6-items` entry). */
export interface ItemMemory<R = LeitnerReview> {
  topicId: string;
  /** Answers recorded. */
  n: number;
  /** Wrong answers. */
  wrong: number;
  /** Difficulty adjustment, −80 … 200 (legacy `adj`). */
  adj: number;
  /** Local day of the last answer. */
  last: number;
  review: R;
  /** Bank row (rebuilt by index for reviews). */
  bank?: { id: string; index: number } | undefined;
  /** Copy of a generated item answered wrongly, so it can come back (legacy `s`). */
  snapshot?: Exercise | undefined;
}

/** Start ratings per legacy tier from the placement test (legacy `kt6-place`). */
export type PlacementRatings = Partial<Record<LegacyTier, number>>;

export interface EngineState<R = LeitnerReview> {
  version: 1;
  ratings: Record<string, TopicRating>;
  items: Record<string, ItemMemory<R>>;
  /** Recently drawn keys per topic, newest last. */
  seen: Record<string, string[]>;
  placement: PlacementRatings | null;
}

export const emptyEngineState = <R = LeitnerReview>(): EngineState<R> => ({
  version: 1,
  ratings: {},
  items: {},
  seen: {},
  placement: null,
});

/** Expected success (legacy `elo`). Math.pow on purpose: the parity tests compare bit for bit. */
// biome-ignore lint/style/useExponentiationOperator: same operation as the legacy code, for exact parity
export const elo = (r: number, d: number): number => 1 / (1 + Math.pow(10, (d - r) / 400));

const placementOf = (state: EngineState<unknown>, tier: Tier): number | undefined =>
  tier === "G" || tier === "B2" || tier === "C1" ? (state.placement?.[tier] ?? undefined) : undefined;

/** Start rating of a topic (legacy `startR`): from the placement if there is one, else its tier base − 40. */
export function startRating(state: EngineState<unknown>, topics: TopicIndex, topicId: string): number {
  const tier = topics.tier(topicId);
  const p = placementOf(state, tier);
  return p != null ? p : LVBASE[tier] - 40;
}

/** Current topic rating (legacy `getR`). */
export const rating = (state: EngineState<unknown>, topics: TopicIndex, topicId: string): number =>
  state.ratings[topicId]?.r ?? startRating(state, topics, topicId);

/** Answers counted for the topic rating (legacy `tN`). */
export const answerCount = (state: EngineState<unknown>, topicId: string): number => state.ratings[topicId]?.n ?? 0;

/** Difficulty of an item in a generic mode (legacy `itemD`). */
export const itemDifficulty = (tier: Tier, mode: GenericMode, adj: number): number =>
  LVBASE[tier] + MODEOFF[mode] + (adj || 0);

/** Difficulty of a Kasus/pronoun answer (legacy `adaptRecordSimple`). */
export const topicModeDifficulty = (tier: Tier, mode: TopicMode): number => LVBASE[tier] + (KASUSOFF[mode] || 0);

/** Mastery 0–1: probability of writing a typical item of the topic correctly without options (legacy `mastery`). */
export const masteryOfRating = (r: number, tier: Tier): number => elo(r, LVBASE[tier] + MODEOFF.type);

export const mastery = (state: EngineState<unknown>, topics: TopicIndex, topicId: string): number =>
  masteryOfRating(rating(state, topics, topicId), topics.tier(topicId));

/** Rating that gives the mastery `m` (inverse of `masteryOfRating`). */
export const ratingForMastery = (m: number, tier: Tier): number =>
  LVBASE[tier] + MODEOFF.type - 400 * Math.log10(1 / m - 1);

/** How far the mode choice is from the target success rate. */
export const targetDistance = (r: number, d: number): number => Math.abs(elo(r, d) - TARGET);
