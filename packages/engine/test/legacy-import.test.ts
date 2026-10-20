// Acceptance for task 2.7 on a synthetic backup: a simulated learner uses the legacy app (vm) for a month, the legacy
// code writes its backup text and localStorage, and the import must reproduce mastery per topic within ±2 percentage
// points of the legacy mastery computation (here: exactly). The owner's real backup is still pending (README).

import { readFileSync } from "node:fs";
import { LearningEventSchema, createRng } from "@dt/core";
import { beforeAll, describe, expect, it } from "vitest";
import { clockAt } from "../src/clock.js";
import { replay } from "../src/events.js";
import { type LegacyImportResult, importLegacyProgress, seedToCardState } from "../src/legacy-import/convert.js";
import { LegacyImportError, parseLegacyProgress } from "../src/legacy-import/parse.js";
import { chapterProgress, topicScore } from "../src/progress.js";
import { leitnerScheduler } from "../src/review.js";
import { mastery } from "../src/state.js";
import { TopicIndex } from "../src/topics.js";
import { type LegacyEngine, loadLegacyEngine } from "./legacy/harness.js";
import { PORT_INPUT, Twin, loadChapters } from "./legacy/twin.js";
import { DAY } from "./util.js";

const topics = PORT_INPUT.topics;
const index = new TopicIndex(topics);
const chapters = loadChapters();
const ids = topics.filter((t) => !t.hidden).map((t) => t.id);
const PP = 0.02;

/** A month of legacy use, plus reading, scenarios, favourites, Redemittel cards and exams. */
function simulate(seed: string): Twin {
  const plan = createRng(`plan:${seed}`);
  const t = new Twin(`backup:${seed}`);
  t.open({ kind: "placement" });
  for (let i = 0; i < 18; i++) {
    t.next();
    t.answer();
  }
  t.next();
  for (let day = 0; day < 30; day++) {
    const kind = plan.int(4);
    if (kind === 0) t.open({ kind: "review" });
    else if (kind === 1) t.open({ kind: "mix" });
    else t.open({ kind: "topic", topicId: plan.pick(ids) });
    for (let r = 0; r < 2; r++) {
      const end = t.playRound();
      if (end !== "summary") break;
      t.nextRound();
    }
    t.advance(DAY);
  }
  const l = t.legacy;
  l.close();
  l.read("B2-1", 0, [true, true, false, true]);
  l.read("C1-3", 1, [true, true, true]);
  l.scenario("g1", "dialog", "B2");
  l.scenario("b2-01-s1", "text");
  l.draft("b2-01-s1", "Liebe Frau Kaya, ich schreibe Ihnen, weil …");
  for (const i of [3, 17, 40]) l.star(i);
  for (let i = 0; i < 6; i++) l.chunks(i % 3 !== 0);
  l.exam("kt4-b2-hist", 85, "B2");
  t.advance(DAY);
  l.exam("kt5-c1-hist", 62, "C1");
  l.exam("kt-exam-hist", 91, "B2");
  return t;
}

let twin: Twin;
let backup: string;
let dump: Record<string, string>;
let fromBackup: LegacyImportResult;
let fromDump: LegacyImportResult;
let reloaded: LegacyEngine;

beforeAll(() => {
  twin = simulate("owner-like");
  backup = twin.legacy.backup();
  dump = twin.legacy.storage();
  const opts = { topics, clock: twin.clock(), scenarios: [{ id: "b2-01-s1", type: "text" }], newId: counter() };
  fromBackup = importLegacyProgress(backup, opts);
  fromDump = importLegacyProgress(JSON.stringify(dump), { ...opts, newId: counter() });
  // the legacy app opened again on the restored data: the reference for "legacy mastery"
  reloaded = loadLegacyEngine(dump, twin.now);
  reloaded.setRandom(() => 0.5);
});

function counter(): () => string {
  let i = 0;
  return () => `imp-${i++}`;
}

