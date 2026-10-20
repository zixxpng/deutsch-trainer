// Helpers shared by the ported generators. Each one consumes random numbers exactly like its legacy counterpart
// (legacy/src/js/00-core.js, legacy/src/data/verben.js, legacy/src/data/decks-pronomen.js), so a port driven by the
// same number stream as the legacy code produces the same items (see src/parity/report.ts).

import type { Rng } from "@dt/core";

/** What every generator receives: the random source and the persisted decks. */
export interface GenContext {
  rng: Rng;
  decks: DeckStore;
}

export const cap1 = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const uniq = <T>(a: readonly T[]): T[] => [...new Set(a)];

/** Legacy `opts(correct, dis, n)`: the answer first, then up to n-1 shuffled distinct distractors. */
export function opts(rng: Rng, correct: string, dis: readonly (string | null | undefined | false)[], n = 4): string[] {
  const d = uniq(dis.filter((x): x is string => !!x && x !== correct));
  return [correct, ...rng.shuffle(d).slice(0, n - 1)];
}

/** Legacy `pick(a)` / `rnd(a)`: one random element. */
export const pick = <T>(rng: Rng, a: readonly T[]): T => rng.pick(a);

/** One persisted deck: the remaining indices (drawn from the end) and the last index drawn. */
export interface DeckState {
  n: number;
  q: number[];
  last?: number;
}

/** Serialisable deck state, keyed by deck id (legacy localStorage key `kt4-decks`). */
export type DeckStates = Record<string, DeckState>;

/**
 * Decks: every index of a pool comes once before any repeats (legacy `deckNext`). A new round is shuffled with the
 * rng; if it would start with the index drawn last, that index moves to the end of the round. The state is plain JSON
 * so the app can persist it (and the legacy import can seed it from `kt4-decks`).
 */
export class DeckStore {
  private readonly states: DeckStates;

  constructor(initial: DeckStates = {}) {
    this.states = structuredClone(initial);
  }

  next(id: string, n: number, rng: Rng): number {
    const previous = this.states[id];
    let d = previous;
    if (!d || !d.q || d.n !== n || !d.q.length) {
      d = { n, q: rng.shuffle([...Array(n).keys()]) };
      const last = previous?.last;
      if (last != null && d.q.length > 1 && d.q[d.q.length - 1] === last) {
        const moved = d.q.pop();
        if (moved !== undefined) d.q.unshift(moved);
      }
    }
    const i = d.q.pop();
    if (i === undefined) throw new Error(`deck ${id} is empty (n = ${n})`);
    d.last = i;
    this.states[id] = d;
    return i;
  }

  toJSON(): DeckStates {
    return structuredClone(this.states);
  }
}
