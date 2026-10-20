// Unit tests beyond parity: the event log rebuilds the state, answers map to events, the scheduler is replaceable,
// progress helpers and edge cases.

import { createGenerators } from "@dt/content";
import { type LearningEvent, LearningEventSchema, createRng } from "@dt/core";
import { describe, expect, it } from "vitest";
import { clockAt, dayKey, dayNumber, dayNumberOfKey } from "../src/clock.js";
import { type Session, bankOf, createEngine } from "../src/engine.js";
import { applyEvent, eventAnswer, replay } from "../src/events.js";
import { allowedModes, presentationOf } from "../src/modes.js";
import { masteryLabel, weakTopics } from "../src/progress.js";
import { type ReviewScheduler, leitnerScheduler } from "../src/review.js";
import { createItemSource } from "../src/source.js";
import { type EngineState, emptyEngineState, masteryOfRating, ratingForMastery } from "../src/state.js";
import { TopicIndex, tierOf } from "../src/topics.js";
import { PORT_INPUT, Twin, makePort } from "./legacy/twin.js";
import { DAY } from "./util.js";

const topics = PORT_INPUT.topics;
const index = new TopicIndex(topics);

describe("event log", () => {
  it("replaying the answers of a month rebuilds the live engine state", () => {
    const plan = createRng("replay");
    const t = new Twin("replay");
    const ids = topics.filter((x) => !x.hidden).map((x) => x.id);
    t.open({ kind: "placement" });
    for (let i = 0; i < 18; i++) {
      t.next();
      t.answer();
    }
    t.next();
    for (let d = 0; d < 20; d++) {
      t.open(plan.next() < 0.3 ? { kind: "review" } : { kind: "topic", topicId: plan.pick(ids) });
      t.playRound();
      t.advance(DAY);
    }
    for (const e of t.events) expect(LearningEventSchema.safeParse(e).success).toBe(true);
    expect(t.events.filter((e) => e.meta?.engine === "placement")).toHaveLength(1);
    const rebuilt = t.engine.replay(t.events);
    expect(rebuilt.ratings).toEqual(t.state.ratings);
    expect(rebuilt.items).toEqual(t.state.items);
    expect(rebuilt.placement).toEqual(t.state.placement);
  });

  it("ignores events the engine does not own and unknown topics", () => {
    const s = emptyEngineState();
    const ctx = { topics: index, scheduler: leitnerScheduler };
    const base: LearningEvent = {
      id: "x",
      ts: 1,
      feature: "lesen",
      skill: "lesen",
      outcome: { verdict: "correct", score: 1 },
    };
    expect(applyEvent(s, ctx, base)).toBe(s);
    expect(applyEvent(s, ctx, { ...base, meta: { engine: "other" } })).toBe(s);
    expect(
      applyEvent(s, ctx, { ...base, topicId: "konj2", meta: { engine: "answer", engineMode: "fly", track: "item" } }),
    ).toBe(s);
    expect(applyEvent(s, ctx, { ...base, meta: { engine: "rating" } })).toBe(s);
    expect(applyEvent(s, ctx, { ...base, meta: { engine: "item", box: 1 } })).toBe(s);
    const unknown = applyEvent(s, ctx, {
      ...base,
      topicId: "nope",
      meta: { engine: "answer", engineMode: "mc", track: "item" },
    });
    expect(unknown).toBe(s);
    expect(
      eventAnswer({ ...base, topicId: "kasus", meta: { engine: "answer", engineMode: "tap", track: "topic" } }),
    ).toMatchObject({
      track: "topic",
      mode: "tap",
      ok: true,
      day: 0,
    });
    expect(
      eventAnswer({
        ...base,
        topicId: "konj2",
        meta: { engine: "answer", engineMode: "mc", track: "item", snapshot: "{bad" },
      })?.track,
    ).toBe("item");
    expect(replay([base], ctx).ratings).toEqual({});
  });
});

describe("answers", () => {
  const { engine } = makePort();
  const clock = clockAt(Date.UTC(2026, 9, 20, 8));

  it("maps verdicts, errors and the learner's mode switch into the event", () => {
    let state: EngineState = { ...emptyEngineState(), ratings: { inf: { r: 1500, n: 50, updated: 0 } } };
    let session = engine.openSession({ kind: "topic", topicId: "inf" }, state, clock);
    const rng = createRng("answers");
    let found = false;
    for (let i = 0; i < 30 && !found; i++) {
      const step = engine.selectNext(session, state, rng, clock);
      if (step.type !== "item") break;
      const pick = step.pick;
      if (pick.track === "item" && pick.mode === "type") {
        const a = engine.answer(
          step.session,
          step.state,
          pick,
          { verdict: "partial", errors: ["RECHTSCHREIBUNG"], mode: "mc", durationMs: 1200 },
          clock,
          { feature: "kurs" },
        );
        expect(a.event).toMatchObject({
          feature: "kurs",
          mode: "choose",
          outcome: { verdict: "partial", score: 1, errors: ["RECHTSCHREIBUNG"] },
          durationMs: 1200,
        });
        expect(a.event.meta?.engineMode).toBe("mc");
        expect(a.state.ratings.inf?.n).toBe((step.state.ratings.inf?.n ?? 0) + 1);
        found = true;
      }
      const a = engine.answer(step.session, step.state, pick, { ok: true }, clock);
      session = a.session;
      state = a.state;
    }
    expect(found).toBe(true);
  });

  it("rejects unknown topics and reports exhausted generator subsets", () => {
    const state = emptyEngineState();
    expect(() => engine.openSession({ kind: "topic", topicId: "nope" }, state, clock)).toThrow(/unknown topic/);
    const s = engine.openSession({ kind: "topic", topicId: "konj2", sub: [99] }, state, clock);
    expect(() => engine.selectNext(s, state, createRng(1), clock)).toThrow(/no generators/);
    expect(() => engine.selectNext({ ...s, topicId: "nope" } as Session, state, createRng(1), clock)).toThrow(
      /unknown topic/,
    );
  });

  it("reads bank rows from exercises", () => {
    const set = createGenerators({ topics, vocabulary: PORT_INPUT.vocabulary });
    const ex = set.get("bank:k2b")?.byIndex?.(4, createRng(1));
    expect(ex && bankOf(ex)).toEqual({ id: "k2b", index: 4 });
    expect(ex && bankOf({ ...ex, key: "other" })).toBeUndefined();
    expect(ex && bankOf({ ...ex, tags: [] })).toBeUndefined();
  });
});

