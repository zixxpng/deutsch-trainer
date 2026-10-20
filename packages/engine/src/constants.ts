// Constants of the legacy adaptive engine (legacy/src/js/42-adapt.js, 30-kasus-engine.js), unchanged.
// "Every exercise should be hard enough that the learner solves it with about 70 % probability."

/**
 * Difficulty tier of a topic. The legacy app had three: "G" (Basis, below B2), "B2" and "C1". A1, A2 and C2 are
 * port extensions for content that legacy did not have (WS-08); no legacy topic uses them.
 */
export type Tier = "A1" | "A2" | "G" | "B2" | "C1" | "C2";

/** Legacy tiers, in placement order. */
export type LegacyTier = "G" | "B2" | "C1";
export const LEGACY_TIERS: readonly LegacyTier[] = ["G", "B2", "C1"];

/** Base difficulty per tier (legacy `LVBASE`; A1, A2, C2 extend it in steps of 120). */
export const LVBASE: Readonly<Record<Tier, number>> = { A1: 760, A2: 880, G: 1000, B2: 1120, C1: 1240, C2: 1360 };

/** Generic presentation modes of the legacy engine: choose, tiles, type the answer, write the whole sentence. */
export type GenericMode = "mc" | "tl" | "type" | "write";
/** Kasus trainer modes and the pronoun drill; their results only move the topic rating (legacy `adaptRecordSimple`). */
export type TopicMode = "tap" | "case" | "spot" | "type" | "speak" | "mine" | "pron";
export type EngineMode = GenericMode | TopicMode;

/** Difficulty offset per generic mode (legacy `MODEOFF`). */
export const MODEOFF: Readonly<Record<GenericMode, number>> = { mc: -120, tl: -20, type: 110, write: 170 };

/** Difficulty offset per Kasus/pronoun mode (legacy `KASUSOFF`). */
export const KASUSOFF: Readonly<Record<TopicMode, number>> = {
  tap: -60,
  case: -120,
  spot: -40,
  type: 110,
  speak: 0,
  mine: 110,
  pron: -120,
};

/** Target success probability for mode choice (legacy `TARGET`). */
export const TARGET = 0.72;

/** Leitner box intervals in days (legacy `BOXDAYS`). */
export const BOXDAYS: readonly number[] = [0, 1, 3, 7, 14, 30, 60];

/** Item memory is pruned to KEEP entries once it holds more than MAX (legacy `saveAdapt`). */
export const ITEM_MEMORY_MAX = 2500;
export const ITEM_MEMORY_KEEP = 2200;

/** Recently seen keys kept per topic (legacy `kt4-seen`). */
export const SEEN_MAX = 120;
/** Draw attempts before an item is accepted even if it was seen recently (legacy `genItem`). */
export const DRAW_TRIES = 25;

/** Items per round, due items mixed into a topic round and into "Gemischt" (legacy `startRound`, `newRound`). */
export const ROUND_SIZE = 10;
export const ROUND_DUE_TOPIC = 4;
export const ROUND_DUE_MIX = 3;
export const REVIEW_ROUND_MAX = 20;
/** Answers before a wrong generic item comes back (legacy `requeueG`) and a wrong Kasus phrase (legacy `requeue`). */
export const REQUEUE_WAIT = 4;
export const KASUS_REQUEUE_WAIT = 3;
/** Missed items listed in the round summary (legacy `roundCount`). */
export const ROUND_MISS_MAX = 6;

/** Placement: items, start tier and the topics drawn per tier (legacy `PLACE_TOPICS`). */
export const PLACEMENT_ITEMS = 18;
export const PLACE_TOPICS: Readonly<Record<LegacyTier, readonly string[]>> = {
  G: ["prt", "perf", "rel", "ns", "wechsel", "modal", "ka", "iq"],
  B2: ["konj2", "passiv", "vpraep", "zw", "inf", "wer", "vergl", "konj1", "nvv", "gen", "indef", "modsatz"],
  C1: [
    "kon1",
    "rede",
    "subjobj",
    "weiterf",
    "nvtk",
    "zuals",
    "passc1",
    "modpart",
    "modsubj",
    "modalit",
    "kondc1",
    "infz",
  ],
};
