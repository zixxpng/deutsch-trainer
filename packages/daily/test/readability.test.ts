import type { ReadabilityMetrics } from "@dt/core";
import { describe, expect, it } from "vitest";
import { countSyllables, estimateLevel, readabilityMetrics, readingMinutes } from "../src/articles/readability.js";
import { EASY, HARD } from "./fixtures.js";

const m = (wst: number, avgSentenceLen = 8, rareWordShare = 0.05): ReadabilityMetrics => ({
  wst,
  avgSentenceLen,
  rareWordShare,
  subordinateRate: 0,
});

describe("readability", () => {
  it("counts syllables by vowel groups", () => {
    expect(countSyllables("Haus")).toBe(1);
    expect(countSyllables("Fahrrad")).toBe(2);
    expect(countSyllables("Bäckerei")).toBe(3);
    expect(countSyllables("Universität")).toBe(5);
    expect(countSyllables("x")).toBe(1);
  });

  it("rates the easy text far below the hard one", () => {
    const easy = readabilityMetrics(EASY);
    const hard = readabilityMetrics(HARD);
    expect(easy.wst).toBeLessThan(5);
    expect(hard.wst).toBeGreaterThan(11);
    expect(hard.avgSentenceLen).toBeGreaterThan(easy.avgSentenceLen * 3);
    expect(hard.subordinateRate).toBeGreaterThan(0);
    expect(readabilityMetrics("")).toEqual({ wst: 1, avgSentenceLen: 0, rareWordShare: 0, subordinateRate: 0 });
  });

  it("maps metrics to levels", () => {
    expect(estimateLevel(m(3)).level).toBe("A1");
    expect(estimateLevel(m(5.5)).level).toBe("A2");
    expect(estimateLevel(m(7)).level).toBe("B1");
    expect(estimateLevel(m(9)).level).toBe("B2");
    expect(estimateLevel(m(12)).level).toBe("C1");
    expect(estimateLevel(m(5.5, 20)).level).toBe("B1");
    expect(estimateLevel(readabilityMetrics(HARD)).level).toBe("C1");
  });

  it("keeps the estimate inside the source's band, with less confidence", () => {
    const free = estimateLevel(m(12));
    const banded = estimateLevel(m(12), ["A1", "A2"]);
    expect(banded.level).toBe("A2");
    expect(banded.confidence).toBeLessThan(free.confidence);
    expect(estimateLevel(m(3), ["B2", "C1"]).level).toBe("B2");
    expect(estimateLevel(m(5.5), ["A1", "A2"]).level).toBe("A2");
  });

  it("estimates reading time per level", () => {
    expect(readingMinutes(120, "A1")).toBe(2);
    expect(readingMinutes(10, "C1")).toBe(1);
    expect(readingMinutes(800, "C1")).toBe(5);
  });
});
