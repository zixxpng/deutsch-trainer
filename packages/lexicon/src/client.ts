// Lookup client (WS-12 12.4) implementing the `Lexicon` contract on top of the sharded data.
//
// lookup(form) → exact lowercase spelling, then umlaut/ß-folded spelling, through the inflection index; finite
// verb forms of separable verbs count when the particle closes the clause (given the sentence); unknown words are
// split into known parts (Wohnungssuche → Wohnung + Suche). Shards come from memory, then the device cache
// (IndexedDB), then the source; once cached, lookups work offline.

import type { LexEntry, Lexicon } from "@dt/core";
import { type ShardCache, memoryCache } from "./cache.js";
import { splitCompound } from "./compound.js";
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
  refId,
  toLexEntry,
} from "./format.js";
import type { LexiconSource } from "./source.js";

export interface LexiconClientOptions {
  source: LexiconSource;
  /** Device cache; default in memory only (pass `indexedDbCache()` in the apps). */
  cache?: ShardCache;
  /** Parsed shards kept in memory (default 48). */
  memoryShards?: number;
}

/** The sentence around the form: its tokens (words and punctuation, see `tokenize`) and the form's position. */
export interface LookupContext {
  tokens: readonly string[];
  index: number;
}

export interface CompoundPartResult {
  surface: string;
  lemma: string;
  entries: LexEntry[];
}

export interface Analysis {
  form: string;
  via: "exact" | "folded" | "separable" | "compound" | "none";
  /** Best first. For compounds the head (last part) comes first: it decides gender and plural. */
  entries: LexEntry[];
  /** Separable verb read in split position: the particle that closes the clause. */
  particle?: string;
  /** Compound parts in reading order. */
  parts?: CompoundPartResult[];
  /** A shard needed for this word could not be loaded (offline and not cached yet). */
  unavailable?: boolean;
}

export interface LexiconClient extends Lexicon {
  lookup(form: string, context?: LookupContext): Promise<LexEntry[]>;
  analyse(form: string, context?: LookupContext): Promise<Analysis>;
  /** Load the most useful shards into the device cache; returns how many were fetched. */
  prefetch(limit?: number): Promise<number>;
  /** Resolves when the index is loaded (from the source, or from the cache when offline). */
  ready(): Promise<{ dataVersion: string; offline: boolean }>;
}

export class LexiconUnavailableError extends Error {}