describe("synthetic backup written by the legacy app", () => {
  it("is the legacy backup text with every kt key", () => {
    const data = JSON.parse(backup);
    expect(data.app).toBe("deutsch-trainer");
    expect(Object.keys(data.keys).sort()).toEqual(
      Object.keys(dump)
        .filter((k) => k.startsWith("kt"))
        .sort(),
    );
    expect(Object.keys(dump)).toEqual(expect.arrayContaining(["kt3-stats", "kt6-rating", "kt6-items", "kt6-place"]));
    expect(fromBackup.format).toBe("backup");
    expect(fromDump.format).toBe("keys");
  });

  it("reproduces mastery per topic within ±2 percentage points (exactly, in fact)", () => {
    let practised = 0;
    for (const id of reloaded.topics()) {
      const legacy = reloaded.mastery(id);
      const port = mastery(fromBackup.engine, index, id);
      expect(Math.abs(port - legacy), id).toBeLessThanOrEqual(PP);
      expect(port, id).toBe(legacy);
      if (fromBackup.engine.ratings[id]) practised++;
    }
    expect(practised).toBeGreaterThan(10);
  });

  it("reproduces chapter progress, topic scores and the due items", () => {
    const S = JSON.parse(dump["kt3-stats"] as string);
    const byKey = new Map(chapters.map((c) => [c.id, c]));
    for (const c of reloaded.chapters()) {
      const ch = byKey.get(c.key);
      if (!ch) throw new Error(c.key);
      expect(Math.abs(chapterProgress(fromBackup.engine, index, ch, S.topics) - c.p), c.key).toBeLessThanOrEqual(PP);
    }
    for (const id of reloaded.topics()) expect(topicScore(fromBackup.engine, index, id), id).toBe(reloaded.tScore(id));
    const legacyDue = reloaded.dueKeys(null);
    expect(legacyDue.length).toBeGreaterThan(0);
    const engine = twin.engine;
    expect(engine.dueKeys(fromBackup.engine, twin.clock())).toEqual(legacyDue);
  });

  it("restores the state the port computed live (ratings, item memory, placement, seen)", () => {
    const strip = (r: Record<string, { r: number; n: number }>) =>
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { r: v.r, n: v.n }]));
    expect(strip(fromBackup.engine.ratings)).toEqual(strip(twin.state.ratings));
    const items = (s: typeof twin.state) =>
      Object.fromEntries(
        Object.entries(s.items).map(([k, e]) => [k, { ...e, snapshot: e.snapshot ? e.snapshot.key : null }]),
      );
    expect(items(fromBackup.engine)).toEqual(items(twin.state));
    expect(fromBackup.engine.placement).toEqual(twin.state.placement);
    expect(fromBackup.engine.seen).toEqual(twin.state.seen);
  });

  it("backup text and key dump give the same result", () => {
    expect(fromDump.events).toEqual(fromBackup.events);
    expect(fromDump.engine).toEqual(fromBackup.engine);
  });

  it("events are valid, marked as imported, and replay to the engine state", () => {
    for (const e of fromBackup.events) {
      expect(LearningEventSchema.safeParse(e).success, e.id).toBe(true);
      expect(e.meta?.source).toBe("legacy-import");
    }
    const replayed = replay(fromBackup.events, { topics: index, scheduler: leitnerScheduler });
    expect({ ...replayed, seen: fromBackup.engine.seen }).toEqual(fromBackup.engine);
    const kinds = new Set(fromBackup.events.map((e) => e.meta?.engine));
    expect([...kinds].sort()).toEqual(["exam", "item", "placement", "rating", "reading", "scenario", "summary"]);
  });

  it("hands the Leitner entries to WS-07 as SRS seeds", () => {
    const IT = JSON.parse(dump["kt6-items"] as string);
    expect(fromBackup.srsSeeds.map((s) => s.key)).toEqual(Object.keys(IT));
    for (const s of fromBackup.srsSeeds) {
      const e = IT[s.key];
      expect([s.box, s.reviews, s.lapses, s.adj, s.topicId]).toEqual([e.b, e.n, e.w, e.adj, e.tp]);
      expect(s.bank).toEqual(e.bk ? { id: e.bk, index: e.bi } : null);
      expect(!!s.snapshot).toBe(!!e.s);
      const card = seedToCardState(s);
      expect(card.scheduledDays).toBe(s.intervalDays);
      expect(card.due).toBe(s.due);
    }
  });

  it("keeps statistics, streak, error profile, placement level, reading, scenarios, favourites and exams", () => {
    const r = fromBackup;
    const S = JSON.parse(dump["kt3-stats"] as string);
    expect(r.stats?.n).toBe(S.n);
    expect(r.stats?.topics).toEqual(S.topics);
    expect(r.learner.streak.days).toBeGreaterThan(0);
    expect(r.learner.errorProfile["ENDUNG.ARTIKEL"] ?? 0).toBe(S.err.Artikel ?? 0);
    expect(r.learner.placement?.level).toMatch(/^(B1|B2|C1)$/);
    expect(r.reading).toEqual({
      "B2-1-0": { correct: 3, total: 4, day: expect.any(String) },
      "C1-3-1": { correct: 3, total: 3, day: expect.any(String) },
    });
    expect(r.scenarios.done.g1).toEqual({ count: 1, lastDay: expect.any(String), level: "B2" });
    expect(r.scenarios.drafts["b2-01-s1"]).toContain("Frau Kaya");
    expect(r.scenarios.levelHistory).toHaveLength(1);
    expect(r.favourites).toEqual([3, 17, 40]);
    expect(r.exams.b2?.[0]).toEqual({ date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), score: 85, level: "B2" });
    expect(Object.keys(r.exams).sort()).toEqual(["b2", "c1", "k"]);
    const scenarioEvents = r.events.filter((e) => e.meta?.engine === "scenario");
    expect(scenarioEvents.map((e) => e.skill).sort()).toEqual(["schreiben", "sprechen"]);
    const summaries = r.events.filter((e) => e.meta?.engine === "summary");
    expect(summaries.find((e) => e.topicId === "chunks")?.meta).toMatchObject({ correct: 4, total: 6 });
    expect(r.settings.kasus.mode).toBe("auto");
    expect(r.decks).toEqual(JSON.parse(dump["kt4-decks"] as string));
    expect(r.ignoredKeys).toContain("kt6-plan");
    expect(r.warnings).toEqual([]);
    expect(r.derivedRatings).toEqual([]);
  });
});

