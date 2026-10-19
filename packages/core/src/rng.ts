// Seeded random number generator (mulberry32).
// Generators must use this instead of Math.random.

import type { Rng } from "./types.js";

function hashSeed(seed: string | number): number {
  if (typeof seed === "number") return seed | 0;
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(31, h) + seed.charCodeAt(i);
    h |= 0;
  }
  return h;
}

export function createRng(seed: string | number): Rng {
  let state = hashSeed(seed) >>> 0;

  function next(): number {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    int(maxExclusive: number): number {
      return Math.floor(next() * maxExclusive);
    },
    pick<T>(a: readonly T[]): T {
      if (a.length === 0) throw new Error("pick: empty array");
      const idx = Math.floor(next() * a.length);
      const val = a[idx];
      if (val === undefined) throw new Error("pick: index out of bounds");
      return val;
    },
    shuffle<T>(a: T[]): T[] {
      const arr = [...a];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const itemI = arr[i];
        const itemJ = arr[j];
        if (itemI !== undefined && itemJ !== undefined) {
          arr[i] = itemJ;
          arr[j] = itemI;
        }
      }
      return arr;
    },
  };
}
