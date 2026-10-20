// Drives the legacy engine (vm) and the port side by side from equal number streams and compares every decision.

import { join } from "node:path";
import { createGenerators } from "@dt/content";
import { buildChunks, checkContent, readContentDir } from "@dt/content/compiler";
import { loadPortInput } from "@dt/content/parity";
import { type Chapter, type Rng, createRng } from "@dt/core";
import { expect } from "vitest";
import { type Clock, clockAt } from "../../src/clock.js";
import { type Engine, type Pick, type Session, type SessionSpec, createEngine } from "../../src/engine.js";
import type { LeitnerReview } from "../../src/review.js";
import { createItemSource } from "../../src/source.js";
import { type EngineState, emptyEngineState } from "../../src/state.js";
import type { Tier } from "../../src/constants.js";
import { chapterProgress, chapterTopics, grammarLevels } from "../../src/progress.js";
import { type Json, type LegacyEngine, REPO, loadLegacyEngine } from "./harness.js";

export const PORT_INPUT = loadPortInput(REPO);

/** Compiled chapters of B2 and C1 (for chapter practice and chapter progress). */
export function loadChapters(): Chapter[] {
  const checked = checkContent(readContentDir(join(REPO, "content")));
  const chunks = buildChunks(checked.model);
  return [...chunks.entries()].filter(([id]) => id.startsWith("chapter/")).map(([, c]) => c as Chapter);
}

export function makePort() {
  const set = createGenerators({ topics: PORT_INPUT.topics, vocabulary: PORT_INPUT.vocabulary });
  const engine = createEngine({ topics: PORT_INPUT.topics, items: createItemSource(set, PORT_INPUT.topics) });
  return { set, engine };
}

/** Legacy summary HTML → the numbers the port's RoundSummary carries. */
export function legacySummary(html: string) {
  const m = /<b>(\d+)\/(\d+)<\/b><\/div><div><h2>([^<]+)<\/h2><p class="note">([^<]+)<\/p>/.exec(html);
  if (!m) throw new Error(`no summary in ${html.slice(0, 200)}`);
  const sec = /Sicherheit · [^<]*<\/span>.*?<span class="v">(\d+) %(?: <em class="(?:up|down)">([+-]?\d+)<\/em>)?/.exec(html);
  const miss = /<div class="misslist">.*?<\/ul>/.exec(html);
  return {
    correct: Number(m[1]),
    answered: Number(m[2]),
    heading: m[3],
    message: m[4],
    masteryPercent: sec ? Number(sec[1]) : null,
    delta: sec?.[2] ? Number(sec[2]) : 0,
    missed: miss ? (miss[0].match(/<li>/g) ?? []).length : 0,
    rule: html.includes('id="sumRule"'),
  };
}

export interface LearnerProfile {
  /** Success probability per legacy mode. */
  p: (mode: string) => number;
  /** Probability of "Weiß ich nicht, Auswahl zeigen" when typing or writing. */
  giveUp: number;
}

export const DEFAULT_LEARNER: LearnerProfile = {
  p: (m) => (m === "mc" || m === "case" || m === "pron" ? 0.8 : m === "tl" || m === "tap" || m === "spot" ? 0.65 : 0.5),
  giveUp: 0.08,
};

const HUB: Readonly<Record<string, string>> = { G: "G", B2: "B2", C1: "C1" };

/** Decisions compared over a test file (for the README numbers). */
export const TOTALS = { selections: 0, answers: 0 };

/** One legacy engine and one port, fed the same random numbers, clock and answers. */
export class Twin {
  readonly legacy: LegacyEngine;
  readonly engine: Engine<LeitnerReview>;
  state: EngineState<LeitnerReview> = emptyEngineState();
  session: Session | null = null;
  now: number;
  steps = 0;
  private readonly rngL: Rng;
  private readonly rngP: Rng;
  private readonly learner: Rng;
  private pick: Pick | null = null;
  readonly profile: LearnerProfile;

  constructor(
    seed: string,
    profile: LearnerProfile = DEFAULT_LEARNER,
    start = Date.UTC(2026, 9, 1, 7, 30),
    fixSnapshot = true,
  ) {
    this.profile = profile;
    this.now = start;
    this.legacy = loadLegacyEngine({}, start, fixSnapshot);
    this.engine = makePort().engine;
    this.rngL = createRng(seed);
    this.rngP = createRng(seed);
    this.learner = createRng(`learner:${seed}`);
    this.legacy.setRandom(() => this.rngL.next());
  }

  clock(): Clock {
    return clockAt(this.now);
  }

  advance(ms: number): void {
    this.now += ms;
    this.legacy.setNow(this.now);
  }

