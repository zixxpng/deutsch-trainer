import { type FormRef, type LexEntryData, LexiconShardSchema, findShardKey, parseLemmaId } from "@dt/lexicon/format";
import { describe, expect, it } from "vitest";
import { buildShards, dataHash, gzipSize, prefetchOrder } from "../src/shard.ts";

/** Synthetic lexicon with many "ge…" spellings so that one prefix is much larger than the others. */
function syntheticLexicon(n: number) {
  const entries = new Map<string, LexEntryData>();
  const forms = new Map<string, FormRef[]>();
  const letters = "abcdefghijklmnopqrstuvwxyz";
  for (let i = 0; i < n; i++) {
    const lemma = `ge${letters[i % 26]}${letters[Math.floor(i / 26) % 26]}wort${i}`;
    const id = `${lemma}:noun`;
    entries.set(id, {
      lemma,
      pos: "noun",
      gender: "n",
      plural: `${lemma}e`,
      glosses: { en: [`made-up word number ${i}`] },
    });
    forms.set(lemma, [id]);
    forms.set(`${lemma}e`, [id]);
  }
  entries.set("Tisch:noun", { lemma: "Tisch", pos: "noun", glosses: {} });
  forms.set("tisch", ["Tisch:noun"]);
  entries.set("ge:other", { lemma: "ge", pos: "other", glosses: {} });
  forms.set("ge", ["ge:other"]);
  return { entries, forms };
}

describe("buildShards", () => {
  it("uses two-letter keys while shards fit the budget", () => {
    const { entries, forms } = syntheticLexicon(50);
    const { shards, maxDepth, oversized } = buildShards(entries, forms);
    expect(shards.map((s) => s.key)).toEqual(["ge", "ti"]);
    expect(maxDepth).toBe(2);
    expect(oversized).toEqual([]);
  });

  it("splits a crowded prefix one letter deeper until every shard fits", () => {
    const { entries, forms } = syntheticLexicon(2000);
    const budget = 4000;
    const { shards, maxDepth, oversized } = buildShards(entries, forms, { maxGzipBytes: budget });
    expect(oversized).toEqual([]);
    expect(maxDepth).toBeGreaterThan(2);
    for (const s of shards) expect(gzipSize(s.json)).toBeLessThanOrEqual(budget);
    expect(shards.some((s) => s.key === "ge_")).toBe(true); // the two-letter spelling "ge" ends at depth 3

    // Every entry and form lives in exactly the shard the client will look in.
    const keys = new Set(shards.map((s) => s.key));
    const byKey = new Map(shards.map((s) => [s.key, LexiconShardSchema.parse(JSON.parse(s.json))]));
    for (const [id] of entries) {
      const lemma = parseLemmaId(id)?.lemma ?? "";
      const key = findShardKey(lemma, keys, maxDepth);
      expect(key && byKey.get(key)?.entries[id]).toBeTruthy();
    }
    for (const [form, refs] of forms) {
      const key = findShardKey(form, keys, maxDepth);
      expect(key && byKey.get(key)?.forms[form]).toEqual(refs);
    }
    const total = shards.reduce((n, s) => n + s.info.entries, 0);
    expect(total).toBe(entries.size);
  });

  it("reports shards that cannot be split below the budget", () => {
    const { entries, forms } = syntheticLexicon(300);
    const { oversized } = buildShards(entries, forms, { maxGzipBytes: 200, maxDepth: 3 });
    expect(oversized.length).toBeGreaterThan(0);
  });

  it("hashes content deterministically", () => {
    const hashOf = (n: number) => {
      const { entries, forms } = syntheticLexicon(n);
      return dataHash(buildShards(entries, forms).shards);
    };
    expect(hashOf(30)).toBe(hashOf(30));
    expect(hashOf(30)).not.toBe(hashOf(31));
  });
});

describe("prefetchOrder", () => {
  it("orders shards by the running text they cover", () => {
    const { entries, forms } = syntheticLexicon(30);
    const { shards, maxDepth } = buildShards(entries, forms);
    const freq = new Map([
      ["tisch", 50],
      ["gezawort25", 5],
      ["unknown", 1000],
    ]);
    expect(prefetchOrder(shards, freq, maxDepth, 5)).toEqual(["ti", "ge"]);
    expect(prefetchOrder(shards, undefined, maxDepth, 5)).toEqual([]);
  });
});
