// Mode choice (legacy `pickMode` and `kasusAuto`): among the modes an item allows, the one whose expected success is
// closest to the target (≈ 72 %), with a little noise so the learner sees some variety. The allowed modes come from
// the `mode:*` tags lane 2b puts on every exercise (legacy `modesFor`), so the eligibility rules live in one place.

import type { Exercise, PresentationMode, Rng } from "@dt/core";
import { type GenericMode, KASUSOFF, LVBASE, type Tier, type TopicMode } from "./constants.js";
import { itemDifficulty, targetDistance } from "./state.js";

const FROM_TAG: Readonly<Record<string, GenericMode>> = {
  "mode:choose": "mc",
  "mode:tiles": "tl",
  "mode:type": "type",
  "mode:write": "write",
};

export const PRESENTATION_OF: Readonly<Record<GenericMode, PresentationMode>> = {
  mc: "choose",
  tl: "tiles",
  type: "type",
  write: "write",
};

/** The generic modes an exercise allows, in legacy order (legacy `modesFor`, read from the `mode:*` tags). */
export function allowedModes(ex: Exercise): GenericMode[] {
  const modes = (ex.tags ?? []).map((t) => FROM_TAG[t]).filter((m): m is GenericMode => m !== undefined);
  if (modes.length) return modes;
  return [ex.kind === "tiles" ? "tl" : ex.kind === "gap" && !ex.options ? "type" : "mc"];
}

/** Legacy `pickMode`: one random number per allowed mode when there is a choice, none otherwise. */
export function pickMode(ex: Exercise, r: number, tier: Tier, adj: number, rng: Rng): GenericMode {
  const ms = allowedModes(ex);
  const first = ms[0] ?? "mc";
  if (ms.length === 1) return first;
  let best = first;
  let bd = 9;
  for (const m of ms) {
    const d = targetDistance(r, itemDifficulty(tier, m, adj)) + rng.next() * 0.1;
    if (d < bd) {
      bd = d;
      best = m;
    }
  }
  return best;
}

/** Kasus modes the automatic choice uses, in legacy order. */
export const KASUS_AUTO_MODES: readonly TopicMode[] = ["case", "tap", "spot", "type"];

/** Legacy `kasusAuto`: recognise the case, then endings, then spot errors, then write (always on the Basis base). */
export function kasusAutoMode(r: number, rng: Rng): TopicMode {
  let best: TopicMode = "tap";
  let bd = 9;
  for (const m of KASUS_AUTO_MODES) {
    const d = targetDistance(r, LVBASE.G + KASUSOFF[m]) + rng.next() * 0.12;
    if (d < bd) {
      bd = d;
      best = m;
    }
  }
  return best;
}

/** How a Kasus/pronoun mode is shown, in contract terms. */
export const TOPIC_MODE_PRESENTATION: Readonly<Record<TopicMode, PresentationMode>> = {
  tap: "tiles",
  case: "choose",
  spot: "choose",
  type: "type",
  speak: "speak-aloud",
  mine: "type",
  pron: "choose",
};

/** Presentation of a generic pick; "Laut-Modus" shows speakable items aloud (legacy `renderItem` with `st.speak`). */
export function presentationOf(ex: Exercise, mode: GenericMode, speak: boolean): PresentationMode {
  if (!speak) return PRESENTATION_OF[mode];
  if (ex.tags?.includes("mode:speak-aloud")) return "speak-aloud";
  return ex.kind === "tiles" ? "tiles" : "choose";
}
