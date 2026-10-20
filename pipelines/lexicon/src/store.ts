// Read a built lexicon folder back from disk (validated), for the gold-list, coverage and shard checks.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  type FormRef,
  type LexEntryData,
  type LexiconIndex,
  LexiconIndexSchema,
  type LexiconShard,
  LexiconShardSchema,
  findShardKey,
  foldForm,
  lowerForm,
  parseLemmaId,
  shardPath,
} from "@dt/lexicon/format";

export class LexiconStore {
  readonly dir: string;
  readonly index: LexiconIndex;
  private readonly keys: Set<string>;
  private readonly cache = new Map<string, LexiconShard>();
  private readonly folded = new Map<string, Map<string, string[]>>();

  constructor(dir: string) {
    this.dir = dir;
    this.index = LexiconIndexSchema.parse(JSON.parse(readFileSync(join(dir, "index.json"), "utf8")));
    this.keys = new Set(this.index.shards.map((s) => s.key));
  }

  shardKeys(): string[] {
    return [...this.keys];
  }

  /** Shard files on disk (to detect files the index does not list). */
  filesOnDisk(): string[] {
    const d = join(this.dir, "shards");
    return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".json")) : [];
  }

  shard(key: string): LexiconShard {
    let s = this.cache.get(key);
    if (!s) {
      s = LexiconShardSchema.parse(JSON.parse(readFileSync(join(this.dir, shardPath(key)), "utf8")));
      this.cache.set(key, s);
    }
    return s;
  }

  shardFor(spelling: string): LexiconShard | undefined {
    const key = findShardKey(spelling, this.keys, this.index.maxKeyDepth);
    return key ? this.shard(key) : undefined;
  }

  entry(id: string): LexEntryData | undefined {
    const parsed = parseLemmaId(id);
    return parsed ? this.shardFor(parsed.lemma)?.entries[id] : undefined;
  }

  /** Refs for a spelling: exact lowercase match, else umlaut/ß-folded match. */
  refs(form: string): FormRef[] {
    const lower = lowerForm(form);
    const shard = this.shardFor(lower);
    if (!shard) return [];
    const exact = shard.forms[lower];
    if (exact) return exact;
    let fold = this.folded.get(shard.key);
    if (!fold) {
      fold = new Map();
      for (const k of Object.keys(shard.forms)) {
        const f = foldForm(k);
        const list = fold.get(f);
        if (list) list.push(k);
        else fold.set(f, [k]);
      }
      this.folded.set(shard.key, fold);
    }
    // Several spellings can fold together (großer, größer); keep each reading once.
    const seen = new Set<string>();
    return (fold.get(foldForm(lower)) ?? [])
      .flatMap((k) => shard.forms[k] ?? [])
      .filter((r) => {
        const key = typeof r === "string" ? r : r.join("\u0000");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  /** Entries with exactly this lemma and part of speech, homograph order. */
  entriesFor(lemma: string, pos: string): LexEntryData[] {
    const shard = this.shardFor(lemma);
    if (!shard) return [];
    const out: { n: number; e: LexEntryData }[] = [];
    for (const [id, e] of Object.entries(shard.entries)) {
      const p = parseLemmaId(id);
      if (p && p.lemma === lemma && p.pos === pos) out.push({ n: p.homograph, e });
    }
    return out.sort((a, b) => a.n - b.n).map((x) => x.e);
  }

  /** Release parsed shards (the full lexicon does not need to stay in memory). */
  clear(): void {
    this.cache.clear();
    this.folded.clear();
  }
}
