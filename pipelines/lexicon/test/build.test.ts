// End-to-end on the synthetic fixtures: build → files on disk → read back → shard check, gold evaluation, coverage.

import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LexiconIndexSchema, createLexicon, refId, shardPath, tokenize } from "@dt/lexicon";
import { beforeAll, describe, expect, it } from "vitest";
import { buildLexicon } from "../src/build.ts";
import { checkShards } from "../src/check.ts";
import { type TextResolver, coverage } from "../src/coverage.ts";
import { type GoldList, evaluateGold } from "../src/gold.ts";
import { LexiconStore } from "../src/store.ts";
import { KAIKKI_SAMPLE, freqLines } from "./helpers.ts";

let dir: string;
let report: Awaited<ReturnType<typeof buildLexicon>>["report"];

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "lexicon-build-"));
  const lines = freqLines();
  ({ report } = await buildLexicon({
    kaikki: KAIKKI_SAMPLE,
    frequency: { lines, format: "counts", total: lines.length },
    outDir: dir,
    sources: [
      {
        id: "fixture",
        name: "synthetic fixture",
        url: "file:test/fixtures/kaikki-sample.jsonl",
        license: "CC-BY-SA-4.0",
        attribution: "test",
      },
    ],
    now: new Date("2026-10-19T12:00:00Z"),
  }));
});

describe("buildLexicon", () => {
  it("writes a valid index, shards and the data licence", () => {
    const index = LexiconIndexSchema.parse(JSON.parse(readFileSync(join(dir, "index.json"), "utf8")));
    expect(index.counts.entries).toBe(report.assemble.lemmas);
    expect(index.dataVersion).toMatch(/^2026-10-19-[0-9a-f]{16}$/);
    expect(index.prefetch[0]).toBe("er");
    expect(readFileSync(join(dir, "LICENSE-DATA.md"), "utf8")).toContain("CC BY-SA 4.0");
    expect(report.read).toMatchObject({ invalidJson: 1, invalidShape: 1 });
    expect(report.skipped).toEqual({ obsolete: 1 });
    expect(report.overrides.unmatched.length).toBeGreaterThan(0);
  });

  it("passes the shard check", () => {
    const check = checkShards(new LexiconStore(dir));
    expect(check.ok).toBe(true);
    expect(check.maxGzipBytes).toBeGreaterThan(0);
  });

  it("detects oversized shards, unlisted files and dangling references", () => {
    expect(checkShards(new LexiconStore(dir), 100).oversized.length).toBeGreaterThan(0);
    writeFileSync(join(dir, "shards", "zz.json"), "{}");
    const shardFile = join(dir, "shards", "ti.json");
    const original = readFileSync(shardFile, "utf8");
    writeFileSync(shardFile, original.replace('"tische":["Tisch:noun"]', '"tische":["Tisch:noun:7"]'));
    const check = checkShards(new LexiconStore(dir));
    expect(check.ok).toBe(false);
    expect(check.unlistedFiles).toEqual(["zz.json"]);
    expect(check.danglingRefs).toBe(1);
    expect(check.sizeMismatch).toEqual(["ti"]);
    writeFileSync(shardFile, original);
  });

  it("resolves inflected and umlaut-folded spellings through the store", () => {
    const store = new LexiconStore(dir);
    expect(store.refs("Tische").map(refId)).toEqual(["Tisch:noun"]);
    expect(store.refs("Grosser").map(refId)).toEqual(["groß:adj"]); // folded: großer
    expect(store.refs("fängt")).toEqual(["fangen:verb", ["anfangen:verb", "an"]]);
    expect(store.entry("anfangen:verb")?.verb?.separable).toBe("an");
    expect(store.entriesFor("Band", "noun").map((e) => e.gender)).toEqual(["m", "n"]);
  });

  it("evaluates a gold list against the built data", () => {
    const gold: GoldList = {
      description: "fixture gold list",
      entries: [
        { lemma: "Tisch", pos: "noun", gender: "m", plural: ["Tische"] },
        { lemma: "Obst", pos: "noun", gender: "n", plural: null },
        { lemma: "Leute", pos: "noun", gender: null, plural: ["Leute"] },
        { lemma: "Herz", pos: "noun", gender: "n", plural: ["Herzen"] },
        { lemma: "Band", pos: "noun", gender: "n", plural: ["Bänder"] }, // first entry is der Band: a miss
        {
          lemma: "anfangen",
          pos: "verb",
          present3: ["fängt an"],
          preterite: ["fing an"],
          participle: ["angefangen"],
          aux: ["haben"],
        },
        {
          lemma: "fahren",
          pos: "verb",
          present3: ["fährt"],
          preterite: ["fuhr"],
          participle: ["gefahren"],
          aux: ["sein"],
        },
        { lemma: "mit", pos: "prep", governs: ["+ D"] },
        { lemma: "groß", pos: "adj", forms: ["größer", "größten"] },
        { lemma: "Zebra", pos: "noun", gender: "n", plural: ["Zebras"] },
      ],
    };
    const r = evaluateGold(gold, new LexiconStore(dir));
    expect(r.nouns).toEqual({ total: 6, gender: 4, plural: 4, both: 4, missing: 1 });
    expect(r.verbs).toMatchObject({ total: 2, allForms: 1, aux: 1, present3: 2 });
    expect(r.others).toEqual({ total: 2, correct: 2, missing: 0 });
    expect(r.rates.gender).toBeCloseTo(4 / 6);
    expect(r.misses.map((m) => `${m.lemma}:${m.field}`)).toEqual([
      "Band:gender",
      "Band:plural",
      "fahren:aux",
      "Zebra:entry",
    ]);
  });

  it("measures token coverage with the lookup client", async () => {
    const readJson = (path: string): unknown => JSON.parse(readFileSync(join(dir, path), "utf8"));
    const lexicon = createLexicon({
      source: { index: async () => readJson("index.json"), shard: async (k) => readJson(shardPath(k)) },
    });
    const resolveText: TextResolver = async (text) => {
      const tokens = tokenize(text);
      const out: { token: string; via: string; detail?: string }[] = [];
      for (const [i, token] of tokens.entries()) {
        if (!/^\p{L}/u.test(token)) continue;
        const a = await lexicon.analyse(token, { tokens, index: i });
        out.push({ token, via: a.via, ...(a.parts ? { detail: a.parts.map((p) => p.lemma).join(" + ") } : {}) });
      }
      return out;
    };
    const result = await coverage(
      [{ id: "t1", text: "Er fängt mit dem Tisch an. Die Leute sagen: Wohnungssuche!" }],
      resolveText,
    );
    // dem and Die are not in the fixture; "an" closes the clause and resolves to anfangen.
    expect(result.tokens).toBe(10);
    expect(result.byResolution).toEqual({ exact: 5, separable: 2, compound: 1, none: 2 });
    expect(result.topCompounds).toEqual([["Wohnungssuche = Wohnung + Suche", 1]]);
    expect(result.topUnresolved.map(([w]) => w).sort()).toEqual(["Die", "dem"]);
  });
});
