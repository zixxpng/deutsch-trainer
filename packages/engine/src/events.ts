// Engine answers as contract `LearningEvent`s and back, so EngineState can be rebuilt from the event log (D9).
//
// Event shape written by the engine (documented in README):
//   feature/skill/itemKey/topicId/level as usual; `mode` = how the item was shown ("placement" for placement items);
//   `difficulty` = the engine's difficulty at the time; outcome.verdict "wrong" = not ok, anything else = ok;
//   meta.engine: "answer" | "rating" | "item" | "placement"; meta.engineMode: legacy mode ("mc", "type", "tap", …);
//   meta.track: "item" | "topic"; meta.tz: time-zone offset (minutes) for the local day;
//   meta.bank + meta.bankIndex: bank row; meta.snapshot: JSON of a generated item answered wrongly;
//   meta.review: answered as a review; meta.source: "legacy-import" on imported events.

import { type Exercise, ExerciseSchema, type LearningEvent } from "@dt/core";
import { dayNumber } from "./clock.js";
import type { GenericMode, TopicMode } from "./constants.js";
import { type AnswerRecord, type RecordContext, applyAnswer } from "./record.js";
import type { EngineState, PlacementRatings } from "./state.js";

const GENERIC: readonly string[] = ["mc", "tl", "type", "write"];
const TOPIC: readonly string[] = ["tap", "case", "spot", "type", "speak", "mine", "pron"];

type Meta = NonNullable<LearningEvent["meta"]>;

export const isOk = (verdict: LearningEvent["outcome"]["verdict"]): boolean => verdict !== "wrong";

/** Engine meta of an answer record (the rest of the event comes from the caller). */
export function answerMeta(a: AnswerRecord, tz: number): Meta {
  const meta: Meta = { engine: "answer", engineMode: a.mode, track: a.track, tz };
  if (a.track === "item") {
    if (a.bank) {
      meta.bank = a.bank.id;
      meta.bankIndex = a.bank.index;
    }
    if (!a.ok && !a.bank && a.snapshot) meta.snapshot = JSON.stringify(a.snapshot);
  }
  return meta;
}

function snapshotOf(json: unknown): Exercise | undefined {
  if (typeof json !== "string") return undefined;
  try {
    const parsed = ExerciseSchema.safeParse(JSON.parse(json));
    return parsed.success ? (parsed.data as Exercise) : undefined;
  } catch {
    return undefined;
  }
}

/** The answer an engine event records, or null for other events. */
export function eventAnswer(e: LearningEvent): AnswerRecord | null {
  const m = e.meta;
  if (!m || m.engine !== "answer" || !e.topicId) return null;
  const mode = String(m.engineMode);
  const tz = typeof m.tz === "number" ? m.tz : 0;
  const day = dayNumber({ now: e.ts, tz });
  const ok = isOk(e.outcome.verdict);
  if (m.track === "topic" && TOPIC.includes(mode)) {
    return { track: "topic", topicId: e.topicId, mode: mode as TopicMode, ok, day, now: e.ts };
  }
  if (m.track !== "item" || !GENERIC.includes(mode)) return null;
  const bank =
    typeof m.bank === "string" && typeof m.bankIndex === "number" ? { id: m.bank, index: m.bankIndex } : undefined;
  return {
    track: "item",
    topicId: e.topicId,
    key: e.itemKey,
    mode: mode as GenericMode,
    ok,
    bank,
    snapshot: snapshotOf(m.snapshot),
    day,
    now: e.ts,
  };
}

/** Applies one learning event to the engine state; events the engine does not know leave it unchanged. */
export function applyEvent<R>(state: EngineState<R>, ctx: RecordContext<R>, e: LearningEvent): EngineState<R> {
  const m = e.meta;
  if (!m) return state;
  switch (m.engine) {
    case "answer": {
      const a = eventAnswer(e);
      return a ? applyAnswer(state, ctx, a) : state;
    }
    case "rating": {
      // a rating snapshot (legacy import): sets the topic rating as it was
      if (!e.topicId || typeof m.r !== "number" || typeof m.n !== "number") return state;
      return { ...state, ratings: { ...state.ratings, [e.topicId]: { r: m.r, n: m.n, updated: e.ts } } };
    }
    case "item": {
      // an item memory snapshot (legacy import, `kt6-items`)
      if (!e.itemKey || !e.topicId || typeof m.box !== "number" || typeof m.due !== "number") return state;
      const num = (v: unknown) => (typeof v === "number" ? v : 0);
      const item = {
        topicId: e.topicId,
        n: num(m.n),
        wrong: num(m.wrong),
        adj: num(m.adj),
        last: num(m.last),
        review: ctx.scheduler.fromLeitner({ box: m.box, due: m.due, last: num(m.last) }),
        ...(typeof m.bank === "string" && typeof m.bankIndex === "number"
          ? { bank: { id: m.bank, index: m.bankIndex } }
          : {}),
      };
      const snapshot = snapshotOf(m.snapshot);
      return { ...state, items: { ...state.items, [e.itemKey]: snapshot ? { ...item, snapshot } : item } };
    }
    case "placement": {
      const placement: PlacementRatings = {};
      for (const tier of ["G", "B2", "C1"] as const) {
        const v = m[`rating${tier}`];
        if (typeof v === "number") placement[tier] = v;
      }
      return { ...state, placement };
    }
    default:
      return state;
  }
}

/** Rebuilds the engine state from events in order (`seen` is not part of the log and starts empty). */
export function replay<R>(
  events: readonly LearningEvent[],
  ctx: RecordContext<R>,
  from?: EngineState<R>,
): EngineState<R> {
  let state: EngineState<R> = from ?? { version: 1, ratings: {}, items: {}, seen: {}, placement: null };
  for (const e of events) state = applyEvent(state, ctx, e);
  return state;
}
