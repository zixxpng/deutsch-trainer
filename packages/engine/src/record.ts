// Recording an answer (legacy `adaptRecord`, `adaptRecordSimple`, `saveAdapt`) as a pure reducer over EngineState.

import type { Exercise } from "@dt/core";
import { type EngineMode, type GenericMode, ITEM_MEMORY_KEEP, ITEM_MEMORY_MAX, type TopicMode } from "./constants.js";
import type { ReviewScheduler } from "./review.js";
import { type EngineState, type ItemMemory, elo, itemDifficulty, rating, topicModeDifficulty } from "./state.js";
import type { TopicIndex } from "./topics.js";

/**
 * One answer as the engine records it. `track: "item"` is a generic exercise (rating + item memory);
 * `track: "topic"` is a Kasus/pronoun answer (rating only).
 */
export type AnswerRecord =
  | {
      track: "item";
      topicId: string;
      key?: string | undefined;
      mode: GenericMode;
      ok: boolean;
      bank?: { id: string; index: number } | undefined;
      /** The exercise, kept when a generated (non-bank) item is answered wrongly. */
      snapshot?: Exercise | undefined;
      day: number;
      now: number;
    }
  | { track: "topic"; topicId: string; mode: TopicMode; ok: boolean; day: number; now: number };

export interface RecordContext<R> {
  topics: TopicIndex;
  scheduler: ReviewScheduler<R>;
}

/** K factor of the topic rating: fast at first, then steadier (legacy). */
const itemK = (n: number): number => (n < 10 ? 48 : n < 40 ? 32 : 20);
const topicK = (n: number): number => (n < 10 ? 40 : 24);

/** Difficulty of the answer at the time it was given. */
export function answerDifficulty<R>(state: EngineState<R>, ctx: RecordContext<R>, a: AnswerRecord): number {
  const tier = ctx.topics.tier(a.topicId);
  if (a.track === "topic") return topicModeDifficulty(tier, a.mode);
  const adj = a.key ? (state.items[a.key]?.adj ?? 0) : 0;
  return itemDifficulty(tier, a.mode, adj);
}

/** Applies one answer. Unknown topics change nothing (legacy `if(!TOPIC[tp])return`). */
export function applyAnswer<R>(state: EngineState<R>, ctx: RecordContext<R>, a: AnswerRecord): EngineState<R> {
  if (!ctx.topics.has(a.topicId)) return state;
  const r = rating(state, ctx.topics, a.topicId);
  const p = elo(r, answerDifficulty(state, ctx, a));
  const prev = state.ratings[a.topicId];
  const n = prev?.n ?? 0;
  const k = a.track === "item" ? itemK(n) : topicK(n);
  const ratings = {
    ...state.ratings,
    [a.topicId]: { r: Math.round(r + k * ((a.ok ? 1 : 0) - p)), n: n + 1, updated: a.now },
  };
  let items = state.items;
  if (a.track === "item" && a.key && (a.bank || !a.ok || items[a.key])) {
    items = { ...items, [a.key]: nextItem(items[a.key], a, ctx.scheduler) };
  }
  return prune({ ...state, ratings, items }, ctx.scheduler);
}

function nextItem<R>(
  e: ItemMemory<R> | undefined,
  a: Extract<AnswerRecord, { track: "item" }>,
  scheduler: ReviewScheduler<R>,
): ItemMemory<R> {
  const review = scheduler.next(e?.review, { ok: a.ok, mode: a.mode, day: a.day, now: a.now });
  const out: ItemMemory<R> = {
    topicId: a.topicId,
    n: (e?.n ?? 0) + 1,
    wrong: (e?.wrong ?? 0) + (a.ok ? 0 : 1),
    adj: a.ok ? Math.max(-80, (e?.adj ?? 0) - 10) : Math.min(200, (e?.adj ?? 0) + 30),
    last: a.day,
    review,
  };
  // bank rows are rebuilt by index; generated items keep a copy after a mistake until they are well known
  const bank = a.bank ?? e?.bank;
  if (bank) out.bank = bank;
  let snapshot = e?.snapshot;
  if (a.ok) {
    if (scheduler.dropsSnapshot(review)) snapshot = undefined;
  } else if (!a.bank && a.snapshot) snapshot = a.snapshot;
  if (snapshot) out.snapshot = snapshot;
  return out;
}

/** Legacy `saveAdapt`: above 2,500 entries, drop the best-known and oldest down to 2,200. */
export function prune<R>(state: EngineState<R>, scheduler: ReviewScheduler<R>): EngineState<R> {
  const keys = Object.keys(state.items);
  if (keys.length <= ITEM_MEMORY_MAX) return state;
  const items = state.items;
  const order = (k: string) => items[k] as ItemMemory<R>;
  keys.sort((a, b) => scheduler.pruneOrder(order(a), order(b)));
  const drop = new Set(keys.slice(0, keys.length - ITEM_MEMORY_KEEP));
  const kept: Record<string, ItemMemory<R>> = {};
  for (const k of Object.keys(items)) {
    const e = items[k];
    if (e && !drop.has(k)) kept[k] = e;
  }
  return { ...state, items: kept };
}

export type { EngineMode };
