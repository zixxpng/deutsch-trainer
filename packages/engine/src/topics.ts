// Topics as the engine sees them: tier (difficulty base), skill, visibility. A compiled topic from the `topics`
// chunk of @dt/content fits `EngineTopic`.

import type { Level, Skill } from "@dt/core";
import type { Tier } from "./constants.js";

export interface EngineTopic {
  id: string;
  level: Level;
  category: string;
  /** Legacy level "G" (Basis), stored as level B1 + basis (CCR-004). */
  basis?: true | undefined;
  hidden?: boolean | undefined;
  /** Topics practised with their own engine (Kasus trainer, pronoun drill). */
  special?: "kasus" | "pron" | undefined;
  refId?: string | undefined;
  generators: readonly string[];
}

const LEVEL_TIER: Readonly<Record<Level, Tier>> = { A1: "A1", A2: "A2", B1: "G", B2: "B2", C1: "C1", C2: "C2" };

/** Tier of a topic (legacy `tLv`): Basis and B1 → "G", otherwise the level. */
export const tierOf = (t: Pick<EngineTopic, "level" | "basis">): Tier => (t.basis ? "G" : LEVEL_TIER[t.level]);

/** Skill of a topic: vocabulary topics (category "wo") train Wortschatz, all others Grammatik. */
export const skillOf = (t: Pick<EngineTopic, "category">): Skill => (t.category === "wo" ? "wortschatz" : "grammatik");

/** Hub order of the tiers (legacy `LVORD`, extended). */
const TIER_ORDER: Readonly<Record<Tier, number>> = { A1: -2, A2: -1, G: 0, B2: 1, C1: 2, C2: 3 };

/** The topics in legacy order with lookups. */
export class TopicIndex {
  readonly list: readonly EngineTopic[];
  private readonly byId: ReadonlyMap<string, EngineTopic>;

  constructor(topics: readonly EngineTopic[]) {
    this.list = topics;
    this.byId = new Map(topics.map((t) => [t.id, t]));
  }

  get(id: string): EngineTopic | undefined {
    return this.byId.get(id);
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  /** Legacy `tLv`: unknown topics count as B2. */
  tier(id: string): Tier {
    const t = this.byId.get(id);
    return t ? tierOf(t) : "B2";
  }

  /** Legacy `visibleTopics()`: not hidden, optionally one tier, sorted by tier then legacy order. */
  visible(tier: Tier | null = null): EngineTopic[] {
    return this.list
      .filter((t) => !t.hidden && (!tier || tierOf(t) === tier))
      .map((t, i) => [t, i] as const)
      .sort((a, b) => TIER_ORDER[tierOf(a[0])] - TIER_ORDER[tierOf(b[0])] || a[1] - b[1])
      .map((x) => x[0]);
  }
}
