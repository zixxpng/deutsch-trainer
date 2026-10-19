import { describe, expect, it } from "vitest";
import { createRng } from "../src/rng.js";

describe("RNG determinism and behaviour", () => {
  it("produces identical sequences for the same seed", () => {
    const rng1 = createRng("test-seed-42");
    const rng2 = createRng("test-seed-42");

    const seq1 = Array.from({ length: 10 }, () => rng1.next());
    const seq2 = Array.from({ length: 10 }, () => rng2.next());

    expect(seq1).toEqual(seq2);
    expect(seq1.every((n) => n >= 0 && n < 1)).toBe(true);
  });

  it("produces different sequences for different seeds", () => {
    const rng1 = createRng("seed-a");
    const rng2 = createRng("seed-b");

    const val1 = rng1.next();
    const val2 = rng2.next();

    expect(val1).not.toBe(val2);
  });

  it("int() produces integers in [0, maxExclusive)", () => {
    const rng = createRng(12345);
    for (let i = 0; i < 50; i++) {
      const val = rng.int(10);
      expect(Number.isInteger(val)).toBe(true);
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(10);
    }
  });

  it("pick() picks elements from array deterministically", () => {
    const rng1 = createRng("pick-seed");
    const rng2 = createRng("pick-seed");
    const arr = ["der", "die", "das"];

    expect(rng1.pick(arr)).toBe(rng2.pick(arr));
  });

  it("shuffle() shuffles deterministically and preserves elements", () => {
    const rng1 = createRng("shuffle-seed");
    const rng2 = createRng("shuffle-seed");
    const arr1 = [1, 2, 3, 4, 5, 6, 7];
    const arr2 = [1, 2, 3, 4, 5, 6, 7];

    const shuffled1 = rng1.shuffle(arr1);
    const shuffled2 = rng2.shuffle(arr2);

    expect(shuffled1).toEqual(shuffled2);
    expect([...shuffled1].sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});
