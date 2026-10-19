import type { FeatureId, LearnerState, LearningEvent, ProgressStore, Skill } from "@dt/core";

export class MemoryProgressStore implements ProgressStore {
  private events: LearningEvent[] = [];
  private listeners: Set<(s: LearnerState) => void> = new Set();
  private cachedState: LearnerState | null = null;

  constructor(initialEvents: LearningEvent[] = []) {
    this.events = [...initialEvents];
  }

  async append(e: LearningEvent | LearningEvent[]): Promise<void> {
    const newEvents = Array.isArray(e) ? e : [e];
    this.events.push(...newEvents);
    this.cachedState = null; // Invalidate cache
    const s = await this.state();
    for (const cb of this.listeners) {
      cb(s);
    }
  }

  async query(q: {
    since?: number;
    feature?: FeatureId;
    itemKey?: string;
    limit?: number;
  }): Promise<LearningEvent[]> {
    let result = this.events;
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
    if (this.cachedState) {
      return this.cachedState;
    }

    const defaultSkills: Record<Skill, { r: number; n: number; cefr: null; confidence: number }> = {
      grammatik: { r: 1000, n: 0, cefr: null, confidence: 0 },
      wortschatz: { r: 1000, n: 0, cefr: null, confidence: 0 },
      lesen: { r: 1000, n: 0, cefr: null, confidence: 0 },
      hoeren: { r: 1000, n: 0, cefr: null, confidence: 0 },
      schreiben: { r: 1000, n: 0, cefr: null, confidence: 0 },
      sprechen: { r: 1000, n: 0, cefr: null, confidence: 0 },
    };

    const s: LearnerState = {
      version: 1,
      ratings: {},
      skills: defaultSkills,
      errorProfile: {},
      srs: {},
      streak: { days: 0, lastDay: "", freezes: 0 },
    };

    // Calculate basic aggregates from events
    for (const ev of this.events) {
      if (ev.skill && s.skills[ev.skill]) {
        s.skills[ev.skill].n += 1;
      }
      if (ev.topicId) {
        const tr = s.ratings[ev.topicId] ?? { r: 1000, n: 0, updated: ev.ts };
        tr.n += 1;
        tr.updated = ev.ts;
        s.ratings[ev.topicId] = tr;
      }
      if (ev.outcome.errors) {
        for (const err of ev.outcome.errors) {
          s.errorProfile[err] = (s.errorProfile[err] ?? 0) + 1;
        }
      }
    }

    this.cachedState = s;
    return s;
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
}
