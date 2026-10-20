import type { LearnerState, LearningEvent, ProgressStore } from "@dt/core";
import Dexie, { type Collection, type IndexableType } from "dexie";
import { type StateReducer, basicStateReducer, compareEvents } from "../derive.js";
import { DB_NAME, LEARNER_TABLES, TrainerDB, type TrainerDBOptions } from "./db.js";
import { CardRepository, ContentCache, HistoryRepository, SettingsRepository } from "./repositories.js";

/** meta key of the derived-state cache. */
export const STATE_CACHE_KEY = "derived.learnerState";

/** The cached result of folding the whole log through a reducer, plus where the fold stopped. */
export interface StateCache {
  reducerVersion: string;
  state: LearnerState;
  count: number;
  last: { ts: number; id: string } | null;
}

/** Events read per page when the state is rebuilt from the log. */
const REBUILD_PAGE = 5000;

export interface DexieProgressStoreOptions {
  reducer?: StateReducer;
  now?: () => number;
}

type Query = Parameters<ProgressStore["query"]>[0];

function isStateCache(v: unknown, version: string): v is StateCache {
  const c = v as StateCache | undefined;
  return !!c && c.reducerVersion === version && c.state?.version === 1 && typeof c.count === "number";
}

/**
 * ProgressStore on IndexedDB (Dexie): an append-only event log plus a cached derived state.
 *
 * `state()` reads one cached row instead of replaying the log. Appending events that come after the cached position
 * (the normal case) updates the cache in the same transaction; events that land earlier in the log (a merged backup
 * from another device) invalidate it, and the next read rebuilds it once.
 */
export class DexieProgressStore implements ProgressStore {
  readonly db: TrainerDB;
  readonly cards: CardRepository;
  readonly settings: SettingsRepository;
  readonly cache: ContentCache;
  readonly history: HistoryRepository;
  private readonly reducer: StateReducer;
  private readonly listeners = new Set<(s: LearnerState) => void>();

  constructor(db: TrainerDB, opts: DexieProgressStoreOptions = {}) {
    this.db = db;
    this.reducer = opts.reducer ?? basicStateReducer;
    const now = opts.now ?? Date.now;
    this.cards = new CardRepository(db);
    this.settings = new SettingsRepository(db);
    this.cache = new ContentCache(db, now);
    this.history = new HistoryRepository(db);
  }

  /** Opens (and creates or migrates) the database. Rejects when IndexedDB is unavailable. */
  static async open(
    name: string = DB_NAME,
    opts: DexieProgressStoreOptions & TrainerDBOptions = {},
  ): Promise<DexieProgressStore> {
    const db = new TrainerDB(name, opts);
    await db.open();
    return new DexieProgressStore(db, opts);
  }

  async append(e: LearningEvent | LearningEvent[]): Promise<void> {
    const unique = new Map<string, LearningEvent>();
    for (const ev of Array.isArray(e) ? e : [e]) if (!unique.has(ev.id)) unique.set(ev.id, ev);
    if (unique.size === 0) return;

    const { db, reducer } = this;
    const result = await db.transaction("rw", db.events, db.meta, async () => {
      const ids = [...unique.keys()];
      const known = await db.events.bulkGet(ids);
      const fresh = ids.filter((_, i) => known[i] === undefined).map((id) => unique.get(id) as LearningEvent);
      if (fresh.length === 0) return { added: 0, state: null };

      const cached = (await db.meta.get(STATE_CACHE_KEY))?.value;
      let cache = isStateCache(cached, reducer.version) ? cached : null;
      if (!cache && (await db.events.count()) === 0) {
        cache = { reducerVersion: reducer.version, state: reducer.initial(), count: 0, last: null };
      }
      await db.events.bulkAdd(fresh);

      fresh.sort(compareEvents);
      const first = fresh[0] as LearningEvent;
      if (!cache || (cache.last && compareEvents(first, cache.last) <= 0)) {
        // Out-of-order insert (or no cache yet): the fold has to start again from the beginning.
        await db.meta.delete(STATE_CACHE_KEY);
        return { added: fresh.length, state: null };
      }
      let s = cache.state;
      for (const ev of fresh) s = reducer.apply(s, ev);
      const last = fresh[fresh.length - 1] as LearningEvent;
      const next: StateCache = {
        reducerVersion: reducer.version,
        state: s,
        count: cache.count + fresh.length,
        last: { ts: last.ts, id: last.id },
      };
      await db.meta.put({ key: STATE_CACHE_KEY, value: next });
      return { added: fresh.length, state: s };
    });

    if (result.added > 0 && this.listeners.size > 0) {
      const s = result.state ?? (await this.state());
      for (const cb of this.listeners) cb(s);
    }
  }