describe("older backups without kt6 ratings (statistics only)", () => {
  it("derive ratings that reproduce the legacy topic score within ±2 percentage points", () => {
    const old = Object.fromEntries(
      Object.entries(dump).filter(([k]) => !["kt6-rating", "kt6-items", "kt6-place"].includes(k)),
    );
    const legacy = loadLegacyEngine(old, twin.now);
    const r = importLegacyProgress(JSON.stringify(old), { topics, clock: twin.clock() });
    expect(r.derivedRatings.length).toBeGreaterThan(5);
    const S = JSON.parse(old["kt3-stats"] as string);
    for (const id of legacy.topics()) {
      expect(Math.abs(topicScore(r.engine, index, id) - legacy.tScore(id)), id).toBeLessThanOrEqual(PP);
    }
    for (const c of legacy.chapters()) {
      const ch = chapters.find((x) => x.id === c.key);
      if (ch) expect(Math.abs(chapterProgress(r.engine, index, ch) - c.p), c.key).toBeLessThanOrEqual(PP);
    }
    for (const id of r.derivedRatings) {
      const [ok, n] = S.topics[id];
      expect(Math.abs(mastery(r.engine, index, id) - ok / n), id).toBeLessThanOrEqual(PP);
    }
  });
});

describe("other inputs", () => {
  it("reads the claude.ai artifact's sync document", () => {
    const get = (k: string) => dump[k] ?? "null";
    const doc = {
      v: 1,
      at: twin.now,
      stats: get("kt3-stats"),
      settings: get("kt3-settings"),
      stars: get("kt4-stars"),
      hist: JSON.stringify({ "kt4-b2-hist": JSON.parse(get("kt4-b2-hist")) }),
      adapt: JSON.stringify({
        rt: JSON.parse(get("kt6-rating")),
        pl: JSON.parse(get("kt6-place")),
        pr: JSON.parse(get("kt6-place-res")),
        it: JSON.parse(get("kt6-items")),
      }),
      extra: JSON.stringify({
        sz: { done: JSON.parse(get("kt6-sz")).done, lv: [] },
        read: JSON.parse(get("kt6-read")),
      }),
    };
    const r = importLegacyProgress(JSON.stringify(doc), { topics, clock: twin.clock() });
    expect(r.format).toBe("sync");
    expect(r.engine.ratings).toEqual(fromBackup.engine.ratings);
    expect(Object.keys(r.engine.items)).toEqual(Object.keys(fromBackup.engine.items));
    expect(r.exams.b2).toEqual(fromBackup.exams.b2);
    expect(r.createdAt).toBe(new Date(twin.now).toISOString());
  });

  it("accepts hand-made dumps with parsed values and reports unknown topics", () => {
    const r = importLegacyProgress(
      JSON.stringify({
        "kt6-rating": { konj2: { r: 1200, n: 12 }, gone: { r: 1000, n: 3 } },
        "kt6-items": {
          "k2b#1": { tp: "konj2", b: 2, n: 3, w: 1, adj: 10, last: 20000, due: 20003, bk: "k2b", bi: 1 },
          "x#1": { tp: "gone", b: 0, n: 1, w: 1, adj: 30, due: 1 },
        },
        "kt-sync-at": 123,
      }),
      { topics, clock: clockAt(Date.UTC(2026, 9, 20)) },
    );
    expect(r.engine.ratings.konj2?.r).toBe(1200);
    expect(r.engine.items["k2b#1"]?.bank).toEqual({ id: "k2b", index: 1 });
    expect(r.warnings).toHaveLength(2);
    expect(r.ignoredKeys).toEqual(["kt-sync-at"]);
    expect(r.learner.streak).toEqual({ days: 0, lastDay: "", freezes: 0 });
  });

  it("converts snapshots of wrongly answered generated items into exercises", () => {
    const r = importLegacyProgress(
      JSON.stringify({
        "kt6-items": {
          tr3: {
            tp: "trenn",
            b: 0,
            n: 1,
            w: 1,
            adj: 30,
            last: 20000,
            due: 20000,
            s: {
              t: "mc",
              q: "Ergänze.",
              s: "Er ___ an.",
              o: ["ruft", "rief", "rufe", "rufen"],
              a: "ruft",
              ex: "Präsens",
            },
          },
          tl1: {
            tp: "ns",
            b: 1,
            n: 2,
            w: 1,
            adj: 20,
            last: 20000,
            due: 20001,
            s: {
              t: "tl",
              q: "Bau den Satz.",
              pre: "Ich weiß,",
              post: ".",
              tiles: ["dass", "er", "kommt"],
              decoy: [],
              ex: "Verb am Ende",
            },
          },
          bad: { tp: "ns", b: 0, n: 1, w: 1, adj: 30, due: 20000, s: { t: "mc", q: "", s: "", o: [], a: "", ex: "" } },
        },
      }),
      { topics, clock: clockAt(Date.UTC(2026, 9, 20)) },
    );
    expect(r.engine.items.tr3?.snapshot?.kind).toBe("gap");
    expect(r.engine.items.tl1?.snapshot?.kind).toBe("tiles");
    expect(r.srsSeeds.find((s) => s.key === "tl1")?.snapshot?.kind).toBe("tiles");
    expect(r.engine.items.bad?.snapshot).toBeUndefined();
    expect(r.warnings.some((w) => w.includes("bad"))).toBe(true);
  });
});

