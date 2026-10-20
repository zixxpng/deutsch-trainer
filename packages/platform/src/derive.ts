import type { LearnerState, LearningEvent, Skill } from "@dt/core";

/**
 * Turns the event log into a LearnerState, one event at a time, in log order (ts, then id).
 *
 * The stores cache the result and feed new events through `apply` as they arrive, so loading the state stays fast
 * however long the log gets. WS-10 replaces the basic reducer with the learner model; bumping `version` makes every
 * store recompute its cached state from the log on the next read.
 */
export interface StateReducer {
  /** Identifies the derivation; a cached state written by another version is discarded and rebuilt. */
  readonly version: string;
  initial(): LearnerState;
  /** May update `state` in place; returns the new state. Must not keep references to `event`. */
  apply(state: LearnerState, event: LearningEvent): LearnerState;
}

const SKILLS: Skill[] = ["grammatik", "wortschatz", "lesen", "hoeren", "schreiben", "sprechen"];

function initialState(): LearnerState {
  const skills = {} as LearnerState["skills"];
  for (const skill of SKILLS) skills[skill] = { r: 1000, n: 0, cefr: null, confidence: 0 };
  return {
    version: 1,
    ratings: {},
    skills,
    errorProfile: {},
    srs: {},
    streak: { days: 0, lastDay: "", freezes: 0 },
  };
}

/** Counts per skill and topic and an error profile. Placeholder until WS-10's learner model plugs in. */
export const basicStateReducer: StateReducer = {
  version: "basic-1",
  initial: initialState,
  apply(s, ev) {
    const skill = s.skills[ev.skill];
    if (skill) skill.n += 1;
    if (ev.topicId) {
      const tr = s.ratings[ev.topicId] ?? { r: 1000, n: 0, updated: ev.ts };
      tr.n += 1;
      tr.updated = ev.ts;
      s.ratings[ev.topicId] = tr;
    }
    for (const err of ev.outcome.errors ?? []) {
      s.errorProfile[err] = (s.errorProfile[err] ?? 0) + 1;
    }
    return s;
  },
};

/** Log order: by timestamp, ties broken by id (UUID v7 ids are time-ordered too). */
export function compareEvents(a: Pick<LearningEvent, "ts" | "id">, b: Pick<LearningEvent, "ts" | "id">): number {
  return a.ts - b.ts || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function deriveState(events: Iterable<LearningEvent>, reducer: StateReducer = basicStateReducer): LearnerState {
  let s = reducer.initial();
  for (const ev of events) s = reducer.apply(s, ev);
  return s;
}
