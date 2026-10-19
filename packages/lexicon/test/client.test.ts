// Lookup client against the shards the pipeline builds from its synthetic fixtures (test/fixtures/lexicon).

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { SourceRefSchema } from "@dt/core";
import { IDBFactory } from "fake-indexeddb";
import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { indexedDbCache, memoryCache } from "../src/cache.js";
import { createLexicon, tokenize } from "../src/client.js";
import { type LexiconSource, staticSource } from "../src/source.js";

const DIR = join(import.meta.dirname, "fixtures/lexicon");
const files = {
  index: JSON.parse(readFileSync(join(DIR, "index.json"), "utf8")) as unknown,
  shards: Object.fromEntries(
    readdirSync(join(DIR, "shards")).map((f) => [
      f.replace(/\.json$/, ""),
      JSON.parse(readFileSync(join(DIR, "shards", f), "utf8")),
    ]),
  ) as Record<string, unknown>,
};

/** Counts requests and can go offline. */
function countingSource(): LexiconSource & { requests: string[]; offline: boolean } {
  const inner = staticSource(files);
  const s = {
    requests: [] as string[],
    offline: false,
    async index() {
      s.requests.push("index");
      if (s.offline) throw new Error("offline");
      return inner.index();
    },
    async shard(key: string) {
      s.requests.push(key);
      if (s.offline) throw new Error("offline");
      return inner.shard(key);
    },
  };
  return s;
}

const lemmas = (entries: { lemma: string }[]) => entries.map((e) => e.lemma);

describe("lookup", () => {
  it("resolves inflected forms to lemmas with a source reference", async () => {
    const lex = createLexicon({ source: staticSource(files) });
    const [tisch] = await lex.lookup("Tischen");
    expect(tisch).toMatchObject({ lemma: "Tisch", pos: "noun", gender: "m", plural: "Tische" });
    expect(SourceRefSchema.safeParse(tisch?.source).success).toBe(true);
    expect(tisch?.source.sourceUrl).toBe("https://en.wiktionary.org/wiki/Tisch#German");
    expect(lemmas(await lex.lookup("größten"))).toEqual(["groß"]);
    expect(lemmas(await lex.lookup("daß"))).toEqual(["dass"]);
    expect(lemmas(await lex.lookup("bzw"))).toEqual(["bzw."]);
  });

  it("normalises case, umlauts and ß", async () => {
    const lex = createLexicon({ source: staticSource(files) });
    expect(await lex.analyse("TISCHE")).toMatchObject({ via: "exact", entries: [{ lemma: "Tisch" }] });
    expect(await lex.analyse("grosser")).toMatchObject({ via: "folded", entries: [{ lemma: "groß" }] });
    expect(lemmas(await lex.lookup("Bander"))).toEqual(["Band"]); // folded: Bänder
  });

  it("returns homographs, nouns first for capitalised words", async () => {
    const lex = createLexicon({ source: staticSource(files) });
    const band = await lex.lookup("Band");
    expect(band.map((e) => e.gender)).toEqual(["m", "n"]);
    expect((await lex.lookup("Essen")).map((e) => e.pos)).toEqual(["noun", "verb"]);
    expect((await lex.lookup("essen")).map((e) => e.pos)).toEqual(["verb", "noun"]);
  });

  it("does not read a capital at the start of a sentence as a noun", async () => {
    const lex = createLexicon({ source: staticSource(files) });
    const start = tokenize("Essen wir jetzt? Essen ist fertig.");
    // Sentence-initial: frequency decides (the verb is more frequent in the sample list).
    expect((await lex.lookup("Essen", { tokens: start, index: 0 })).map((e) => e.pos)).toEqual(["verb", "noun"]);
    expect((await lex.lookup("Essen", { tokens: start, index: 4 })).map((e) => e.pos)).toEqual(["verb", "noun"]);
    const middle = tokenize("Wir kochen das Essen.");
    expect((await lex.lookup("Essen", { tokens: middle, index: 3 })).map((e) => e.pos)).toEqual(["noun", "verb"]);
  });

  it("reads separable verbs in split position from the sentence", async () => {
    const lex = createLexicon({ source: staticSource(files) });
    const tokens = tokenize("Der Film fängt um acht an, sagt er.");
    const i = tokens.indexOf("fängt");
    const inContext = await lex.analyse("fängt", { tokens, index: i });
    expect(inContext).toMatchObject({ via: "separable", particle: "an" });
    expect(lemmas(inContext.entries)).toEqual(["anfangen", "fangen"]);
    // Without the particle at the end of the clause, fängt is fangen.
    const other = tokenize("Er fängt den Ball.");
    expect(lemmas(await lex.lookup("fängt", { tokens: other, index: 1 }))).toEqual(["fangen"]);
    expect(lemmas(await lex.lookup("fängt"))).toEqual(["fangen"]);
    // A form that only exists in split position still names its verb.
    expect(await lex.analyse("fang")).toMatchObject({ via: "separable", entries: [{ lemma: "anfangen" }] });
  });

  it("resolves the particle at the end of the clause to its verb", async () => {
    const lex = createLexicon({ source: staticSource(files) });
    const tokens = tokenize("Er fängt mit dem Tisch an.");
    expect(lemmas(await lex.lookup("an", { tokens, index: tokens.indexOf("an") }))).toEqual(["anfangen"]);
    // "mit" here is the preposition, not a particle: it does not close the clause.
    expect(lemmas(await lex.lookup("mit", { tokens, index: tokens.indexOf("mit") }))).toEqual(["mit"]);
  });

  it("splits unknown compounds into known parts, head first", async () => {
    const lex = createLexicon({ source: staticSource(files) });
    const a = await lex.analyse("Wohnungssuche");
    expect(a.via).toBe("compound");
    expect(a.parts?.map((p) => [p.surface, p.lemma])).toEqual([
      ["wohnungs", "Wohnung"],
      ["suche", "Suche"],
    ]);
    expect(lemmas(a.entries)).toEqual(["Suche", "Wohnung"]);
    expect(await lex.lookup("Xylofonzwerg")).toEqual([]);
  });

  it("ignores empty input and punctuation", async () => {
    const lex = createLexicon({ source: staticSource(files) });
    expect(await lex.lookup("  ")).toEqual([]);
    expect(await lex.lookup(",")).toEqual([]);
  });

  it("rejects invalid shard data from the source", async () => {
    const broken = staticSource({ index: files.index, shards: { ...files.shards, ti: { format: "nope" } } });
    const lex = createLexicon({ source: broken });
    expect(await lex.analyse("Tisch")).toMatchObject({ entries: [], unavailable: true });
  });
});

