// The learner's reading library: the kept days from the device, today's texts fetched once per day (and again on
// "Neue Texte laden"), the learner's own texts (Meine Texte), and what has been read. One instance for the Lesen
// screens, so the hub, the reader and the exercises share what was loaded.

import { type Article, type LearningEvent, createUuid } from "@dt/core";
import { type DayResult, buildDay, mergeDays } from "@dt/daily";
import { useEffect, useSyncExternalStore } from "react";
import { MARKS_KEY, MarksSchema, RECENT_KEY, RecentSchema } from "./marks.js";
import {
  MY_TEXTS_KEY,
  type OwnText,
  type UserText,
  UserTextsSchema,
  bundledTexts,
  newUserText,
  userTexts,
} from "./own.js";
import { withLocalRelay } from "./relay.js";
import { type LesenStore, lesenStore, localDate } from "./store.js";

export type LibraryState =
  | { status: "loading" }
  | {
      status: "ready";
      /** The daily texts kept on the device, newest day first. */
      articles: Article[];
      /** Meine Texte: the learner's imported and pasted texts first, then the bundled ones. */
      own: OwnText[];
      readIds: ReadonlySet<string>;
      /** Sources that failed on the last fetch. */
      failed: string[];
      /** A fetch is running. */
      fetching: boolean;
      persistent: boolean;
    };

let state: LibraryState = { status: "loading" };
let days: DayResult[] = [];
let bundled: OwnText[] = [];
let mine: UserText[] = [];
let mineBuilt: OwnText[] = [];
let started = false;
const listeners = new Set<() => void>();

function set(next: LibraryState) {
  state = next;
  for (const l of listeners) l();
}

function ready(patch: Partial<Extract<LibraryState, { status: "ready" }>> = {}) {
  const prev = state.status === "ready" ? state : null;
  set({
    status: "ready",
    articles: mergeDays(days),
    own: [...mineBuilt, ...bundled],
    readIds: prev?.readIds ?? new Set(),
    failed: prev?.failed ?? [],
    fetching: false,
    persistent: prev?.persistent ?? false,
    ...patch,
  });
}

/** Fetches a set of texts for today and adds the new ones to today's day. */
async function fetchToday(store: LesenStore): Promise<void> {
  const date = localDate();
  const readIds = state.status === "ready" ? state.readIds : new Set<string>();
  const known = new Set([...mergeDays(days).map((a) => a.id), ...readIds]);
  ready({ fetching: true });
  const bridge = await withLocalRelay(store.bridge);
  const fresh = await buildDay(date, bridge, {
    exclude: known,
    canFetchCrossOrigin: (url) => bridge.canFetchCrossOrigin(url),
  });
  const existing = days.find((d) => d.date === date);
  const day: DayResult = {
    date,
    articles: [...fresh.articles, ...(existing?.articles ?? [])],
    failed: fresh.failed,
  };
  if (day.articles.length > 0) {
    days = [day, ...days.filter((d) => d.date !== date)];
    await store.putDay(day);
  }
  ready({ failed: fresh.failed, fetching: false });
}

async function start(): Promise<void> {
  const store = await lesenStore();
  const [kept, shipped, stored] = await Promise.all([
    store.days(),
    bundledTexts().catch(() => []),
    store.load(MY_TEXTS_KEY, UserTextsSchema),
  ]);
  days = kept;
  bundled = shipped;
  mine = stored ?? [];
  mineBuilt = await userTexts(mine);
  ready({ readIds: await store.readIds(), persistent: store.persistent });
  const hasToday = days.some((d) => d.date === localDate());
  if (!hasToday && navigator.onLine) void fetchToday(store).catch(() => ready({ fetching: false }));
}

let starting: Promise<void> | null = null;

/** Loads the library once (without waiting for today's fetch); resolves when the kept texts are ready. */
export function loadLibrary(): Promise<LibraryState> {
  started = true;
  starting ??= start().catch(() => ready({ failed: [] }));
  return starting.then(() => state);
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** The library, loading it (and today's texts, once per day) on first use. */
export function useLibrary(): LibraryState {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  useEffect(() => {
    if (!started) void loadLibrary();
  }, []);
  return s;
}

export async function refreshLibrary(): Promise<void> {
  if (state.status === "ready" && state.fetching) return;
  await fetchToday(await lesenStore()).catch(() => ready({ fetching: false }));
}

/** The text with this id, daily or own, and its own-text data. */
export function findText(s: LibraryState, id: string): { article: Article; own?: OwnText } | undefined {
  if (s.status !== "ready") return undefined;
  const own = s.own.find((o) => o.article.id === id);
  if (own) return { article: own.article, own };
  const article = s.articles.find((a) => a.id === id);
  return article ? { article } : undefined;
}

/** Every text of the library: own texts first, then the daily ones. */
export const allArticles = (s: Extract<LibraryState, { status: "ready" }>): Article[] => [
  ...s.own.map((o) => o.article),
  ...s.articles,
];

async function saveMine(next: UserText[]): Promise<void> {
  mine = next;
  mineBuilt = await userTexts(mine);
  ready();
  await (await lesenStore()).save(MY_TEXTS_KEY, mine);
}

/** Adds a text the learner imported or pasted; resolves with its id, or null when it has no readable text. */
export async function addUserText(input: { title: string; markdown: string; kind: UserText["kind"] }): Promise<
  string | null
> {
  const taken = new Set(state.status === "ready" ? allArticles(state).map((a) => a.id) : []);
  const text = newUserText(input, taken);
  const built = await userTexts([text]);
  if (built.length === 0) return null;
  await saveMine([text, ...mine]);
  return text.id;
}

/** Removes a text the learner added, with its highlights and its place in "Weiterlesen". */
export async function removeUserText(id: string): Promise<void> {
  await saveMine(mine.filter((t) => t.id !== id));
  const store = await lesenStore();
  const marks = await store.load(MARKS_KEY, MarksSchema);
  if (marks?.[id]) {
    const { [id]: _, ...rest } = marks;
    await store.save(MARKS_KEY, rest);
  }
  const recent = await store.load(RECENT_KEY, RecentSchema);
  if (recent?.some((r) => r.id === id))
    await store.save(
      RECENT_KEY,
      recent.filter((r) => r.id !== id),
    );
}

/** Marks an article as read and records the reading as a `lesen` event (no score: reading is not graded). */
export async function markRead(article: Article, durationMs: number, marked = 0): Promise<void> {
  if (state.status !== "ready" || state.readIds.has(article.id)) return;
  const event: LearningEvent = {
    id: createUuid(),
    ts: Date.now(),
    feature: "lesen",
    skill: "lesen",
    itemKey: article.id,
    level: article.level,
    outcome: { verdict: "correct", score: 1 },
    durationMs,
    meta: { kind: "read", words: article.wordCount, source: article.source.name, marked },
  };
  ready({ readIds: new Set([...state.readIds, article.id]) });
  await (await lesenStore()).markRead(article.id, event);
}

/** Test hook: forget everything loaded. */
export function resetLibrary(): void {
  state = { status: "loading" };
  days = [];
  bundled = [];
  mine = [];
  mineBuilt = [];
  started = false;
  starting = null;
}
