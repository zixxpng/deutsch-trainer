import type { LearningEvent } from "@dt/core";

/** Deterministic learning event for contract tests; `n` makes the id and timestamp unique. */
export function contractEvent(
  n: number,
  over: Partial<Pick<LearningEvent, "feature" | "skill" | "itemKey" | "topicId" | "ts">> = {},
): LearningEvent {
  return {
    id: `00000000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`,
    ts: 1_760_000_000_000 + n * 1000,
    feature: "ueben",
    skill: "grammatik",
    topicId: "passiv",
    itemKey: `item-${n}`,
    outcome: { verdict: "correct", score: 1, errors: ["VERB.PASSIV"] },
    ...over,
  };
}
