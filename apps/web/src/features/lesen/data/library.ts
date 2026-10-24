// The learner's reading library: the kept days from the device, today's texts fetched once per day (and again on
// "Neue Texte laden"), and what has been read. One instance for the Lesen screens, so the hub, the reader and the
// exercises share what was loaded.

import { type Article, type LearningEvent, createUuid } from "@dt/core";
import { type DayResult, buildDay, mergeDays } from "@dt/daily";
import { useEffect, useSyncExternalStore } from "react";
import { type LesenStore, lesenStore, localDate } from "./store.js";

export type LibraryState =
  | { status: "loading" }
  | {
      status: "ready";
      articles: Article[];
      readIds: ReadonlySet<string>;
      /** Sources that failed on the last fetch. */
      failed: string[];
      /** A fetch is running. */
      fetching: boolean;
      persistent: boolean;
    };

let state: LibraryState = { status: "loading" };
let days: DayResult[] = [];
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
  const fresh = await buildDay(date, store.bridge, { exclude: known });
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
  days = await store.days();
  ready({ readIds: await store.readIds(), persistent: store.persistent });
  const hasToday = days.some((d) => d.date === localDate());
  if (!hasToday && navigator.onLine) await fetchToday(store);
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
    if (started) return;
    started = true;
    start().catch(() => ready({ failed: [] }));
  }, []);
  return s;
}

export async function refreshLibrary(): Promise<void> {
  if (state.status === "ready" && state.fetching) return;
  await fetchToday(await lesenStore()).catch(() => ready({ fetching: false }));
}

/** Marks an article as read and records the reading as a `lesen` event (no score: reading is not graded). */
export async function markRead(article: Article, durationMs: number): Promise<void> {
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
    meta: { kind: "read", words: article.wordCount, source: article.source.name },
  };
  ready({ readIds: new Set([...state.readIds, article.id]) });
  await (await lesenStore()).markRead(article.id, event);
}

/** Test hook: forget everything loaded. */
export function resetLibrary(): void {
  state = { status: "loading" };
  days = [];
  started = false;
}
