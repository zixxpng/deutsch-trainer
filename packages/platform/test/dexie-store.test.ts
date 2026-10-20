import type { CardState, LearnerState, Note } from "@dt/core";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { contractEvent as ev } from "../src/contract/index.js";
import { basicStateReducer, deriveState } from "../src/derive.js";
import { SCHEMA, type SchemaStep } from "../src/storage/db.js";
import { DexieProgressStore, STATE_CACHE_KEY, type StateCache } from "../src/storage/dexie-store.js";
import { fakeIdb, openTestStore } from "./helpers.js";

const cacheRow = async (s: DexieProgressStore) =>
  (await s.db.meta.get(STATE_CACHE_KEY))?.value as StateCache | undefined;

const card = (over: Partial<CardState> = {}): CardState => ({
  due: 1000,
  stability: 1,
  difficulty: 5,
  elapsedDays: 0,
  scheduledDays: 1,
  reps: 1,
  lapses: 0,
  state: "learning",
  last: 500,
  ...over,
});

const note = (id: string, deckId = "deck-1"): Note => ({
  id,
  deckId,
  fields: { lemma: "Tisch", article: "der" },
  templates: ["article", "vocab-de-meaning"],
  tags: [],
  source: { kind: "user", license: "user-owned" },
});

describe("DexieProgressStore derived-state cache", () => {
  it("starts a cache on the first append and extends it with later events", async () => {
    const store = await openTestStore();
    await store.append([ev(1), ev(2)]);
    expect((await cacheRow(store))?.count).toBe(2);
    await store.append(ev(3));
    const cache = await cacheRow(store);
    expect(cache?.count).toBe(3);
    expect(cache?.last).toEqual({ ts: ev(3).ts, id: ev(3).id });
    expect(await store.state()).toEqual(deriveState([ev(1), ev(2), ev(3)]));
  });

  it("drops the cache when older events arrive and rebuilds it once on the next read", async () => {
    const store = await openTestStore();
    await store.append([ev(5), ev(6)]);
    await store.append(ev(1));
    expect(await cacheRow(store)).toBeUndefined();
    const s = await store.state();
    expect(s.skills.grammatik.n).toBe(3);
    expect((await cacheRow(store))?.count).toBe(3);
  });

  it("recomputes when the reducer version changes (learner model updates)", async () => {
    const idb = fakeIdb();
    const v1 = await openTestStore({}, idb, "reducer");
    await v1.append([ev(1), ev(2)]);
    v1.close();

    const counting = {
      version: "counting-2",
      initial: basicStateReducer.initial,
      apply(s: LearnerState) {
        s.streak.days += 1;
        return s;
      },
    };
    const v2 = await openTestStore({ reducer: counting }, idb, "reducer");
    expect((await v2.state()).streak.days).toBe(2);
    expect((await cacheRow(v2))?.reducerVersion).toBe("counting-2");
  });

  // 12k events through fake-indexeddb take a few seconds; the 5 s default is too tight on a busy CI runner.
  it("rebuilds across several pages in log order", { timeout: 60_000 }, async () => {
    const store = await openTestStore();
    const events = Array.from({ length: 12_345 }, (_, i) => ev(12_345 - i, { topicId: `t${i % 7}` }));
    await store.db.events.bulkAdd(events);
    const order: number[] = [];
    const tracking = {
      version: "tracking",
      initial: basicStateReducer.initial,
      apply(s: LearnerState, e: { ts: number }) {
        order.push(e.ts);
        return s;
      },
    };
    const tracked = new DexieProgressStore(store.db, { reducer: tracking });
    await tracked.rebuildState();
    expect(order).toHaveLength(12_345);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("returns state copies that can't change the cache", async () => {
    const store = await openTestStore();
    await store.append(ev(1));
    const s = await store.state();
    s.skills.grammatik.n = 99;
    expect((await store.state()).skills.grammatik.n).toBe(1);
  });

  it("notifies subscribers once per append that added events, not for known ids", async () => {
    const store = await openTestStore();
    const seen: number[] = [];
    store.subscribe((s) => seen.push(s.skills.grammatik.n));
    await store.append([ev(1), ev(1)]);
    await store.append(ev(1));
    await store.append(ev(0));
    expect(seen).toEqual([1, 2]);
  });

  it("filters itemKey together with feature and since", async () => {
    const store = await openTestStore();
    await store.append([ev(1), ev(2, { feature: "karteikarten", itemKey: "item-1" }), ev(3, { itemKey: "item-1" })]);
    expect((await store.query({ itemKey: "item-1", feature: "ueben" })).map((e) => e.id)).toEqual([ev(1).id, ev(3).id]);
    expect((await store.query({ itemKey: "item-1", since: ev(2).ts, limit: 1 })).map((e) => e.id)).toEqual([ev(3).id]);
  });

  it("knows the first activity and the event count", async () => {
    const store = await openTestStore();
    expect(await store.firstEventAt()).toBeNull();
    await store.append([ev(4), ev(2)]);
    expect(await store.firstEventAt()).toBe(ev(2).ts);
    expect(await store.count()).toBe(2);
  });

  it("clearLearnerData empties progress, cards, settings and history and tells subscribers", async () => {
    const store = await openTestStore();
    await store.append(ev(1));
    await store.cards.putNotes([note("n1")]);
    await store.settings.set("level", "B1");
    await store.history.markArticleRead("a1");
    const seen: number[] = [];
    store.subscribe((s) => seen.push(s.skills.grammatik.n));
    await store.clearLearnerData();
    expect(await store.query({})).toEqual([]);
    expect(await store.cards.notes()).toEqual([]);
    expect(await store.settings.all()).toEqual({});
    expect(await store.history.articlesRead()).toEqual([]);
    expect(seen).toEqual([0]);
  });
});

describe("schema versions and migrations", () => {
  it("opens an existing database with the current schema and keeps the data", async () => {
    const idb = fakeIdb();
    const first = await openTestStore({}, idb, "keep");
    await first.append(ev(1));
    first.close();
    const again = await openTestStore({}, idb, "keep");
    expect(await again.query({})).toHaveLength(1);
    expect(again.db.verno).toBe(SCHEMA.at(-1)?.version);
  });

  it("runs the upgrade of a newer step on an older database", async () => {
    const idb = fakeIdb();
    const old = await openTestStore({}, idb, "migrate");
    await old.settings.set("level", "b1");
    old.close();

    const next: SchemaStep = {
      version: 2,
      stores: { settings: "&key, value" },
      async upgrade(tx) {
        await tx
          .table("settings")
          .toCollection()
          .modify((row: { key: string; value: unknown }) => {
            if (row.key === "level" && typeof row.value === "string") row.value = row.value.toUpperCase();
          });
      },
    };
    const migrated = await DexieProgressStore.open("migrate", { ...idb, schema: [...SCHEMA, next] });
    expect(migrated.db.verno).toBe(2);
    expect(await migrated.settings.get("level")).toBe("B1");
    expect(await migrated.db.settings.where("value").equals("B1").count()).toBe(1);
  });
});

describe("repositories", () => {
  it("cards: notes by deck, states, due count and removal with their card states", async () => {
    const store = await openTestStore();
    await store.cards.putNotes([note("n1"), note("n2", "deck-2")]);
    await store.cards.putStates({
      "n1:article": card({ due: 100 }),
      "n1:vocab-de-meaning": card({ due: 5000 }),
      "n2:article": card({ due: 200 }),
    });
    expect((await store.cards.notes("deck-2")).map((n) => n.id)).toEqual(["n2"]);
    expect(await store.cards.dueCount(1000)).toBe(2);
    expect(await store.cards.state("n1:article")).toEqual(card({ due: 100 }));
    await store.cards.removeNotes(["n1"]);
    expect(Object.keys(await store.cards.states())).toEqual(["n2:article"]);
    expect((await store.cards.notes()).map((n) => n.id)).toEqual(["n2"]);
  });

  it("settings: get, set, remove, and a schema guards values from older versions", async () => {
    const store = await openTestStore();
    await store.settings.set("minutes", "viele");
    expect(await store.settings.get("minutes")).toBe("viele");
    expect(await store.settings.get("minutes", z.number())).toBeUndefined();
    await store.settings.set("minutes", 15);
    expect(await store.settings.get("minutes", z.number())).toBe(15);
    await store.settings.remove("minutes");
    expect(await store.settings.get("minutes")).toBeUndefined();
  });

  it("content cache: expiry, schema check, purge and clear by kind", async () => {
    let now = 1_000;
    const store = await openTestStore({ now: () => now });
    await store.cache.put("feed:2026-10-19", { articles: [] }, { kind: "feed", ttlMs: 500 });
    await store.cache.put("models:ollama", ["llama"], { kind: "models" });
    expect(await store.cache.get("feed:2026-10-19")).toEqual({ articles: [] });
    expect(await store.cache.get("models:ollama", z.array(z.number()))).toBeUndefined();
    now = 1_600;
    expect(await store.cache.get("feed:2026-10-19")).toBeUndefined();
    expect(await store.cache.purgeExpired()).toBe(1);
    expect(await store.cache.get("models:ollama")).toEqual(["llama"]);
    await store.cache.clear("models");
    expect(await store.cache.get("models:ollama")).toBeUndefined();
  });

  it("history: one listening rating per video and day, read articles, scenarios", async () => {
    const store = await openTestStore();
    const fb = {
      videoId: "v1",
      date: "2026-10-18",
      comprehension: 3 as const,
      difficulty: "passt" as const,
      minutes: 8,
    };
    await store.history.addListening(fb);
    await store.history.addListening({ ...fb, comprehension: 4 });
    await store.history.addListening({ ...fb, date: "2026-10-17" });
    expect((await store.history.listening()).map((l) => [l.date, l.comprehension])).toEqual([
      ["2026-10-17", 3],
      ["2026-10-18", 4],
    ]);
    await store.history.markArticleRead("a1");
    await store.history.markArticleRead("a1");
    expect(await store.history.articlesRead()).toEqual(["a1"]);
    await store.history.setScenario("arzt", { done: 2 });
    expect(await store.history.scenarios()).toEqual({ arzt: { done: 2 } });
  });
});
