// Placement (legacy "Einstufung", 42-adapt.js): 18 choose items that move up a tier after a correct answer and down
// after a wrong one, then start ratings per tier and a level estimate. WS-10 extends this to all levels and skills.

import { LEGACY_TIERS, LVBASE, type LegacyTier, PLACEMENT_ITEMS } from "./constants.js";
import type { PlacementRatings } from "./state.js";

export interface PlacementState {
  tier: LegacyTier;
  /** Items answered. */
  i: number;
  n: number;
  /** [correct, answered] per tier. */
  res: Record<LegacyTier, [number, number]>;
  /** Topics drawn so far. */
  used: string[];
}

export const startPlacement = (): PlacementState => ({
  tier: "B2",
  i: 0,
  n: PLACEMENT_ITEMS,
  res: { G: [0, 0], B2: [0, 0], C1: [0, 0] },
  used: [],
});

/** Legacy `placementAnswer`. */
export function placementAnswer(p: PlacementState, ok: boolean): PlacementState {
  const [c, n] = p.res[p.tier];
  const res = { ...p.res, [p.tier]: [c + (ok ? 1 : 0), n + 1] as [number, number] };
  const k = LEGACY_TIERS.indexOf(p.tier);
  const tier = (ok ? LEGACY_TIERS[Math.min(2, k + 1)] : LEGACY_TIERS[Math.max(0, k - 1)]) ?? p.tier;
  return { ...p, res, i: p.i + 1, tier };
}

export type PlacementLevel = "C1" | "B2+" | "B2" | "B1+";
export type PlacementRecommendation = "c1-start" | "b2-start" | "basis-first";

export interface PlacementResult {
  /** Start ratings per tier (legacy `kt6-place`). */
  ratings: Required<PlacementRatings>;
  level: PlacementLevel;
  recommendation: { id: PlacementRecommendation; level: "B2" | "C1"; chapter: number };
  res: Record<LegacyTier, [number, number]>;
}

/** Legacy recommendation texts (UI copy; views may use their own). */
export const PLACEMENT_RECOMMENDATION_TEXT: Readonly<Record<PlacementRecommendation, string>> = {
  "c1-start": "Starte mit dem C1-Kurs, Kapitel 1.",
  "b2-start": "Starte mit dem B2-Kurs, Kapitel 1, und übe die markierten Themen.",
  "basis-first": "Festige zuerst die Basis-Themen und beginne parallel mit B2, Kapitel 1.",
};

/** Legacy `placementResult`. */
export function placementResult(p: PlacementState): PlacementResult {
  const acc = (lv: LegacyTier): number | null => {
    const r = p.res[lv];
    return r[1] ? r[0] / r[1] : null;
  };
  const rating = (lv: LegacyTier): number => {
    const a = acc(lv);
    return a == null
      ? lv === "C1"
        ? LVBASE.C1 - 120
        : LVBASE[lv]
      : Math.round(LVBASE[lv] + Math.max(-250, Math.min(250, (a - 0.6) * 600)));
  };
  const ratings = { G: rating("G"), B2: rating("B2"), C1: rating("C1") };
  if (acc("G") == null) ratings.G = LVBASE.G + 150;
  const aB2 = acc("B2") || 0;
  const aC1 = acc("C1") || 0;
  const level: PlacementLevel = aC1 >= 0.7 ? "C1" : aB2 >= 0.7 ? "B2+" : aB2 >= 0.45 ? "B2" : "B1+";
  const recommendation =
    aC1 >= 0.6 && aB2 >= 0.75
      ? ({ id: "c1-start", level: "C1", chapter: 1 } as const)
      : aB2 >= 0.45
        ? ({ id: "b2-start", level: "B2", chapter: 1 } as const)
        : ({ id: "basis-first", level: "B2", chapter: 1 } as const);
  return { ratings, level, recommendation, res: p.res };
}
