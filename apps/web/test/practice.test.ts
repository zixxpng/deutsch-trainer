// The practice runtime (features/ueben/data): settings validation, the defaults matching @dt/content, and progress
// rebuilt from the stored log after a "reload" (a second runtime on the same storage).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DEFAULT_KASUS_SETTINGS as CONTENT_DEFAULTS, type TopicsChunk, type VocabChunk } from "@dt/content";
import { clockAt } from "@dt/engine";
import { describe, expect, it } from "vitest";
import * as kit from "../src/features/ueben/data/kit.js";
import {
  DEFAULT_KASUS_SETTINGS,
  DEFAULT_SETTINGS,
  createPractice,
  parseLast,
  parseSettings,
} from "../src/features/ueben/data/practice.js";
import { memoryStorage } from "../src/features/ueben/data/storage.js";

const pub = resolve(import.meta.dirname, "../public/content");
const manifest = JSON.parse(readFileSync(`${pub}/manifest.json`, "utf8")) as {
  chunks: Record<string, { file: string }>;
};
const chunk = <T>(id: string): T => JSON.parse(readFileSync(`${pub}/${manifest.chunks[id]?.file}`, "utf8")) as T;
const topics = chunk<TopicsChunk>("topics");
const vocabulary = [...chunk<VocabChunk>("vocab/B2").entries, ...chunk<VocabChunk>("vocab/C1").entries];

async function open(storage = memoryStorage()) {
  const [events, settings, decks, seen, last] = await Promise.all([
    storage.events(),
    storage.getSetting("ueben.settings"),
    storage.getSetting("ueben.decks"),
    storage.getSetting("ueben.seen"),
    storage.getSetting("ueben.last"),
  ]);
  return createPractice({ kit, topics, vocabulary, storage, events, settings, decks, seen, last });
}

describe("practice settings", () => {
  it("keeps the legacy Kasus defaults of @dt/content", () => {
    expect(DEFAULT_KASUS_SETTINGS).toEqual(CONTENT_DEFAULTS);
  });

  it("falls back per field on invalid stored values", () => {
    expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ speak: "ja", kmode: "case", hubTier: "X" })).toEqual({ ...DEFAULT_SETTINGS, kmode: "case" });
    expect(parseLast({ topicId: "komp", ts: 1 })).toEqual({ topicId: "komp", ts: 1 });
    expect(parseLast({ topicId: 3 })).toBeNull();
  });
});

describe("practice runtime", () => {
  it("rebuilds ratings, seen keys and decks from storage", async () => {
    const storage = memoryStorage();
    const p = await open(storage);
    const engine = p.engine();
    const rng = p.rng();
    const clock = clockAt(Date.now());
    let session = engine.openSession({ kind: "topic", topicId: "komp" }, p.state(), clock);
    for (let i = 0; i < 5; i++) {
      const step = engine.selectNext(session, p.state(), rng, clock);
      if (step.type !== "item") throw new Error("expected an item");
      const a = engine.answer(step.session, step.state, step.pick, { verdict: i % 2 ? "wrong" : "correct" }, clock);
      await p.commit(a.event, a.state);
      session = a.session;
    }
    await p.updateSettings({ kmode: "spot", speak: true });
    await p.setLast({ topicId: "komp" });

    const again = await open(storage);
    expect(again.state().ratings).toEqual(p.state().ratings);
    expect(again.state().ratings.komp?.n).toBe(5);
    expect(again.state().seen.komp).toEqual(p.state().seen.komp);
    expect(again.set.decks.toJSON()).toEqual(p.set.decks.toJSON());
    expect(again.settings().kmode).toBe("spot");
    expect(again.last()?.topicId).toBe("komp");
    expect(again.events()).toHaveLength(5);
  });

  it("rebuilds the engine when the Kasus settings change", async () => {
    const p = await open();
    const before = p.engine();
    await p.updateSettings({ showCase: false });
    expect(p.engine()).toBe(before);
    await p.updateSettings({ kasus: { ...DEFAULT_KASUS_SETTINGS, traps: true } });
    expect(p.engine()).not.toBe(before);
    let calls = 0;
    const off = p.subscribe(() => calls++);
    await p.updateSettings({ hubTier: "B2" });
    off();
    expect(calls).toBe(1);
  });
});
