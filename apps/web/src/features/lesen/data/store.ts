// Where Lesen keeps its texts and the learner's reading: the days in the platform's content cache (not part of
// backups, they can be fetched again), read articles in the history table, notes and saved words as learner data
// (part of backups), and so are the learner's own texts, highlights and reading progress. When the browser refuses
// IndexedDB, Lesen still works for the visit and keeps nothing.

import { ArticleSchema, type LearningEvent, type NativeBridge, type Note } from "@dt/core";
import type { DayResult, Fetcher } from "@dt/daily";
import type { Validator } from "@dt/platform";
import { z } from "zod";
import { getPlatform } from "../../../platform/platform.js";
import { writeSetting } from "../../../platform/settings.js";

const DAY_KIND = "lesen.day";
const DAYS_KEY = "lesen.days";
const NOTES_KEY = "lesen.notes";
const DAY_MS = 24 * 60 * 60 * 1000;
export const KEEP_DAYS = 14;

const DaySchema = z.object({ date: z.string(), articles: z.array(ArticleSchema), failed: z.array(z.string()) });
const DatesSchema = z.array(z.string());
const NotesSchema = z.record(z.string(), z.string());

export interface LesenStore {
  /** False when nothing survives a reload. */
  readonly persistent: boolean;
  /** The platform's fetch, and whether it may read sites that send no CORS headers (only the apps can). */
  readonly bridge: Fetcher & Pick<NativeBridge, "canFetchCrossOrigin">;
  days(): Promise<DayResult[]>;
  putDay(day: DayResult): Promise<void>;
  readIds(): Promise<Set<string>>;
  markRead(id: string, event: LearningEvent): Promise<void>;
  append(events: LearningEvent[]): Promise<void>;
  notes(): Promise<Record<string, string>>;
  setNote(id: string, text: string): Promise<void>;
  putNote(note: Note): Promise<void>;
  savedCards(): Promise<Set<string>>;
  /** A learner setting of Lesen (own texts, highlights, progress), validated; undefined when missing or invalid. */
  load<T>(key: string, schema: Validator<T>): Promise<T | undefined>;
  save(key: string, value: unknown): Promise<void>;
  /** Lesen's learning events since `since` (ms), oldest first. */
  events(since: number): Promise<LearningEvent[]>;
}

const fetchBridge: LesenStore["bridge"] = {
  canFetchCrossOrigin: () => false,
  async fetch(url, init) {
    const res = await fetch(url, {
      ...(init?.method ? { method: init.method } : {}),
      ...(init?.headers ? { headers: init.headers } : {}),
      ...(init?.timeoutMs ? { signal: AbortSignal.timeout(init.timeoutMs) } : {}),
    });
    return { status: res.status, text: () => res.text(), json: <T>() => res.json() as Promise<T> };
  },
};

function memoryStore(): LesenStore {
  const days = new Map<string, DayResult>();
  const read = new Set<string>();
  const notes: Record<string, string> = {};
  const cards = new Set<string>();
  const settings = new Map<string, unknown>();
  const events: LearningEvent[] = [];
  return {
    persistent: false,
    bridge: fetchBridge,
    days: async () => [...days.values()],
    putDay: async (d) => void days.set(d.date, d),
    readIds: async () => new Set(read),
    markRead: async (id, event) => {
      read.add(id);
      events.push(event);
    },
    append: async (e) => void events.push(...e),
    notes: async () => ({ ...notes }),
    setNote: async (id, text) => {
      notes[id] = text;
    },
    putNote: async (n) => void cards.add(n.id),
    savedCards: async () => new Set(cards),
    async load<T>(key: string, schema: Validator<T>) {
      const parsed = schema.safeParse(settings.get(key));
      return parsed.success ? parsed.data : undefined;
    },
    save: async (key, value) => void settings.set(key, value),
    events: async (since) => events.filter((e) => e.ts >= since),
  };
}

let store: Promise<LesenStore> | null = null;

export function lesenStore(): Promise<LesenStore> {
  store ??= (async (): Promise<LesenStore> => {
    try {
      const platform = await getPlatform();
      const { cache, history, settings, cards } = platform.store;
      const dates = async () => (await cache.get(DAYS_KEY, DatesSchema)) ?? [];
      return {
        persistent: true,
        bridge: platform.bridge,
        async days() {
          const out: DayResult[] = [];
          for (const date of await dates()) {
            const day = await cache.get(`${DAY_KIND}.${date}`, DaySchema);
            if (day) out.push(day as DayResult);
          }
          return out;
        },
        async putDay(day) {
          await cache.put(`${DAY_KIND}.${day.date}`, day, { kind: DAY_KIND, ttlMs: KEEP_DAYS * DAY_MS });
          const kept = [day.date, ...(await dates()).filter((d) => d !== day.date)]
            .sort()
            .reverse()
            .slice(0, KEEP_DAYS);
          await cache.put(DAYS_KEY, kept, { kind: DAY_KIND });
        },
        readIds: async () => new Set(await history.articlesRead()),
        async markRead(id, event) {
          await history.markArticleRead(id);
          await platform.store.append(event);
        },
        append: (events) => platform.store.append(events),
        notes: async () => (await settings.get(NOTES_KEY, NotesSchema)) ?? {},
        async setNote(id, text) {
          const all = (await settings.get(NOTES_KEY, NotesSchema)) ?? {};
          if (text.trim()) all[id] = text;
          else delete all[id];
          await settings.set(NOTES_KEY, all);
        },
        putNote: (note) => cards.putNotes([note]),
        savedCards: async () => new Set((await cards.notes(SAVED_DECK)).map((n) => n.id)),
        load: async <T>(key: string, schema: Validator<T>) => (await settings.get(key, schema)) ?? undefined,
        save: (key, value) => writeSetting(platform, key, value),
        events: (since) => platform.store.query({ feature: "lesen", since }),
      };
    } catch {
      return memoryStore();
    }
  })();
  return store;
}

/** The deck that words saved while reading go to (WS-07 shows it as a personal deck). */
export const SAVED_DECK = "personal";

/** Local calendar date (YYYY-MM-DD): a new day of texts starts at midnight where the learner is. */
export function localDate(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
