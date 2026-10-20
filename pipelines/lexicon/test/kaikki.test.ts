import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { emptyReadStats, readKaikki, readLines } from "../src/kaikki.ts";
import { KAIKKI_SAMPLE, sampleLines } from "./helpers.ts";

async function collect<T>(it: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const x of it) out.push(x);
  return out;
}

describe("readKaikki", () => {
  it("validates lines and counts malformed ones without stopping", async () => {
    const stats = emptyReadStats();
    const rejected: string[] = [];
    const entries = await collect(readKaikki(sampleLines(), stats, { onReject: (_, r) => rejected.push(r) }));
    expect(stats.invalidJson).toBe(1);
    expect(stats.invalidShape).toBe(1);
    expect(stats.parsed).toBe(entries.length);
    expect(entries.length).toBe(stats.lines - 3); // two malformed lines and the trailing empty line
    expect(rejected).toHaveLength(2);
    expect(entries.map((e) => e.word)).toContain("Tisch");
  });

  it("drops unknown fields and keeps the ones the lexicon uses", async () => {
    const [e] = await collect(
      readKaikki(
        [
          JSON.stringify({
            word: "Hund",
            pos: "noun",
            senses: [{ glosses: ["dog"], links: [["dog", "dog"]] }],
            wikidata: ["Q1"],
          }),
        ],
        emptyReadStats(),
      ),
    );
    expect(e).toEqual({ word: "Hund", pos: "noun", senses: [{ glosses: ["dog"] }] });
  });

  it("drops odd items instead of whole entries and accepts null for optional fields", async () => {
    const [e] = await collect(
      readKaikki(
        [
          JSON.stringify({
            word: "Freund",
            pos: "noun",
            forms: [{ form: "Freunde", tags: ["plural"], source: null }, { tags: ["plural"] }],
            senses: [
              {
                glosses: ["friend", 7],
                alt_of: [{ extra: "no word here" }],
                examples: [{ text: "Er ist mein Freund.", translation: null }],
              },
            ],
            sounds: null,
          }),
        ],
        emptyReadStats(),
      ),
    );
    expect(e).toEqual({
      word: "Freund",
      pos: "noun",
      forms: [{ form: "Freunde", tags: ["plural"] }],
      senses: [{ glosses: ["friend"], alt_of: [], examples: [{ text: "Er ist mein Freund." }] }],
    });
  });

  it("applies the cheap pre-filter before validation", async () => {
    const stats = emptyReadStats();
    const entries = await collect(readKaikki(sampleLines(), stats, { keep: (raw) => raw.pos === "verb" }));
    expect(entries.every((e) => e.pos === "verb")).toBe(true);
    expect(stats.skippedByFilter).toBeGreaterThan(0);
  });

  it("accepts etymology numbers as strings and numbers", async () => {
    const entries = await collect(readKaikki(sampleLines(), emptyReadStats()));
    const band = entries.filter((e) => e.word === "Band").map((e) => e.etymology_number);
    expect(band).toEqual(["1", 2]);
  });
});

describe("readLines", () => {
  it("streams plain and gzipped files", async () => {
    const dir = mkdtempSync(join(tmpdir(), "lexicon-"));
    const gz = join(dir, "sample.jsonl.gz");
    writeFileSync(gz, gzipSync(Buffer.from("a\nb\nc\n")));
    expect(await collect(readLines(gz))).toEqual(["a", "b", "c"]);
    const plain = await collect(readLines(KAIKKI_SAMPLE));
    expect(plain.length).toBe(sampleLines().length - 1); // readline drops the final empty line
  });
});
