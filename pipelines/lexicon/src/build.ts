// Build pipeline (12.1–12.3): kaikki JSONL → normalised entries → inflection index → ranks and levels → shards.

import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  type DataSource,
  INDEX_FORMAT,
  LEXICON_FORMAT_VERSION,
  type LexiconIndex,
  MAX_SHARD_GZIP_BYTES,
  shardPath,
} from "@dt/lexicon/format";
import { type AssembleStats, assemble } from "./assemble.ts";
import { type FrequencyFormat, frequencyTable } from "./frequency.ts";
import { type ReadStats, emptyReadStats, readKaikki, readLines } from "./kaikki.ts";
import { LevelOverridesSchema, overrideMap } from "./level.ts";
import { type FormOfCandidate, KEPT_RAW_POS, type LemmaCandidate, normaliseEntry } from "./normalise.ts";
import { buildShards, dataHash, prefetchOrder } from "./shard.ts";

export const PIPELINE_DIR = join(import.meta.dirname, "..");
export const DEFAULT_OVERRIDES = join(PIPELINE_DIR, "data/level-overrides.json");
export const LICENSE_DATA = join(PIPELINE_DIR, "LICENSE-DATA.md");

export const ATTRIBUTION =
  "Wiktionary contributors (en.wiktionary.org), extracted by wiktextract/kaikki.org; CC BY-SA 4.0. " +
  "Frequency ranks: see LICENSE-DATA.md.";
export const ENTRY_URL_TEMPLATE = "https://en.wiktionary.org/wiki/{lemma}#German";

export interface BuildOptions {
  kaikki: string | AsyncIterable<string> | Iterable<string>;
  frequency?: { lines: Iterable<string>; format: FrequencyFormat; total?: number };
  /** Level override file; default `data/level-overrides.json`, null for none. */
  overridesPath?: string | null | undefined;
  outDir: string;
  sources: DataSource[];
  maxShardGzipBytes?: number;
  prefetch?: number;
  now?: Date;
  log?: (msg: string) => void;
  /** Words whose raw and normalised data are logged, to diagnose the real data from CI logs. */
  trace?: ReadonlySet<string>;
}

export interface BuildReport {
  builtAt: string;
  dataVersion: string;
  read: ReadStats;
  skipped: Record<string, number>;
  rejectedSamples: { line: number; reason: string }[];
  auxDefaulted: number;
  frequency: { forms: number; rejectedLines: number } | null;
  overrides: { total: number; matched: number; unmatched: string[] };
  assemble: AssembleStats;
  shards: { count: number; maxDepth: number; maxGzipBytes: number; totalGzipBytes: number; oversized: string[] };
  timingsMs: Record<string, number>;
}

/** Compact view of a raw wiktextract line for the build log (head lines, forms with tags, sense tags). */
function traceRaw(raw: unknown): string {
  const r = raw as {
    word?: unknown;
    pos?: unknown;
    head_templates?: { name?: unknown; expansion?: unknown }[];
    forms?: { form?: unknown; tags?: unknown; source?: unknown }[];
    senses?: { tags?: unknown; glosses?: unknown; form_of?: unknown; alt_of?: unknown }[];
  };
  const forms = Array.isArray(r.forms)
    ? r.forms
        .slice(0, 40)
        .map((f) => `${String(f.form)}[${Array.isArray(f.tags) ? f.tags.join(",") : ""}]${f.source ? "*" : ""}`)
        .join(" ")
    : "-";
  const heads = Array.isArray(r.head_templates)
    ? r.head_templates.map((h) => `${h.name}: ${h.expansion}`).join(" | ")
    : "-";
  const senses = Array.isArray(r.senses)
    ? r.senses
        .slice(0, 6)
        .map((s) => JSON.stringify({ g: s.glosses, t: s.tags, fo: s.form_of, ao: s.alt_of }))
        .join(" ")
    : "-";
  return `${String(r.word)} (${String(r.pos)}) heads: ${heads} || forms: ${forms} || senses: ${senses}`;
}

