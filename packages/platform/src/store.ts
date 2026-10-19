import type { FeatureId, LearnerState, LearningEvent, ProgressStore } from "@dt/core";
import { type StateReducer, basicStateReducer, compareEvents, deriveState } from "./derive.js";

/** In-memory ProgressStore for tests; the apps and builds use DexieProgressStore. */
export class MemoryProgressStore implements ProgressStore {
  private events: LearningEvent[] = [];
  private ids = new Set<string>();
  private listeners: Set<(s: LearnerState) => void> = new Set();
  private cachedState: LearnerState | null = null;
  private reducer: StateReducer;

  constructor(initialEvents: LearningEvent[] = [], opts: { reducer?: StateReducer } = {}) {
    this.reducer = opts.reducer ?? basicStateReducer;
    this.insert(initialEvents);
  }

  async append(e: LearningEvent | LearningEvent[]): Promise<void> {
    // Events are a set by id, so merging the same backup twice adds nothing.
    if (this.insert(Array.isArray(e) ? e : [e]) === 0) return;
    this.cachedState = null;
    const s = await this.state();
    for (const cb of this.listeners) {
      cb(s);
    }
  }

  /** Removes every event; used by MemoryBackupService for "replace" restores. */
  async clear(): Promise<void> {
    this.events = [];
    this.ids.clear();
    this.cachedState = null;
  }

  async query(q: {
    since?: number | undefined;
    feature?: FeatureId | undefined;
    itemKey?: string | undefined;
    limit?: number | undefined;
  }): Promise<LearningEvent[]> {
    let result = [...this.events];
    if (q.since !== undefined) {
      const since = q.since;
      result = result.filter((e) => e.ts >= since);
    }
    if (q.feature !== undefined) {
      const feat = q.feature;
      result = result.filter((e) => e.feature === feat);
    }
    if (q.itemKey !== undefined) {
      const key = q.itemKey;
      result = result.filter((e) => e.itemKey === key);
    }
    if (q.limit !== undefined && q.limit > 0) {
      result = result.slice(-q.limit);
    }
    return result;
  }

  async state(): Promise<LearnerState> {
    if (!this.cachedState) this.cachedState = deriveState(this.events, this.reducer);
    return this.cachedState;
  }

  subscribe(cb: (s: LearnerState) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  getEvents(): LearningEvent[] {
    return [...this.events];
  }

  /** Adds unknown events, keeps the log in time order and returns how many were new. */
  private insert(events: LearningEvent[]): number {
    const fresh: LearningEvent[] = [];
    for (const e of events) {
      if (this.ids.has(e.id)) continue;
      this.ids.add(e.id);
      fresh.push(e);
    }
    if (fresh.length > 0) {
      this.events = [...this.events, ...fresh].sort(compareEvents);
    }
    return fresh.length;
  }
}