describe("malformed input is rejected with a German message", () => {
  const reject = (text: string) => {
    try {
      parseLegacyProgress(text);
    } catch (e) {
      expect(e).toBeInstanceOf(LegacyImportError);
      return { code: (e as LegacyImportError).code, message: (e as Error).message };
    }
    throw new Error("accepted");
  };
  it.each([
    ["not JSON", "Sicherung: bitte einfügen", "not-json", "kein gültiger Sicherungstext"],
    ["a JSON array", "[1,2]", "not-json", "kein gültiger Sicherungstext"],
    ["another app", JSON.stringify({ app: "anki", keys: {} }), "not-ours", "stammt nicht aus dem Deutsch-Trainer"],
    ["an unrelated object", JSON.stringify({ hello: 1 }), "not-ours", "stammt nicht aus dem Deutsch-Trainer"],
    [
      "a new-version backup",
      JSON.stringify({ app: "deutsch-trainer", version: 2, events: [] }),
      "new-format",
      "neuen Version",
    ],
    [
      "a backup without progress",
      JSON.stringify({ app: "deutsch-trainer", v: 1, keys: { "kt6-plan": "{}" } }),
      "empty",
      "kein Lernstand",
    ],
    [
      "an unreadable value",
      JSON.stringify({ app: "deutsch-trainer", v: 1, keys: { "kt6-rating": "{oops" } }),
      "malformed-key",
      "„kt6-rating“ lässt sich nicht lesen",
    ],
    [
      "a wrongly shaped value",
      JSON.stringify({
        app: "deutsch-trainer",
        v: 1,
        keys: { "kt6-items": JSON.stringify({ a: { tp: "x", b: 9, due: 1 } }) },
      }),
      "malformed-key",
      "„kt6-items“ hat ein unerwartetes Format (bei „a.b“)",
    ],
  ])("%s", (_name, text, code, message) => {
    const r = reject(text);
    expect(r.code).toBe(code);
    expect(r.message).toContain(message);
  });

  it("treats legacy null values as absent", () => {
    const r = parseLegacyProgress(
      JSON.stringify({
        app: "deutsch-trainer",
        v: 1,
        keys: { "kt6-place": "null", "kt3-stats": JSON.stringify({ n: 1, ok: 1, topics: {} }) },
      }),
    );
    expect(Object.keys(r.values)).toEqual(["kt3-stats"]);
  });
});

// The owner's real backup: never committed. Run locally with
//   LEGACY_BACKUP=/path/to/backup.txt pnpm --filter @dt/engine exec vitest run test/legacy-import.test.ts
const realBackup = process.env.LEGACY_BACKUP;
describe.skipIf(!realBackup)("the owner's real backup (local only)", () => {
  it("reproduces mastery per topic within ±2 percentage points", () => {
    const text = readFileSync(realBackup as string, "utf8");
    const keys = JSON.parse(text).keys as Record<string, string>;
    const now = Date.now();
    const legacy = loadLegacyEngine(keys, now);
    legacy.setRandom(() => 0.5);
    const r = importLegacyProgress(text, { topics, clock: clockAt(now) });
    const off = legacy
      .topics()
      .map((id) => [id, legacy.mastery(id), mastery(r.engine, index, id)] as const)
      .filter(([, a, b]) => Math.abs(a - b) > PP);
    expect(off).toEqual([]);
    expect(r.warnings).toEqual([]);
  });
});
