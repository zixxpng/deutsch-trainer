// Review scheduling behind a small interface. The legacy Leitner boxes (42-adapt.js) are the default; WS-07's FSRS
// replaces them by implementing `ReviewScheduler<CardState>` (see README, "Replacing Leitner with FSRS").

import { BOXDAYS, type EngineMode } from "./constants.js";

export interface ReviewInput {
  ok: boolean;
  mode: EngineMode;
  /** Local day number of the answer. */
  day: number;
  /** ms epoch of the answer. */
  now: number;
}

/** What a scheduler needs to seed its state from a legacy Leitner entry (legacy import, `kt6-items`). */
export interface LeitnerSeed {
  box: number;
  due: number;
  last?: number | undefined;
}

export interface ReviewScheduler<R> {
  readonly id: string;
  /** Review state after an answer; `prev` is undefined for an item seen for the first time. */
  next(prev: R | undefined, input: ReviewInput): R;
  /** Due for review on `day` (legacy `e.due <= today()`). */
  isDue(r: R, day: number, now: number): boolean;
  /** Well known and not due: fresh draws skip it (legacy `e.b >= 2 && e.due > today()`). */
  isSecure(r: R, day: number, now: number): boolean;
  /** Order of due items, most urgent first (legacy: lower box, then earlier due day). */
  compare(a: R, b: R): number;
  /** After a correct answer: the stored copy of a generated item is no longer needed (legacy `b >= 3`). */
  dropsSnapshot(r: R): boolean;
  /** Pruning order when the memory is full: entries sorting first are removed first (legacy `saveAdapt`). */
  pruneOrder(a: { review: R; last: number }, b: { review: R; last: number }): number;
  /** State from a legacy Leitner entry (legacy import). */
  fromLeitner(seed: LeitnerSeed): R;
}

/** Legacy Leitner state: box 0–6 and the local day it is due. */
export interface LeitnerReview {
  box: number;
  due: number;
}

export const leitnerScheduler: ReviewScheduler<LeitnerReview> = {
  id: "leitner",
  next(prev, { ok, mode, day }) {
    let box = prev?.box ?? 0;
    if (ok) {
      // a correct choice no longer promotes beyond box 2: choosing is easier than writing
      if (!(mode === "mc" && box >= 2)) box = Math.min(box + 1, BOXDAYS.length - 1);
    } else box = 0;
    return { box, due: day + (BOXDAYS[box] ?? 0) };
  },
  isDue: (r, day) => r.due <= day,
  isSecure: (r, day) => r.box >= 2 && r.due > day,
  compare: (a, b) => a.box - b.box || a.due - b.due,
  dropsSnapshot: (r) => r.box >= 3,
  pruneOrder: (a, b) => b.review.box - a.review.box || (a.last || 0) - (b.last || 0),
  fromLeitner: ({ box, due }) => ({ box, due }),
};
