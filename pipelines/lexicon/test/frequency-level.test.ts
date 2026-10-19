import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { frequencyTable, parseFrequencyLine, rankGroups } from "../src/frequency.ts";
import { LevelOverridesSchema, estimateLevel, levelFromRank, overrideMap } from "../src/level.ts";

describe("frequency formats", () => {
  it("parses counts, Leipzig and ranked lists", () => {
    expect(parseFrequencyLine("Tisch 1500", "counts", 0, 0)).toEqual({ form: "tisch", count: 1500 });
    expect(parseFrequencyLine("12\tTisch\t880", "leipzig", 0, 0)).toEqual({ form: "tisch", count: 880 });
    expect(parseFrequencyLine("tisch", "ranked", 2, 10)).toEqual({ form: "tisch", count: 8 });
    expect(parseFrequencyLine("# comment", "counts", 0, 0)).toBeNull();
    expect(parseFrequencyLine("tisch many", "counts", 0, 0)).toBeNull();
  });

  it("sums case variants and counts rejected lines", () => {
    const { counts, rejected } = frequencyTable(["Tisch 10", "tisch 5", "broken", ""], "counts");
    expect(counts.get("tisch")).toBe(15);
    expect(rejected).toBe(1);
  });
});

describe("rankGroups", () => {
  it("spreads a shared form's count evenly and ranks by total", () => {
    const counts = new Map([
      ["sein", 100], // verb "sein" and pronoun "sein"
      ["ist", 300], // verb only
      ["seine", 60], // pronoun only
    ]);
    const groups: Record<string, string[]> = {
      sein: ["sein|verb", "sein|pron"],
      ist: ["sein|verb"],
      seine: ["sein|pron"],
    };
    const ranks = rankGroups(
      counts,
      (f) => groups[f] ?? [],
      () => true,
    );
    expect([...ranks.entries()]).toEqual([
      ["sein|verb", 1], // 300 + 50
      ["sein|pron", 2], // 60 + 50
    ]);
  });

  it("leaves out groups that may not be ranked", () => {
    const ranks = rankGroups(
      new Map([["berlin", 10]]),
      () => ["Berlin|noun"],
      () => false,
    );
    expect(ranks.size).toBe(0);
  });
});

describe("levels", () => {
  it("maps rank bands and moves closed word classes one band easier", () => {
    expect(levelFromRank(1, "noun")).toBe("A1");
    expect(levelFromRank(1000, "noun")).toBe("A1");
    expect(levelFromRank(1001, "noun")).toBe("A2");
    expect(levelFromRank(4000, "verb")).toBe("B1");
    expect(levelFromRank(9000, "adj")).toBe("B2");
    expect(levelFromRank(25000, "noun")).toBe("C1");
    expect(levelFromRank(4000, "prep")).toBe("A2");
    expect(levelFromRank(500, "pron")).toBe("A1");
    expect(levelFromRank(undefined, "noun")).toBeUndefined();
  });

  it("lets a curated override win over the rank", () => {
    const overrides = new Map([["Radiergummi|noun", "A1" as const]]);
    expect(estimateLevel("Radiergummi", "noun", 30000, overrides)).toBe("A1");
    expect(estimateLevel("Radiergummi", "verb", 30000, overrides)).toBe("C1");
  });

  it("ships a valid override file without duplicates", () => {
    const file = LevelOverridesSchema.parse(
      JSON.parse(readFileSync(join(import.meta.dirname, "../data/level-overrides.json"), "utf8")),
    );
    const map = overrideMap(file);
    expect(map.size).toBe(file.overrides.length);
    expect(map.get("Montag|noun")).toBe("A1");
    expect(() =>
      overrideMap({
        description: "",
        overrides: [
          { lemma: "a", pos: "noun", level: "A1" },
          { lemma: "a", pos: "noun", level: "A2" },
        ],
      }),
    ).toThrow(/duplicate/);
  });
});
