// Packaging (12.3): split entries and forms into shards by the first letters of the folded spelling, two letters
// by default, one letter deeper wherever a shard would exceed the gzip budget.

import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import {
  type FormRef,
  LEXICON_FORMAT_VERSION,
  type LexEntryData,
  type LexiconShard,
  MAX_SHARD_GZIP_BYTES,
  MIN_KEY_DEPTH,
  SHARD_FORMAT,
  type ShardInfo,
  shardKey,
} from "@dt/lexicon/format";
import { getOrInit } from "./util.ts";

export interface ShardItem {
  /** Spelling that decides the shard: the lemma for entries, the form for forms. */
  spelling: string;
}

export interface BuiltShard {
  key: string;
  json: string;
  info: ShardInfo;
}

export interface ShardOptions {
  maxGzipBytes?: number;
  maxDepth?: number;
}

export interface ShardResult {
  shards: BuiltShard[];
  maxDepth: number;
  /** Keys that still exceed the budget at the maximum depth (should be empty). */
  oversized: string[];
}

function serialise(key: string, entries: [string, LexEntryData][], forms: [string, FormRef[]][]): string {
  const shard: LexiconShard = {
    format: SHARD_FORMAT,
    version: LEXICON_FORMAT_VERSION,
    key,
    entries: Object.fromEntries(entries),
    forms: Object.fromEntries(forms),
  };
  return JSON.stringify(shard);
}

export function gzipSize(text: string): number {
  return gzipSync(Buffer.from(text, "utf8"), { level: 9 }).length;
}

/** Entries are keyed by the lemma part of their id, forms by the form. Both lists must be sorted by id/form. */
export function buildShards(
  entries: ReadonlyMap<string, LexEntryData>,
  forms: ReadonlyMap<string, FormRef[]>,
  options: ShardOptions = {},
): ShardResult {
  const maxGzip = options.maxGzipBytes ?? MAX_SHARD_GZIP_BYTES;
  const maxDepth = options.maxDepth ?? 6;
  const entryList = [...entries.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const formList = [...forms.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

  const shards: BuiltShard[] = [];
  const oversized: string[] = [];
  let usedDepth = MIN_KEY_DEPTH;

  const place = (depth: number, e: [string, LexEntryData][], f: [string, FormRef[]][]) => {
    const byKey = new Map<string, { e: [string, LexEntryData][]; f: [string, FormRef[]][] }>();
    const bucket = (k: string) => getOrInit(byKey, k, () => ({ e: [], f: [] }));
    for (const item of e) bucket(shardKey(item[1].lemma, depth)).e.push(item);
    for (const item of f) bucket(shardKey(item[0], depth)).f.push(item);
    for (const [key, b] of [...byKey.entries()].sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
      const json = serialise(key, b.e, b.f);
      const gz = gzipSize(json);
      // A key padded with "_" holds only spellings that end at this depth; it cannot be split further.
      const splittable = depth < maxDepth && !key.endsWith("_");
      if (gz > maxGzip && splittable) {
        place(depth + 1, b.e, b.f);
        continue;
      }
      if (gz > maxGzip) oversized.push(key);
      usedDepth = Math.max(usedDepth, depth);
      shards.push({
        key,
        json,
        info: { key, entries: b.e.length, forms: b.f.length, bytes: Buffer.byteLength(json), gzipBytes: gz },
      });
    }
  };
  place(MIN_KEY_DEPTH, entryList, formList);
  shards.sort((a, b) => (a.key < b.key ? -1 : 1));
  return { shards, maxDepth: usedDepth, oversized };
}

/** Content hash over all shards (stable across rebuilds of identical data). */
export function dataHash(shards: readonly BuiltShard[]): string {
  const h = createHash("sha256");
  for (const s of shards) h.update(s.key).update("\n").update(s.json).update("\n");
  return h.digest("hex").slice(0, 16);
}

/** Shard keys ordered by how much running text they cover (sum of frequency counts of their forms). */
export function prefetchOrder(
  shards: readonly BuiltShard[],
  frequency: ReadonlyMap<string, number> | undefined,
  maxDepth: number,
  limit: number,
): string[] {
  if (!frequency || limit <= 0) return [];
  const keys = new Set(shards.map((s) => s.key));
  const weight = new Map<string, number>();
  for (const [form, count] of frequency) {
    for (let d = MIN_KEY_DEPTH; d <= maxDepth; d++) {
      const k = shardKey(form, d);
      if (keys.has(k)) {
        weight.set(k, (weight.get(k) ?? 0) + count);
        break;
      }
    }
  }
  return [...weight.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, limit)
    .map(([k]) => k);
}
