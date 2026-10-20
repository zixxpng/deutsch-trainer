// The real gold list: valid format and internally consistent facts (catches typos in the hand-written data).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GoldListSchema } from "../src/gold.ts";

const gold = GoldListSchema.parse(JSON.parse(readFileSync(join(import.meta.dirname, "gold/gold-list.json"), "utf8")));
const nouns = gold.entries.filter((e) => e.pos === "noun");
const verbs = gold.entries.filter((e) => e.pos === "verb");

describe("gold list", () => {
  it("has 200 unique items: nouns, verbs and a few other words", () => {
    expect(gold.entries).toHaveLength(200);
    expect(nouns.length).toBeGreaterThanOrEqual(100);
    expect(verbs.length).toBeGreaterThanOrEqual(70);
    expect(gold.entries.length - nouns.length - verbs.length).toBeGreaterThan(0);
  });

  it("writes nouns capitalised and everything else lowercase", () => {
    for (const e of gold.entries) {
      const first = e.lemma[0] ?? "";
      expect(first === first.toUpperCase(), e.lemma).toBe(e.pos === "noun");
    }
  });

  it("gives every noun a gender unless it is plural-only, and plurals that start like the noun", () => {
    for (const n of nouns) {
      if (n.pos !== "noun") continue;
      if (n.gender === null) expect(n.plural, n.lemma).toEqual([n.lemma]);
      for (const p of n.plural ?? []) {
        // Plurals keep the stem; umlaut may change one vowel (Stadt → Städte).
        const fold = (s: string) => s.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/Ä/g, "A");
        expect(fold(p).startsWith(fold(n.lemma).slice(0, 2)), `${n.lemma} → ${p}`).toBe(true);
      }
    }
  });

  it("keeps separable verbs consistent: particle split in present and past, joined in the participle", () => {
    for (const v of verbs) {
      if (v.pos !== "verb") continue;
      const present = v.present3[0] ?? "";
      const parts = present.split(" ");
      if (parts.length === 2) {
        const particle = parts[1] ?? "";
        expect(v.lemma.startsWith(particle), v.lemma).toBe(true);
        expect(v.preterite[0]?.endsWith(` ${particle}`), v.lemma).toBe(true);
        expect(v.participle[0]?.startsWith(particle), v.lemma).toBe(true);
      } else {
        expect(parts, v.lemma).toHaveLength(1);
        expect(v.preterite[0]?.includes(" "), v.lemma).toBe(false);
      }
      for (const p of v.participle)
        expect(p.endsWith("t") || p.endsWith("en") || p.endsWith("n"), `${v.lemma}: ${p}`).toBe(true);
    }
  });

  it("rejects duplicates and wrong sizes", () => {
    const entries = gold.entries.slice();
    const first = entries[0];
    if (first) entries[1] = first;
    expect(GoldListSchema.safeParse({ ...gold, entries }).success).toBe(false);
    expect(GoldListSchema.safeParse({ ...gold, entries: gold.entries.slice(1) }).success).toBe(false);
  });
});