const CLAUSE_BREAK = new Set([
  ".",
  ",",
  ";",
  ":",
  "!",
  "?",
  "…",
  "–",
  "—",
  "(",
  ")",
  "und",
  "oder",
  "aber",
  "denn",
  "sondern",
]);
const WORD = /^[\p{L}\p{M}'’-]+$/u;
const SENTENCE_START_AFTER = new Set([".", "!", "?", ":", "…"]);

/** Words and punctuation marks of a sentence, in order (input for `LookupContext`). */
export function tokenize(sentence: string): string[] {
  return sentence.match(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*|[.,;:!?…–—()]/gu) ?? [];
}

/** Word tokens of the clause around `index`, lowercase, with the position of `index` inside it. */
function clauseAround(tokens: readonly string[], index: number): { words: string[]; at: number } {
  let start = index;
  while (start > 0 && !CLAUSE_BREAK.has(lowerForm(tokens[start - 1] ?? ""))) start--;
  let end = index;
  while (end < tokens.length - 1 && !CLAUSE_BREAK.has(lowerForm(tokens[end + 1] ?? ""))) end++;
  const words: string[] = [];
  let at = -1;
  for (let i = start; i <= end; i++) {
    const t = tokens[i] ?? "";
    if (!WORD.test(t)) continue;
    if (i === index) at = words.length;
    words.push(lowerForm(t));
  }
  return { words, at };
}

/** A particle closes the clause: last word, or followed only by a zu-infinitive ("fängt an zu lesen"). */
function closesClause(words: readonly string[], i: number): boolean {
  return i === words.length - 1 || words[i + 1] === "zu";
}

export function createLexicon(options: LexiconClientOptions): LexiconClient {
  const cache = options.cache ?? memoryCache();
  const maxMemory = options.memoryShards ?? 48;
  const memory = new Map<string, LexiconShard>();
  const folded = new Map<string, Map<string, string[]>>();
  let state: Promise<{ index: LexiconIndex; keys: Set<string>; offline: boolean }> | undefined;

  const init = () => {
    state ??= (async () => {
      const cached = await cache.getIndex().catch(() => undefined);
      let fresh: LexiconIndex | undefined;
      try {
        fresh = LexiconIndexSchema.parse(await options.source.index());
      } catch {
        fresh = undefined;
      }
      const index = fresh ?? cached;
      if (!index) throw new LexiconUnavailableError("lexicon index not available (offline and not cached)");
      if (fresh && fresh.dataVersion !== cached?.dataVersion) {
        await cache.putIndex(fresh).catch(() => {});
        await cache.prune(fresh.dataVersion).catch(() => {});
      }
      return { index, keys: new Set(index.shards.map((s) => s.key)), offline: !fresh };
    })();
    // A failed start (offline, nothing cached) is retried on the next call.
    state.catch(() => {
      state = undefined;
    });
    return state;
  };

  const remember = (key: string, shard: LexiconShard) => {
    memory.delete(key);
    memory.set(key, shard);
    while (memory.size > maxMemory) {
      const oldest = memory.keys().next().value;
      if (oldest === undefined) break;
      memory.delete(oldest);
      folded.delete(oldest);
    }
  };

  /** Shard by key: memory, device cache, then source (validated once, then cached as text). */
  const loadShard = async (key: string): Promise<LexiconShard | undefined> => {
    const hit = memory.get(key);
    if (hit) {
      remember(key, hit);
      return hit;
    }
    const { index } = await init();
    const cachedText = await cache.get(index.dataVersion, key).catch(() => undefined);
    let shard: LexiconShard | undefined;
    if (cachedText !== undefined) {
      shard = JSON.parse(cachedText) as LexiconShard; // written by us after validation
    } else {
      try {
        shard = LexiconShardSchema.parse(await options.source.shard(key));
      } catch {
        return undefined;
      }
      await cache.put(index.dataVersion, key, JSON.stringify(shard)).catch(() => {});
    }
    remember(key, shard);
    return shard;
  };

  const shardFor = async (spelling: string) => {
    const { index, keys } = await init();
    const key = findShardKey(spelling, keys, index.maxKeyDepth);
    return key === undefined ? { key, shard: undefined, missing: false } : { key, ...(await loadOrMiss(key)) };
  };
  const loadOrMiss = async (key: string) => {
    const shard = await loadShard(key);
    return { shard, missing: shard === undefined };
  };

  /** Refs for a spelling, exact lowercase first, then folded. */
  const refsFor = async (spelling: string): Promise<{ refs: FormRef[]; folded: boolean; missing: boolean }> => {
    const lower = lowerForm(spelling);
    const { key, shard, missing } = await shardFor(lower);
    if (!shard || key === undefined) return { refs: [], folded: false, missing };
    const exact = shard.forms[lower];
    if (exact) return { refs: exact, folded: false, missing: false };
    let fold = folded.get(key);
    if (!fold) {
      fold = new Map();
      for (const k of Object.keys(shard.forms)) {
        const f = foldForm(k);
        const list = fold.get(f);
        if (list) list.push(k);
        else fold.set(f, [k]);
      }
      folded.set(key, fold);
    }
    const seen = new Set<string>();
    const refs = (fold.get(foldForm(lower)) ?? [])
      .flatMap((k) => shard.forms[k] ?? [])
      .filter((r) => {
        const id = typeof r === "string" ? r : r.join("\u0000");
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });
    return { refs, folded: refs.length > 0, missing: false };
  };

  const entryData = async (id: string): Promise<LexEntryData | undefined> => {
    const p = parseLemmaId(id);
    if (!p) return undefined;
    const { shard } = await shardFor(p.lemma);
    return shard?.entries[id];
  };

  const toEntries = async (ids: readonly string[]): Promise<LexEntry[]> => {
    const { index } = await init();
    const out: LexEntry[] = [];
    for (const id of new Set(ids)) {
      const d = await entryData(id);
      if (d) out.push(toLexEntry(d, index));
    }
    return out;
  };

  /**
   * Capitalised words read as nouns first, lowercase words as anything else first (capitals at the start of a
   * sentence say nothing); then the base form, then frequency.
   */
  const rank = (form: string, entries: LexEntry[], sentenceStart: boolean): LexEntry[] => {
    const capital = form[0] !== undefined && form[0] !== form[0].toLowerCase();
    const score = (e: LexEntry) =>
      [
        capital && sentenceStart ? 0 : (e.pos === "noun") === capital ? 0 : 1,
        lowerForm(e.lemma) === lowerForm(form) ? 0 : 1,
        e.frequencyRank ?? Number.MAX_SAFE_INTEGER,
      ] as const;
    return entries
      .map((e, i) => ({ e, i, s: score(e) }))
      .sort((a, b) => a.s[0] - b.s[0] || a.s[1] - b.s[1] || a.s[2] - b.s[2] || a.i - b.i)
      .map((x) => x.e);
  };

  const compound = async (form: string): Promise<Analysis | null> => {
    const capital = form[0] !== undefined && form[0] !== form[0].toLowerCase();
    const memo = new Map<string, LexEntry[]>();
    const entriesOf = async (spelling: string) => {
      let hit = memo.get(spelling);
      if (!hit) {
        const { refs } = await refsFor(spelling);
        hit = await toEntries(refs.filter((r) => typeof r === "string").map(refId));
        memo.set(spelling, hit);
      }
      return hit;
    };
    const allowed = {
      head: capital ? ["noun"] : ["noun", "adj", "verb"],
      modifier: ["noun", "adj", "verb", "adv", "prep"],
      stem: ["verb"],
    } as const;
    // Acronyms and initialisms (EL, RA) are not compound parts.
    const fits = (e: LexEntry, role: keyof typeof allowed) =>
      (allowed[role] as readonly string[]).includes(e.pos) && e.lemma !== e.lemma.toUpperCase();
    const parts = await splitCompound(form, async (spelling, role) =>
      (await entriesOf(spelling)).some((e) => fits(e, role)),
    );
    if (!parts) return null;
    const results: CompoundPartResult[] = [];
    for (const p of parts) {
      const entries = (await entriesOf(p.lookup)).filter((e) => fits(e, p.role));
      results.push({ surface: p.surface, lemma: entries[0]?.lemma ?? p.lookup, entries });
    }
    const head = results[results.length - 1];
    return {
      form,
      via: "compound",
      entries: [...(head?.entries ?? []), ...results.slice(0, -1).flatMap((r) => r.entries)],
      parts: results,
    };
  };

  const analyse = async (raw: string, context?: LookupContext): Promise<Analysis> => {
    const form = raw.normalize("NFC").trim();
    if (form === "" || !WORD.test(form)) return { form, via: "none", entries: [] };
    const { refs, folded: wasFolded, missing } = await refsFor(form);
    const plain = refs.filter((r): r is string => typeof r === "string");
    const split = refs.filter((r): r is [string, string] => typeof r !== "string");
    const clause = context ? clauseAround(context.tokens, context.index) : undefined;
    const sentenceStart =
      context !== undefined &&
      (context.index === 0 || SENTENCE_START_AFTER.has(context.tokens[context.index - 1] ?? ""));

    // The tapped word is a finite verb whose particle closes the clause: "fängt … an".
    if (clause && clause.at >= 0 && split.length > 0) {
      const confirmed = split.filter(([, particle]) =>
        clause.words.some((w, i) => i > clause.at && w === particle && closesClause(clause.words, i)),
      );
      if (confirmed.length > 0) {
        const verbs = await toEntries(confirmed.map(([id]) => id));
        const others = rank(form, await toEntries(plain), sentenceStart);
        return { form, via: "separable", particle: confirmed[0]?.[1] ?? "", entries: [...verbs, ...others] };
      }
    }
    // The tapped word is the particle closing the clause: find its verb earlier in the clause.
    if (clause && clause.at >= 0 && closesClause(clause.words, clause.at)) {
      const particle = clause.words[clause.at] ?? "";
      const verbIds: string[] = [];
      for (const w of clause.words.slice(0, clause.at)) {
        for (const r of (await refsFor(w)).refs) {
          if (typeof r !== "string" && r[1] === particle) verbIds.push(r[0]);
        }
      }
      if (verbIds.length > 0) {
        const own = rank(form, await toEntries(plain), sentenceStart);
        return { form, via: "separable", particle, entries: [...(await toEntries(verbIds)), ...own] };
      }
    }
    if (plain.length > 0) {
      return { form, via: wasFolded ? "folded" : "exact", entries: rank(form, await toEntries(plain), sentenceStart) };
    }
    // Without a sentence, a split-only form ("fang") still names its separable verb.
    if (split.length > 0) {
      return {
        form,
        via: "separable",
        particle: split[0]?.[1] ?? "",
        entries: await toEntries(split.map(([id]) => id)),
      };
    }
    if (form.length >= 6) {
      const c = await compound(form);
      if (c) return c;
    }
    return missing ? { form, via: "none", entries: [], unavailable: true } : { form, via: "none", entries: [] };
  };

  return {
    analyse,
    async lookup(form, context) {
      try {
        return (await analyse(form, context)).entries;
      } catch (e) {
        if (e instanceof LexiconUnavailableError) return [];
        throw e;
      }
    },
    async prefetch(limit = 12) {
      const { index } = await init();
      const have = new Set(await cache.keys(index.dataVersion).catch(() => []));
      let fetched = 0;
      for (const key of index.prefetch.slice(0, limit)) {
        if (have.has(key) || memory.has(key)) continue;
        if (await loadShard(key)) fetched++;
      }
      return fetched;
    },
    async ready() {
      const { index, offline } = await init();
      return { dataVersion: index.dataVersion, offline };
    },
  };
}