  open(spec: SessionSpec): void {
    const tier = spec.hubTier ?? null;
    this.legacy.settings({
      kmode: spec.kasusMode ?? "auto",
      speak: !!spec.speak,
      hubLv: tier ? HUB[tier as Tier] : "",
    });
    const id = spec.kind === "topic" ? (spec.topicId as string) : spec.kind === "placement" ? "place" : spec.kind;
    this.legacy.open(id, spec.sub);
    this.session = this.engine.openSession(spec, this.state, this.clock());
    this.compareState("open");
  }

  nextRound(): void {
    this.legacy.nextRound();
    this.session = this.engine.nextRound(this.session as Session, this.state, this.clock());
    this.compareState("next round");
  }

  /** Both sides choose the next step; returns its kind. */
  next(): string {
    const l = this.legacy.next();
    const s = this.engine.selectNext(this.session as Session, this.state, this.rngP, this.clock());
    this.session = s.session;
    this.state = s.state;
    const at = `step ${this.steps}`;
    TOTALS.selections++;
    if (s.type === "item") {
      const p = s.pick;
      this.pick = p;
      if (p.track === "item") {
        expect({ kind: l.kind, key: l.key, topic: l.topic, mode: l.mode }, at).toEqual({
          kind: "item",
          key: p.exercise.key,
          topic: p.topicId,
          mode: p.mode,
        });
        const ex = p.exercise;
        if (ex.kind === "choice" || (ex.kind === "gap" && ex.options)) expect(l.item.o, `${at} options`).toEqual(ex.options);
      } else {
        expect(l.kind, at).toBe("kasus");
        expect(l.mode, at).toBe(p.mode);
        if (l.phrase) {
          const ph = p.exercise.kind === "kasus" ? (p.exercise.phrase as Json) : null;
          expect(l.phrase, at).toEqual({
            template: ph?.template,
            noun: ph?.noun,
            number: ph?.number,
            determiner: ph?.determiner,
            adjective: ph?.adjective,
          });
        } else expect(l.key, at).toBe(p.exercise.key);
        if (p.mode === "spot") expect({ alt: l.alt, word: l.altW }, at).toEqual(p.spot);
      }
    } else if (s.type === "summary") {
      expect(l.kind, at).toBe("summary");
      const ls = legacySummary(l.html);
      const ps = s.summary;
      expect(ls, at).toEqual({
        correct: ps.correct,
        answered: ps.answered,
        heading: ps.heading,
        message: ROUND_TEXT[ps.message],
        masteryPercent: ps.masteryAfter == null ? null : Math.round(100 * ps.masteryAfter),
        delta: ps.masteryDelta,
        missed: ps.missed.length,
        rule: ps.suggestRule,
      });
    } else if (s.type === "placement-result") {
      expect(l.kind, at).toBe("placement-result");
      expect(l.html, at).toContain(`Dein Niveau: ${s.result.level}`);
      this.events.push(s.event);
    } else expect(l.kind, at).toBe(s.type);
    this.compareState(at);
    return s.type;
  }

  /** The simulated learner answers the current item on both sides. */
  answer(forced?: boolean): boolean {
    const p = this.pick as Pick;
    const r = this.learner.next();
    const giveUp = p.track === "item" && !p.placement && (p.mode === "type" || p.mode === "write") && this.learner.next() < this.profile.giveUp;
    const mode = giveUp ? "mc" : p.mode;
    const ok = forced ?? r < this.profile.p(mode);
    this.advance(30_000 + Math.floor(this.learner.next() * 60_000));
    this.legacy.answer(ok, giveUp ? "mc" : undefined);
    const a = this.engine.answer(this.session as Session, this.state, p, { ok, ...(giveUp ? { mode: "mc" } : {}) }, this.clock(), {
      id: `e${this.steps}`,
    });
    this.session = a.session;
    this.state = a.state;
    this.events.push(a.event);
    this.pick = null;
    this.compareState(`answer ${this.steps}`);
    TOTALS.answers++;
    this.steps++;
    return ok;
  }

  readonly events: import("@dt/core").LearningEvent[] = [];

  /** Runs until the round summary (or the end of a review / placement) and returns the step count. */
  playRound(max = 40): string {
    for (let i = 0; i < max; i++) {
      const kind = this.next();
      if (kind !== "item") return kind;
      this.answer();
    }
    throw new Error("round did not end");
  }

