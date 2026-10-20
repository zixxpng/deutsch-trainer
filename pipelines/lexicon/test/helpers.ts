import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type KaikkiEntry, emptyReadStats, readKaikki } from "../src/kaikki.ts";

export const FIXTURES = join(import.meta.dirname, "fixtures");
export const KAIKKI_SAMPLE = join(FIXTURES, "kaikki-sample.jsonl");
export const FREQ_SAMPLE = join(FIXTURES, "freq-sample.txt");

export function sampleLines(): string[] {
  return readFileSync(KAIKKI_SAMPLE, "utf8").split("\n");
}

export function freqLines(): string[] {
  return readFileSync(FREQ_SAMPLE, "utf8").split("\n");
}

/** All valid fixture entries, validated through the real reader. */
export async function sampleEntries(): Promise<KaikkiEntry[]> {
  const out: KaikkiEntry[] = [];
  for await (const e of readKaikki(sampleLines(), emptyReadStats())) out.push(e);
  return out;
}

export async function sampleEntry(word: string, pos?: string, nth = 0): Promise<KaikkiEntry> {
  const hits = (await sampleEntries()).filter((e) => e.word === word && (pos === undefined || e.pos === pos));
  const e = hits[nth];
  if (!e) throw new Error(`fixture ${word} (${pos ?? "any"}) #${nth} not found`);
  return e;
}