  async query(q: Query): Promise<LearningEvent[]> {
    const since = q.since ?? Dexie.minKey;
    const table = this.db.events;
    let coll: Collection<LearningEvent, string>;
    if (q.itemKey !== undefined) {
      coll = table.where("[itemKey+ts]").between([q.itemKey, since], [q.itemKey, Dexie.maxKey], true, true);
      const feature = q.feature;
      if (feature !== undefined) coll = coll.and((e) => e.feature === feature);
    } else if (q.feature !== undefined) {
      coll = table.where("[feature+ts]").between([q.feature, since], [q.feature, Dexie.maxKey], true, true);
    } else {
      coll = table.where("[ts+id]").between([since, Dexie.minKey], [Dexie.maxKey, Dexie.maxKey], true, true);
    }
    if (q.limit !== undefined && q.limit > 0) {
      const newest = await coll.reverse().limit(q.limit).toArray();
      return newest.reverse();
    }
    return coll.toArray();
  }

  async state(): Promise<LearnerState> {
    const cached = (await this.db.meta.get(STATE_CACHE_KEY))?.value;
    if (isStateCache(cached, this.reducer.version)) return cached.state;
    return this.rebuildState();
  }

  /** Replays the whole log through the reducer and stores the result. Used after merges and reducer changes. */
  async rebuildState(): Promise<LearnerState> {
    const { db, reducer } = this;
    return db.transaction("rw", db.events, db.meta, async () => {
      let s = reducer.initial();
      let count = 0;
      let last: { ts: number; id: string } | null = null;
      for (;;) {
        const lower: IndexableType = last ? [last.ts, last.id] : [Dexie.minKey, Dexie.minKey];
        const page: LearningEvent[] = await db.events
          .where("[ts+id]")
          .between(lower, [Dexie.maxKey, Dexie.maxKey], false, true)
          .limit(REBUILD_PAGE)
          .toArray();
        for (const ev of page) s = reducer.apply(s, ev);
        count += page.length;
        const tail: LearningEvent | undefined = page[page.length - 1];
        if (tail) last = { ts: tail.ts, id: tail.id };
        if (page.length < REBUILD_PAGE) break;
      }
      const cache: StateCache = { reducerVersion: reducer.version, state: s, count, last };
      await db.meta.put({ key: STATE_CACHE_KEY, value: cache });
      return s;
    });
  }

  subscribe(cb: (s: LearnerState) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  async count(): Promise<number> {
    return this.db.events.count();
  }

  /** Timestamp of the first event, or null for a new learner (used by the backup reminder). */
  async firstEventAt(): Promise<number | null> {
    const first = await this.db.events.orderBy("[ts+id]").first();
    return first ? first.ts : null;
  }

  /** Tells subscribers about a state that changed outside append (restores). */
  async notify(): Promise<void> {
    if (this.listeners.size === 0) return;
    const s = await this.state();
    for (const cb of this.listeners) cb(s);
  }

  /** Deletes the learner's progress, cards, settings and history (not media or keys; see deleteAllData). */
  async clearLearnerData(): Promise<void> {
    const { db } = this;
    await db.transaction("rw", [...LEARNER_TABLES.map((t) => db.table(t)), db.meta], async () => {
      for (const t of LEARNER_TABLES) await db.table(t).clear();
      await db.meta.delete(STATE_CACHE_KEY);
    });
    await this.notify();
  }

  close(): void {
    this.db.close();
  }
}
