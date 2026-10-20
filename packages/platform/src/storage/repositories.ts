import type { CardState, ListeningFeedback, Note } from "@dt/core";
import type { CardStateRow, TrainerDB } from "./db.js";

/** Anything with Zod's safeParse; used to validate rows written by an older app version. */
export interface Validator<T> {
  safeParse(v: unknown): { success: true; data: T } | { success: false };
}

export function toCardStateRow(id: string, s: CardState): CardStateRow {
  return { ...s, id };
}

export function fromCardStateRow(row: CardStateRow): CardState {
  const { id: _id, ...state } = row;
  return state;
}

/** Flashcard notes and their FSRS states (WS-07 writes them; backups carry them). */
export class CardRepository {
  constructor(private readonly db: TrainerDB) {}

  async putNotes(notes: Note[]): Promise<void> {
    await this.db.notes.bulkPut(notes);
  }

  async notes(deckId?: string): Promise<Note[]> {
    return deckId === undefined ? this.db.notes.toArray() : this.db.notes.where("deckId").equals(deckId).toArray();
  }

  /** Removes notes and the states of their cards (card ids are `noteId:template`). */
  async removeNotes(ids: string[]): Promise<void> {
    await this.db.transaction("rw", this.db.notes, this.db.cardStates, async () => {
      await this.db.notes.bulkDelete(ids);
      for (const id of ids) await this.db.cardStates.where("id").startsWith(`${id}:`).delete();
    });
  }

  async putStates(states: Record<string, CardState>): Promise<void> {
    await this.db.cardStates.bulkPut(Object.entries(states).map(([id, s]) => toCardStateRow(id, s)));
  }

  async state(id: string): Promise<CardState | undefined> {
    const row = await this.db.cardStates.get(id);
    return row ? fromCardStateRow(row) : undefined;
  }

  async states(): Promise<Record<string, CardState>> {
    const out: Record<string, CardState> = {};
    for (const row of await this.db.cardStates.toArray()) out[row.id] = fromCardStateRow(row);
    return out;
  }

  /** Cards due at `now`, counted on the index without loading them. */
  async dueCount(now: number): Promise<number> {
    return this.db.cardStates.where("due").belowOrEqual(now).count();
  }
}

/** Learner settings (level, goals, helper language, AI provider config without keys, …). */
export class SettingsRepository {
  constructor(private readonly db: TrainerDB) {}

  /** With a schema, a stored value that no longer validates reads as undefined. */
  async get<T = unknown>(key: string, schema?: Validator<T>): Promise<T | undefined> {
    const row = await this.db.settings.get(key);
    if (!row) return undefined;
    if (!schema) return row.value as T;
    const parsed = schema.safeParse(row.value);
    return parsed.success ? parsed.data : undefined;
  }

  async set(key: string, value: unknown): Promise<void> {
    await this.db.settings.put({ key, value });
  }

  async remove(key: string): Promise<void> {
    await this.db.settings.delete(key);
  }

  async all(): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    for (const row of await this.db.settings.toArray()) out[row.key] = row.value;
    return out;
  }
}

/**
 * Cache for fetched content (daily articles, feeds, model lists). Not part of backups: it can always be fetched again.
 */
export class ContentCache {
  constructor(
    private readonly db: TrainerDB,
    private readonly now: () => number,
  ) {}

  /** Returns undefined when missing, expired, or (with a schema) no longer valid. */
  async get<T = unknown>(key: string, schema?: Validator<T>): Promise<T | undefined> {
    const row = await this.db.cache.get(key);
    if (!row) return undefined;
    if (row.expiresAt !== 0 && row.expiresAt <= this.now()) return undefined;
    if (!schema) return row.value as T;
    const parsed = schema.safeParse(row.value);
    return parsed.success ? parsed.data : undefined;
  }

  async put(key: string, value: unknown, opts: { kind: string; ttlMs?: number }): Promise<void> {
    const storedAt = this.now();
    const expiresAt = opts.ttlMs === undefined ? 0 : storedAt + opts.ttlMs;
    await this.db.cache.put({ key, kind: opts.kind, value, storedAt, expiresAt });
  }

  async remove(key: string): Promise<void> {
    await this.db.cache.delete(key);
  }

  /** Deletes expired entries; returns how many. */
  async purgeExpired(): Promise<number> {
    return this.db.cache.where("expiresAt").between(1, this.now(), true, true).delete();
  }

  async clear(kind?: string): Promise<void> {
    if (kind === undefined) await this.db.cache.clear();
    else await this.db.cache.where("kind").equals(kind).delete();
  }
}

/** What the learner did outside the event log: listening feedback, read articles, role-play history. */
export class HistoryRepository {
  constructor(private readonly db: TrainerDB) {}

  /** One entry per video and day; a second rating on the same day replaces the first. */
  async addListening(fb: ListeningFeedback): Promise<void> {
    await this.db.listening.put(fb);
  }

  async listening(): Promise<ListeningFeedback[]> {
    return this.db.listening.orderBy("date").toArray();
  }

  async markArticleRead(id: string): Promise<void> {
    await this.db.articlesRead.put({ id });
  }

  async articlesRead(): Promise<string[]> {
    return (await this.db.articlesRead.toArray()).map((r) => r.id);
  }

  async setScenario(id: string, value: unknown): Promise<void> {
    await this.db.scenarios.put({ id, value });
  }

  async scenarios(): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    for (const row of await this.db.scenarios.toArray()) out[row.id] = row.value;
    return out;
  }
}
