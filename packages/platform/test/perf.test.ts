import type { FeatureId, LearningEvent, Skill } from "@dt/core";
import { createRng } from "@dt/core";
import { describe, expect, it } from "vitest";
import { DexieProgressStore } from "../src/storage/dexie-store.js";
import { fakeIdb } from "./helpers.js";

/**
 * Acceptance 9.1: with 100,000 events, loading the data for the Heute screen stays fast because the derived state is
 * cached. Measured in Node on fake-indexeddb (slower than a browser's IndexedDB for bulk reads, comparable for single
 * gets); the phone measurement happens with the Heute screen (WS-10) in the browser.
 */
const N = 100_000;
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 9, 19, 12);
const FEATURES: [FeatureId, Skill][] = [
  ["ueben", "grammatik"],
  ["karteikarten", "wortschatz"],
  ["lesen", "lesen"],
  ["hoeren", "hoeren"],
  ["sprechen", "sprechen"],
];

function makeEvents(n: number): LearningEvent[] {
  const rng = createRng("perf-100k");
  const start = NOW - 365 * DAY;
  const events: LearningEvent[] = [];
  for (let i = 0; i < n; i++) {
    const [feature, skill] = rng.pick(FEATURES);
    events.push({
      id: `0190a000-0000-7000-8000-${i.toString(16).padStart(12, "0")}`,
      ts: start + Math.floor((i / n) * 365 * DAY),
      feature,
      skill,
      topicId: `topic-${rng.int(300)}`,
      itemKey: `item-${rng.int(5000)}`,
      outcome: { verdict: rng.next() < 0.7 ? "correct" : "wrong", score: rng.next(), errors: ["GENUS"] },
      durationMs: 1000 + rng.int(20_000),
    });
  }
  return events;
}

const ms = (t0: number) => Math.round((performance.now() - t0) * 10) / 10;

describe("DexieProgressStore performance (100,000 events)", () => {
  it("loads the Heute data from the derived-state cache in well under 500 ms", { timeout: 300_000 }, async () => {
    const idb = fakeIdb();
    const writer = await DexieProgressStore.open("perf", idb);
    const events = makeEvents(N);
    // Appending in batches keeps the cache current incrementally, as daily use does.
    const tInsert = performance.now();
    for (let i = 0; i < events.length; i += 10_000) await writer.append(events.slice(i, i + 10_000));
    const insertMs = ms(tInsert);
    writer.close();

    // App start: a new store instance on the existing database.
    const store = await DexieProgressStore.open("perf", idb);
    const startOfToday = Math.floor(NOW / DAY) * DAY;
    const tHeute = performance.now();
    const [state, today, recent, due] = await Promise.all([
      store.state(),
      store.query({ since: startOfToday }),
      store.query({ limit: 20 }),
      store.cards.dueCount(NOW),
    ]);
    const heuteMs = ms(tHeute);

    const tRebuild = performance.now();
    const rebuilt = await store.rebuildState();
    const rebuildMs = ms(tRebuild);

    console.info(
      `[perf] ${N} events: insert ${insertMs} ms, Heute load (cached state + today's events + last 20) ${heuteMs} ms, ` +
        `full rebuild without cache ${rebuildMs} ms`,
    );

    expect(Object.values(state.skills).reduce((sum, s) => sum + s.n, 0)).toBe(N);
    expect(rebuilt).toEqual(state);
    expect(recent).toHaveLength(20);
    expect(today.length).toBeGreaterThan(0);
    expect(due).toBe(0);
    expect(heuteMs).toBeLessThan(500);
    store.close();
  });
});