  compareState(at: string): void {
    const l = this.legacy.state();
    const s = this.state;
    const ratings = Object.fromEntries(Object.entries(s.ratings).map(([k, v]) => [k, { r: v.r, n: v.n }]));
    expect(l.RTG, `${at}: ratings`).toEqual(ratings);
    const items = Object.fromEntries(
      Object.entries(s.items).map(([k, e]) => [
        k,
        {
          tp: e.topicId,
          b: e.review.box,
          n: e.n,
          w: e.wrong,
          adj: e.adj,
          last: e.last,
          due: e.review.due,
          ...(e.bank ? { bk: e.bank.id, bi: e.bank.index } : {}),
          s: !!e.snapshot,
        },
      ]),
    );
    const legacyItems = Object.fromEntries(
      Object.entries(l.IT as Record<string, Json>).map(([k, e]) => [
        k,
        { tp: e.tp, b: e.b, n: e.n, w: e.w, adj: e.adj, last: e.last, due: e.due, ...(e.bk ? { bk: e.bk, bi: e.bi } : {}), s: !!e.s },
      ]),
    );
    expect(Object.keys(l.IT), `${at}: item order`).toEqual(Object.keys(s.items));
    expect(legacyItems, `${at}: items`).toEqual(items);
    expect(l.SEEN, `${at}: seen`).toEqual(s.seen);
    expect(l.PL ?? null, `${at}: placement`).toEqual(s.placement);
    const session = this.session;
    if (!session) return;
    const r = session.round;
    if (session.kind !== "placement") {
      expect(
        l.ROUND && { tp: l.ROUND.tp, size: l.ROUND.size, n: l.ROUND.n, ok: l.ROUND.ok, r0: l.ROUND.r0, due: l.ROUND.due, miss: l.ROUND.miss },
        `${at}: round`,
      ).toEqual(r && { tp: r.topicId, size: r.size, n: r.n, ok: r.ok, r0: r.r0, due: r.due, miss: r.missed.map((x) => x.key) });
    } else {
      const p = session.placement;
      expect(l.PLACE && { lv: l.PLACE.lv, i: l.PLACE.i, res: l.PLACE.res, used: l.PLACE.used }, `${at}: placement state`).toEqual(
        p && { lv: p.tier, i: p.i, res: p.res, used: p.used },
      );
    }
    expect(l.GQ, `${at}: requeue`).toEqual(session.queue.map((q) => ({ k: q.exercise.key, topic: q.topicId, wait: q.wait })));
    expect(l.queue, `${at}: Kasus requeue`).toEqual(session.kasusQueue);
  }

  /** Puts the same item memory into both sides (legacy `kt6-items` shape). */
  seedItems(it: Record<string, Json>): void {
    this.legacy.setItems(it);
    const items: EngineState<LeitnerReview>["items"] = {};
    for (const [k, e] of Object.entries(it)) {
      items[k] = {
        topicId: e.tp,
        n: e.n,
        wrong: e.w,
        adj: e.adj,
        last: e.last,
        review: { box: e.b, due: e.due },
        ...(e.bk ? { bank: { id: e.bk, index: e.bi } } : {}),
      };
    }
    this.state = { ...this.state, items };
  }

  /** Mastery of every topic, chapter progress, grammar levels and due items equal legacy. */
  compareProgress(chapters: readonly Chapter[]): void {
    const c = this.clock();
    for (const id of this.legacy.topics()) {
      expect(this.legacy.mastery(id), `mastery ${id}`).toBe(this.engine.mastery(this.state, id));
      expect(this.legacy.getR(id), `rating ${id}`).toBe(this.engine.rating(this.state, id));
    }
    const byId = new Map(chapters.map((ch) => [ch.id, ch]));
    for (const lc of this.legacy.chapters()) {
      const ch = byId.get(lc.key);
      expect(ch, lc.key).toBeDefined();
      if (!ch) continue;
      expect(chapterTopics(ch), `${lc.key} topics`).toEqual([...lc.topics, `ws-${lc.key}`]);
      expect(chapterProgress(this.state, this.engine.topics, ch, this.legacy.state().S.topics), `${lc.key} progress`).toBe(lc.p);
    }
    const g = grammarLevels(this.state, this.engine.topics);
    expect(this.legacy.gramLevels(), "grammar levels").toEqual({ m: g.mastery, est: g.estimate, n: g.answers });
    expect(this.legacy.dueKeys(null), "due keys").toEqual(this.engine.dueKeys(this.state, c));
  }

  /** Both streams consumed the same count of numbers. */
  expectAligned(): void {
    expect(this.rngL.next()).toBe(this.rngP.next());
  }
}

const ROUND_TEXT: Readonly<Record<string, string>> = {
  "review-good": "Sehr gut erinnert. Diese Aufgaben kommen erst in ein paar Tagen wieder.",
  "review-again": "Was noch nicht saß, kommt schon morgen wieder. So bleibt es hängen.",
  strong: "Stark! Die nächste Runde wird etwas anspruchsvoller.",
  good: "Gut gemacht. Was noch nicht saß, kommt in den nächsten Tagen wieder.",
  "keep-going": "Dranbleiben lohnt sich. Lies die Regel noch einmal und versuch dann die nächste Runde.",
};
