import type { ProgressStore } from "@dt/core";
import { describe, expect, it } from "vitest";
import { contractEvent as ev } from "./events.js";

/**
 * Behaviour every ProgressStore must have (MemoryProgressStore now, DexieProgressStore in WS-09).
 * `create` must return an empty store.
 */
export function describeProgressStoreContract(
  name: string,
  create: () => ProgressStore | Promise<ProgressStore>,
): void {
  describe(`ProgressStore contract: ${name}`, () => {
    it("starts empty with a version 1 state", async () => {
      const store = await create();
      expect(await store.query({})).toEqual([]);
      expect((await store.state()).version).toBe(1);
    });

    it("appends single events and arrays", async () => {
      const store = await create();
      await store.append(ev(1));
      await store.append([ev(2), ev(3)]);
      expect((await store.query({})).map((e) => e.id)).toEqual([ev(1).id, ev(2).id, ev(3).id]);
    });

    it("returns events in ascending time order, whatever the append order", async () => {
      const store = await create();
      await store.append([ev(3), ev(1)]);
      await store.append(ev(2));
      expect((await store.query({})).map((e) => e.ts)).toEqual([ev(1).ts, ev(2).ts, ev(3).ts]);
    });

    it("treats events as a set by id (appending a known id is a no-op)", async () => {
      const store = await create();
      await store.append([ev(1), ev(2)]);
      await store.append([ev(2), ev(1), ev(3)]);
      expect(await store.query({})).toHaveLength(3);
    });

    it("filters by since (inclusive), feature and itemKey", async () => {
      const store = await create();
      await store.append([ev(1), ev(2, { feature: "karteikarten", skill: "wortschatz" }), ev(3)]);
      expect((await store.query({ since: ev(2).ts })).map((e) => e.id)).toEqual([ev(2).id, ev(3).id]);
      expect((await store.query({ feature: "karteikarten" })).map((e) => e.id)).toEqual([ev(2).id]);
      expect((await store.query({ itemKey: "item-3" })).map((e) => e.id)).toEqual([ev(3).id]);
      expect(await store.query({ feature: "karteikarten", since: ev(3).ts })).toEqual([]);
    });

    it("limit returns the most recent events, still in ascending order", async () => {
      const store = await create();
      await store.append([ev(1), ev(2), ev(3), ev(4)]);
      expect((await store.query({ limit: 2 })).map((e) => e.id)).toEqual([ev(3).id, ev(4).id]);
    });

    it("returns copies that callers cannot use to change the log", async () => {
      const store = await create();
      await store.append(ev(1));
      const first = await store.query({});
      first.pop();
      expect(await store.query({})).toHaveLength(1);
    });

    it("derives state from the events", async () => {
      const store = await create();
      await store.append([ev(1), ev(2), ev(3, { skill: "wortschatz", topicId: "nomen" })]);
      const s = await store.state();
      expect(s.skills.grammatik.n).toBe(2);
      expect(s.skills.wortschatz.n).toBe(1);
      expect(s.ratings.passiv?.n).toBe(2);
      expect(s.errorProfile["VERB.PASSIV"]).toBeGreaterThan(0);
    });

    it("notifies subscribers after an append and stops after unsubscribe", async () => {
      const store = await create();
      const seen: number[] = [];
      const unsubscribe = store.subscribe((s) => seen.push(s.skills.grammatik.n));
      await store.append(ev(1));
      unsubscribe();
      await store.append(ev(2));
      expect(seen).toEqual([1]);
    });
  });
}