describe("replaceable scheduler (how FSRS plugs in)", () => {
  it("runs rounds with another ReviewScheduler", () => {
    interface Simple {
      due: number;
      good: number;
    }
    const simple: ReviewScheduler<Simple> = {
      id: "simple",
      next: (prev, { ok, now }) => ({ due: now + (ok ? 3 : 1) * DAY, good: ok ? (prev?.good ?? 0) + 1 : 0 }),
      isDue: (r, _d, now) => r.due <= now,
      isSecure: (r, _d, now) => r.good >= 2 && r.due > now,
      compare: (a, b) => a.due - b.due,
      dropsSnapshot: (r) => r.good >= 3,
      pruneOrder: (a, b) => b.review.good - a.review.good,
      fromLeitner: ({ box, due }) => ({ due: due * DAY, good: box }),
    };
    const set = createGenerators({ topics, vocabulary: PORT_INPUT.vocabulary });
    const engine = createEngine({ topics, items: createItemSource(set, topics), scheduler: simple });
    let state = emptyEngineState<Simple>();
    let now = Date.UTC(2026, 9, 1, 8);
    const rng = createRng("simple");
    const answers = createRng("simple-answers");
    let reviews = 0;
    for (let d = 0; d < 10; d++) {
      let session = engine.openSession({ kind: "topic", topicId: "gen" }, state, clockAt(now));
      for (;;) {
        const step = engine.selectNext(session, state, rng, clockAt(now));
        if (step.type !== "item") break;
        if (step.pick.track === "item" && step.pick.origin === "due") reviews++;
        const a = engine.answer(step.session, step.state, step.pick, { ok: answers.next() < 0.6 }, clockAt(now));
        session = a.session;
        state = a.state;
        now += 60_000;
      }
      now += DAY;
    }
    expect(reviews).toBeGreaterThan(0);
    expect(engine.dueCount(state, clockAt(now))).toBeGreaterThan(0);
    expect(Object.values(state.items).every((e) => typeof e.review.due === "number")).toBe(true);
  });
});

describe("helpers", () => {
  it("clock: local days and keys", () => {
    const c = { now: Date.UTC(2026, 9, 20, 23, 30), tz: -120 };
    expect(dayKey(c)).toBe("2026-10-21");
    expect(dayNumberOfKey("2026-10-21")).toBe(dayNumber(c));
    expect(dayNumberOfKey("21.10.2026")).toBeNull();
  });

  it("tiers, mastery inversion and modes", () => {
    expect(tierOf({ level: "B1", basis: true })).toBe("G");
    expect(tierOf({ level: "A1" })).toBe("A1");
    expect(index.tier("unknown")).toBe("B2");
    expect(masteryOfRating(ratingForMastery(0.7, "C1"), "C1")).toBeCloseTo(0.7, 12);
    const base = {
      id: "x",
      key: "x",
      topicId: "t",
      level: "B2",
      skill: "grammatik",
      prompt: "",
      explanation: "",
      source: { kind: "original", license: "proprietary-own" },
    } as const;
    expect(allowedModes({ ...base, kind: "tiles", pre: "", post: "", tiles: ["a"] })).toEqual(["tl"]);
    expect(allowedModes({ ...base, kind: "gap", sentence: "___", answers: [["a"]] })).toEqual(["type"]);
    expect(allowedModes({ ...base, kind: "choice", options: ["a"], answer: "a" })).toEqual(["mc"]);
    expect(presentationOf({ ...base, kind: "tiles", pre: "", post: "", tiles: ["a"] }, "tl", true)).toBe("tiles");
    expect(presentationOf({ ...base, kind: "choice", options: ["a"], answer: "a" }, "type", true)).toBe("choose");
  });

  it("mastery labels and weak topics", () => {
    const state = {
      ...emptyEngineState(),
      ratings: {
        konj2: { r: 1000, n: 8, updated: 0 },
        passiv: { r: 1700, n: 8, updated: 0 },
        gen: { r: 1250, n: 3, updated: 0 },
        rel: { r: 900, n: 20, updated: 0 },
      },
    };
    expect(masteryLabel(state, index, "konj2")).toMatchObject({ isNew: false, tone: "low" });
    expect(masteryLabel(state, index, "passiv")).toMatchObject({ isNew: false, tone: "good" });
    expect(masteryLabel(state, index, "gen")).toMatchObject({ isNew: true, tone: "" });
    expect(weakTopics(state, index)).toEqual(["konj2", "rel"]);
  });
});