describe("cache and offline use", () => {
  it("serves cached shards from IndexedDB when the source is offline", async () => {
    const factory = new IDBFactory();
    const source = countingSource();
    const online = createLexicon({ source, cache: indexedDbCache({ factory }) });
    expect(lemmas(await online.lookup("Tische"))).toEqual(["Tisch"]);
    expect(await online.ready()).toMatchObject({ offline: false });

    source.offline = true;
    const offline = createLexicon({ source, cache: indexedDbCache({ factory }) });
    expect(await offline.ready()).toMatchObject({ offline: true });
    expect(lemmas(await offline.lookup("Tisch"))).toEqual(["Tisch"]);
    // Not cached yet: no result, no exception.
    expect(await offline.analyse("Wohnung")).toMatchObject({ entries: [], unavailable: true });
  });

  it("returns nothing when the lexicon was never loaded and the device is offline", async () => {
    const source = countingSource();
    source.offline = true;
    const lex = createLexicon({ source, cache: indexedDbCache({ factory: new IDBFactory() }) });
    expect(await lex.lookup("Tisch")).toEqual([]);
    await expect(lex.ready()).rejects.toThrow(/not available/);
  });

  it("fetches each shard once and prefetches the most useful shards", async () => {
    const source = countingSource();
    const cache = memoryCache();
    const lex = createLexicon({ source, cache });
    await lex.lookup("Tisch");
    await lex.lookup("Tische");
    expect(source.requests.filter((r) => r === "ti")).toHaveLength(1);
    const fetched = await lex.prefetch(5);
    expect(fetched).toBeGreaterThan(0);
    const { dataVersion } = await lex.ready();
    expect((await cache.keys(dataVersion)).length).toBe(fetched + 1);
    expect(await lex.prefetch(5)).toBe(0);
  });

  it("drops shards of an older data version", async () => {
    const cache = memoryCache();
    await cache.put("old-version", "ti", "{}");
    const lex = createLexicon({ source: staticSource(files), cache });
    const { dataVersion } = await lex.ready();
    expect(await cache.keys("old-version")).toEqual([]);
    expect((await cache.getIndex())?.dataVersion).toBe(dataVersion);
  });
});

describe("tokenize", () => {
  it("keeps words and punctuation", () => {
    expect(tokenize("Er fängt an, weil es regnet.")).toEqual(["Er", "fängt", "an", ",", "weil", "es", "regnet", "."]);
    expect(tokenize("Die E-Mail kommt’s")).toEqual(["Die", "E-Mail", "kommt’s"]);
  });
});
