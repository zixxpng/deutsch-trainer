import { tierOf } from "@dt/engine/light";
import { LevelBadge } from "@dt/ui";
import type { HubTier, TopicEntry } from "./data/practice.js";

/** Legacy `LVNAME`: the Basis tier ("G") is called Basis. */
export const tierName = (tier: string): string => (tier === "G" ? "Basis" : tier);

/** The level tag of a topic (legacy `lvBadge`): Basis topics are B1 + basis (CCR-004) and say "Basis". */
export function TopicLevel({ topic }: { topic: Pick<TopicEntry, "level" | "basis"> }) {
  if (topic.basis)
    return (
      <span className="inline-flex items-center rounded-xs bg-surface-2 px-1.5 py-0.5 font-bold text-ink-2 text-xs leading-none">
        <span className="sr-only">Niveau </span>Basis
      </span>
    );
  return <LevelBadge level={topic.level} />;
}

export const hubTierOf = (topic: Pick<TopicEntry, "level" | "basis">): HubTier | null => {
  const tier = tierOf(topic);
  return tier === "G" || tier === "B2" || tier === "C1" ? tier : null;
};
