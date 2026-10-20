// Progress views over the engine state (legacy 50-hub.js, 52-heute-view.js, 55-kurs-view.js): mastery labels, weak
// topics, chapter progress and the grammar level estimate. WS-10's learner model builds on these.

import type { Chapter } from "@dt/core";
import type { LegacyTier } from "./constants.js";
import { type EngineState, answerCount, mastery } from "./state.js";
import { type TopicIndex, tierOf } from "./topics.js";

/** Mastery label data (legacy `levelWord` / `levelClass`): new below 5 answers, "good" ≥ 85 %, "low" < 50 %. */
export function masteryLabel(
  state: EngineState<unknown>,
  topics: TopicIndex,
  topicId: string,
): { isNew: boolean; percent: number; tone: "good" | "low" | "" } {
  const n = answerCount(state, topicId);
  const m = mastery(state, topics, topicId);
  return { isNew: n < 5, percent: Math.round(100 * m), tone: n < 5 ? "" : m >= 0.85 ? "good" : m < 0.5 ? "low" : "" };
}

/** Legacy "Jetzt dran": the three weakest visible topics with at least 6 answers, if below 70 %. */
export function weakTopics(state: EngineState<unknown>, topics: TopicIndex, count = 3): string[] {
  return topics.list
    .filter((t) => !t.hidden && answerCount(state, t.id) >= 6)
    .sort((a, b) => mastery(state, topics, a.id) - mastery(state, topics, b.id))
    .slice(0, count)
    .filter((t) => mastery(state, topics, t.id) < 0.7)
    .map((t) => t.id);
}

/**
 * Progress of a topic for the course (legacy `tScore`): mastery weighted by the amount practised (full from 12
 * answers). `accuracy` ([correct, answered]) is the legacy fallback for topics without a rating.
 */
export function topicScore(
  state: EngineState<unknown>,
  topics: TopicIndex,
  topicId: string,
  accuracy?: Readonly<Record<string, readonly [number, number]>>,
): number {
  const n = answerCount(state, topicId);
  if (n) return Math.min(1, n / 12) * mastery(state, topics, topicId);
  const x = accuracy?.[topicId];
  return x?.[1] ? Math.min(1, x[1] / 12) * (x[0] / x[1]) : 0;
}

/** Topics a chapter practises (legacy `chTopics` + the chapter word list `ws-<chapter id>`). */
export function chapterTopics(chapter: Pick<Chapter, "id" | "grammar">): string[] {
  const grammar = [...new Set(chapter.grammar.flatMap((g) => g.practice.map((p) => p.topicId)))];
  return [...grammar, `ws-${chapter.id}`];
}

/** Legacy `chProgress`: mean topic score of the chapter's topics; a chapter counts as done from 0.85. */
export function chapterProgress(
  state: EngineState<unknown>,
  topics: TopicIndex,
  chapter: Pick<Chapter, "id" | "grammar">,
  accuracy?: Readonly<Record<string, readonly [number, number]>>,
): number {
  const ids = chapterTopics(chapter);
  return ids.reduce((s, id) => s + topicScore(state, topics, id, accuracy), 0) / ids.length;
}

export type GrammarEstimate = "C1" | "B2+" | "B2" | "B1+" | "B1";

/** Legacy `gramLevels`: mean grammar mastery per tier and a level estimate once there is enough data. */
export function grammarLevels(
  state: EngineState<unknown>,
  topics: TopicIndex,
): { mastery: Record<LegacyTier, number>; estimate: GrammarEstimate | null; answers: number } {
  const mean = (tier: LegacyTier) => {
    const ids = topics.list.filter((t) => !t.hidden && t.category !== "wo" && tierOf(t) === tier).map((t) => t.id);
    return ids.length ? ids.reduce((s, id) => s + mastery(state, topics, id), 0) / ids.length : 0;
  };
  const m = { G: mean("G"), B2: mean("B2"), C1: mean("C1") };
  const answers = topics.list.reduce((s, t) => s + answerCount(state, t.id), 0);
  const estimate: GrammarEstimate | null =
    answers < 25 && !state.placement
      ? null
      : m.C1 >= 0.7
        ? "C1"
        : m.C1 >= 0.5 && m.B2 >= 0.75
          ? "B2+"
          : m.B2 >= 0.7
            ? "B2"
            : m.B2 >= 0.5
              ? "B1+"
              : "B1";
  return { mastery: m, estimate, answers };
}
