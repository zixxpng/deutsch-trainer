// Shard check (12.3): every shard within the gzip budget, index and files agree, every form ref resolves.
// One pass over the shards (each parsed once), so it stays fast on the full lexicon.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MAX_SHARD_GZIP_BYTES, findShardKey, parseLemmaId, refId, shardPath } from "@dt/lexicon/format";
import { gzipSize } from "./shard.ts";
import type { LexiconStore } from "./store.ts";

export interface ShardCheckReport {
  shards: number;
  maxGzipBytes: number;
  totalGzipBytes: number;
  budget: number;
  oversized: { key: string; gzipBytes: number }[];
  sizeMismatch: string[];
  unlistedFiles: string[];
  danglingRefs: number;
  danglingSamples: string[];
  misplacedEntries: number;
  ok: boolean;
}

export function checkShards(store: LexiconStore, budget = MAX_SHARD_GZIP_BYTES): ShardCheckReport {
  const keys = new Set(store.shardKeys());
  const listed = new Set([...keys].map((k) => `${k}.json`));
  const unlistedFiles = store.filesOnDisk().filter((f) => !listed.has(f));
  const oversized: { key: string; gzipBytes: number }[] = [];
  const sizeMismatch: string[] = [];
  const ids = new Set<string>();
  const referenced = new Map<string, number>(); // id → number of references
  let misplacedEntries = 0;
  let maxGzipBytes = 0;
  let totalGzipBytes = 0;

  for (const info of store.index.shards) {
    const text = readFileSync(join(store.dir, shardPath(info.key)), "utf8");
    const gz = gzipSize(text);
    maxGzipBytes = Math.max(maxGzipBytes, gz);
    totalGzipBytes += gz;
    if (gz > budget) oversized.push({ key: info.key, gzipBytes: gz });
    if (Buffer.byteLength(text) !== info.bytes) sizeMismatch.push(info.key);
    const shard = store.shard(info.key);
    for (const id of Object.keys(shard.entries)) {
      ids.add(id);
      const p = parseLemmaId(id);
      if (!p || findShardKey(p.lemma, keys, store.index.maxKeyDepth) !== info.key) misplacedEntries++;
    }
    for (const [form, refs] of Object.entries(shard.forms)) {
      if (findShardKey(form, keys, store.index.maxKeyDepth) !== info.key) misplacedEntries++;
      for (const r of refs) {
        const id = refId(r);
        referenced.set(id, (referenced.get(id) ?? 0) + 1);
      }
    }
    store.clear();
  }

  let danglingRefs = 0;
  const danglingSamples: string[] = [];
  for (const [id, n] of referenced) {
    if (ids.has(id)) continue;
    danglingRefs += n;
    if (danglingSamples.length < 20) danglingSamples.push(id);
  }
  return {
    shards: store.index.shards.length,
    maxGzipBytes,
    totalGzipBytes,
    budget,
    oversized,
    sizeMismatch,
    unlistedFiles,
    danglingRefs,
    danglingSamples,
    misplacedEntries,
    ok:
      oversized.length === 0 &&
      sizeMismatch.length === 0 &&
      unlistedFiles.length === 0 &&
      danglingRefs === 0 &&
      misplacedEntries === 0,
  };
}