export async function buildLexicon(options: BuildOptions): Promise<{ index: LexiconIndex; report: BuildReport }> {
  const log = options.log ?? (() => {});
  const t0 = Date.now();
  const read = emptyReadStats();
  const rejectedSamples: { line: number; reason: string }[] = [];
  const skipped: Record<string, number> = {};
  const lemmas: LemmaCandidate[] = [];
  const formOf: FormOfCandidate[] = [];
  let auxDefaulted = 0;

  const lines = typeof options.kaikki === "string" ? readLines(options.kaikki) : options.kaikki;
  const entries = readKaikki(lines, read, {
    // German entries of the kept parts of speech; also works on the all-languages raw dump.
    keep: (raw) => {
      const word = (raw as { word?: unknown }).word;
      if (options.trace && typeof word === "string" && options.trace.has(word)) log(`trace raw ${traceRaw(raw)}`);
      return (
        typeof raw.pos === "string" &&
        KEPT_RAW_POS.has(raw.pos) &&
        (raw.lang_code === undefined || raw.lang_code === "de")
      );
    },
    onReject: (line, reason) => {
      if (rejectedSamples.length < 50) rejectedSamples.push({ line, reason });
    },
  });
  for await (const e of entries) {
    const n = normaliseEntry(e);
    if (options.trace?.has(e.word)) log(`trace normalised ${e.word} (${e.pos}): ${JSON.stringify(n)}`);
    if (n.kind === "lemma") {
      lemmas.push(n);
      if (n.auxDefaulted) auxDefaulted++;
    } else if (n.kind === "form-of") formOf.push(n);
    else skipped[n.reason] = (skipped[n.reason] ?? 0) + 1;
    if (read.lines % 200000 === 0) log(`read ${read.lines} lines, ${lemmas.length} lemma candidates`);
  }
  const tRead = Date.now();
  log(`read done: ${read.lines} lines, ${lemmas.length} lemma candidates, ${formOf.length} form-of pages`);

  const freq = options.frequency
    ? frequencyTable(options.frequency.lines, options.frequency.format, options.frequency.total)
    : null;

  const overridesFile =
    options.overridesPath === null
      ? null
      : LevelOverridesSchema.parse(JSON.parse(readFileSync(options.overridesPath ?? DEFAULT_OVERRIDES, "utf8")));
  const overrides = overridesFile ? overrideMap(overridesFile) : new Map();

  const lexicon = assemble(lemmas, formOf, { ...(freq ? { frequency: freq.counts } : {}), overrides });
  const known = new Set([...lexicon.entries.values()].map((e) => `${e.lemma}|${e.pos}`));
  const unmatched = [...overrides.keys()].filter((k) => !known.has(k));
  const tAssemble = Date.now();
  log(`assembled: ${lexicon.stats.lemmas} lemmas, ${lexicon.stats.forms} forms`);

  const { shards, maxDepth, oversized } = buildShards(lexicon.entries, lexicon.forms, {
    maxGzipBytes: options.maxShardGzipBytes ?? MAX_SHARD_GZIP_BYTES,
  });
  const tShard = Date.now();
  const now = options.now ?? new Date();
  const dataVersion = `${now.toISOString().slice(0, 10)}-${dataHash(shards)}`;
  const index: LexiconIndex = {
    format: INDEX_FORMAT,
    version: LEXICON_FORMAT_VERSION,
    dataVersion,
    builtAt: now.toISOString(),
    license: "CC-BY-SA-4.0",
    attribution: ATTRIBUTION,
    entryUrlTemplate: ENTRY_URL_TEMPLATE,
    sources: options.sources,
    maxKeyDepth: maxDepth,
    shards: shards.map((s) => s.info),
    prefetch: prefetchOrder(shards, freq?.counts, maxDepth, options.prefetch ?? 24),
    counts: { entries: lexicon.stats.lemmas, forms: lexicon.stats.forms },
  };

  rmSync(join(options.outDir, "shards"), { recursive: true, force: true });
  mkdirSync(join(options.outDir, "shards"), { recursive: true });
  for (const s of shards) writeFileSync(join(options.outDir, shardPath(s.key)), s.json);
  writeFileSync(join(options.outDir, "index.json"), `${JSON.stringify(index, null, 1)}\n`);
  copyFileSync(LICENSE_DATA, join(options.outDir, "LICENSE-DATA.md"));
  const tWrite = Date.now();

  const report: BuildReport = {
    builtAt: index.builtAt,
    dataVersion,
    read,
    skipped,
    rejectedSamples,
    auxDefaulted,
    frequency: freq ? { forms: freq.counts.size, rejectedLines: freq.rejected } : null,
    overrides: { total: overrides.size, matched: overrides.size - unmatched.length, unmatched },
    assemble: lexicon.stats,
    shards: {
      count: shards.length,
      maxDepth,
      maxGzipBytes: Math.max(0, ...shards.map((s) => s.info.gzipBytes)),
      totalGzipBytes: shards.reduce((n, s) => n + s.info.gzipBytes, 0),
      oversized,
    },
    timingsMs: { read: tRead - t0, assemble: tAssemble - tRead, shard: tShard - tAssemble, write: tWrite - tShard },
  };
  return { index, report };
}
