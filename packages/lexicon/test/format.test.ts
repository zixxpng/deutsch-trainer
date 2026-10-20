import { SourceRefSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import {
  LexEntryDataSchema,
  LexiconShardSchema,
  findShardKey,
  foldForm,
  lemmaId,
  lowerForm,
  parseLemmaId,
  refId,
  refParticle,
  shardKey,
  toLexEntry,
} from "../src/format.js";

describe("normalisation", () => {
  it("lowercases and keeps umlauts and ß", () => {
    expect(lowerForm("  Straße ")).toBe("straße");
    expect(lowerForm("ÄRGER")).toBe("ärger");
  });

  it("folds umlauts, ß and other diacritics", () => {
    expect(foldForm("Größe")).toBe("grosse");
    expect(foldForm("Mädchen")).toBe("madchen");
    expect(foldForm("Café")).toBe("cafe");
    // NFD input folds the same as NFC input.
    expect(foldForm("Mädchen")).toBe("madchen");
  });

  it("builds padded shard keys from the folded form", () => {
    expect(shardKey("Tisch", 2)).toBe("ti");
    expect(shardKey("Übung", 2)).toBe("ub");
    expect(shardKey("ab", 3)).toBe("ab_");
    expect(shardKey("a", 2)).toBe("a_");
    expect(shardKey("E-Mail", 3)).toBe("e_m");
  });

  it("finds the one shard that covers a form in a prefix-free key set", () => {
    const keys = new Set(["ti", "gea", "geb", "ge_", "a_"]);
    expect(findShardKey("Tische", keys, 3)).toBe("ti");
    expect(findShardKey("gebaut", keys, 3)).toBe("geb");
    expect(findShardKey("ge", keys, 3)).toBe("ge_");
    expect(findShardKey("a", keys, 3)).toBe("a_");
    expect(findShardKey("zwei", keys, 3)).toBeUndefined();
  });
});

describe("lemma ids and refs", () => {
  it("round-trips ids with and without homograph numbers", () => {
    expect(lemmaId("Tisch", "noun", 0)).toBe("Tisch:noun");
    expect(lemmaId("Band", "noun", 2)).toBe("Band:noun:2");
    expect(parseLemmaId("Band:noun:2")).toEqual({ lemma: "Band", pos: "noun", homograph: 2 });
    expect(parseLemmaId("Tisch:noun")).toEqual({ lemma: "Tisch", pos: "noun", homograph: 0 });
  });

  it("rejects malformed ids", () => {
    expect(parseLemmaId("Tisch")).toBeNull();
    expect(parseLemmaId("Tisch:thing")).toBeNull();
    expect(parseLemmaId("Tisch:noun:x")).toBeNull();
    expect(parseLemmaId("a:noun:1:2")).toBeNull();
  });

  it("reads plain and split-position refs", () => {
    expect(refId("fangen:verb")).toBe("fangen:verb");
    expect(refParticle("fangen:verb")).toBeUndefined();
    expect(refId(["anfangen:verb", "an"])).toBe("anfangen:verb");
    expect(refParticle(["anfangen:verb", "an"])).toBe("an");
  });
});

describe("schemas", () => {
  const tisch = {
    lemma: "Tisch",
    pos: "noun",
    gender: "m",
    plural: "Tische",
    glosses: { en: ["table"] },
    frequencyRank: 900,
    level: "A1",
  };

  it("accepts entry data in the contract shape and rejects unknown fields", () => {
    expect(LexEntryDataSchema.parse(tisch)).toEqual(tisch);
    expect(LexEntryDataSchema.safeParse({ ...tisch, colour: "blue" }).success).toBe(false);
    expect(LexEntryDataSchema.safeParse({ ...tisch, glosses: { xx: ["?"] } }).success).toBe(false);
    expect(LexEntryDataSchema.safeParse({ ...tisch, plural: null }).success).toBe(true);
  });

  it("validates shards, including split-position refs", () => {
    const shard = {
      format: "dt-lexicon-shard",
      version: 1,
      key: "fa",
      entries: {},
      forms: { fängt: ["fangen:verb", ["anfangen:verb", "an"]] },
    };
    expect(LexiconShardSchema.parse(shard)).toEqual(shard);
    expect(LexiconShardSchema.safeParse({ ...shard, forms: { fängt: [] } }).success).toBe(false);
  });

  it("restores the source reference from the index", () => {
    const index = {
      attribution: "Wiktionary contributors, CC BY-SA 4.0",
      entryUrlTemplate: "https://en.wiktionary.org/wiki/{lemma}#German",
    };
    const entry = toLexEntry(LexEntryDataSchema.parse(tisch), index);
    expect(entry.source).toEqual({
      kind: "external",
      license: "CC-BY-SA",
      attribution: "Wiktionary contributors, CC BY-SA 4.0",
      sourceUrl: "https://en.wiktionary.org/wiki/Tisch#German",
    });
    expect(toLexEntry({ lemma: "Größe", pos: "noun", glosses: {} }, index).source.sourceUrl).toBe(
      "https://en.wiktionary.org/wiki/Gr%C3%B6%C3%9Fe#German",
    );
    // The contract's source rules (external items need attribution and sourceUrl) hold.
    expect(SourceRefSchema.safeParse(entry.source).success).toBe(true);
  });
});
