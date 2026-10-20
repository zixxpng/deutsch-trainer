// The adaptive engine (port of legacy/src/js/40-generic.js, 42-adapt.js, 50-hub.js session flow and the Kasus
// trainer's queue in 30-kasus-engine.js). Everything is a pure function of (session, state, rng, clock): the app
// keeps the returned session and state and appends the returned events to the log.
//
// A session is one of: a topic (rounds of 10, due items of the topic mixed in as every third item), "Gemischt" (a
// weighted topic choice per item, due items of all topics mixed in), "Wiederholen" (due items only) or the placement.
// Wrong items come back after four more items; wrong Kasus phrases after three.

import {
  type Exercise,
  type FeatureId,
  type LearningEvent,
  type PresentationMode,
  type Rng,
  createUuid,
} from "@dt/core";
import { type Clock, dayNumber } from "./clock.js";
import {
  DRAW_TRIES,
  type GenericMode,
  KASUS_REQUEUE_WAIT,
  LVBASE,
  MODEOFF,
  PLACE_TOPICS,
  REQUEUE_WAIT,
  REVIEW_ROUND_MAX,
  ROUND_DUE_MIX,
  ROUND_DUE_TOPIC,
  ROUND_MISS_MAX,
  ROUND_SIZE,
  SEEN_MAX,
  type Tier,
  type TopicMode,
} from "./constants.js";
import { answerMeta, applyEvent, isOk, replay } from "./events.js";
import { TOPIC_MODE_PRESENTATION, kasusAutoMode, pickMode, presentationOf } from "./modes.js";
import {
  type PlacementResult,
  type PlacementState,
  placementAnswer,
  placementResult,
  startPlacement,
} from "./placement.js";
import { type AnswerRecord, type RecordContext, answerDifficulty, applyAnswer } from "./record.js";
import { type LeitnerReview, type ReviewScheduler, leitnerScheduler } from "./review.js";
import type { ItemSource } from "./source.js";
import { type EngineState, answerCount, elo, itemDifficulty, mastery, rating, topicModeDifficulty } from "./state.js";
import { type EngineTopic, TopicIndex, skillOf } from "./topics.js";

export type SessionKind = "topic" | "mix" | "review" | "placement";
/** Kasus trainer mode setting (legacy `st.kmode`); "auto" lets the engine choose. */
export type KasusSessionMode = "auto" | "tap" | "type" | "case" | "spot" | "speak" | "mine";

export interface Round {
  /** Topic id, "mix" or "review". */
  topicId: string;
  size: number;
  n: number;
  ok: number;
  /** Rating at the start (topic rounds). */
  r0: number | null;
  missed: Exercise[];
  /** Due item keys still to mix in. */
  due: string[];
  touched: string[];
}

export interface Requeued {
  exercise: Exercise;
  topicId: string;
  review: boolean;
  wait: number;
}

export interface KasusRequeue {
  template: number;
  noun: string;
  wait: number;
}

export interface Session {
  kind: SessionKind;
  topicId: string | null;
  /** Generator indexes for chapter practice (legacy `SUB`). */
  sub: number[] | null;
  kasusMode: KasusSessionMode;
  /** "Laut-Modus". */
  speak: boolean;
  /** Tier filter of "Gemischt" (legacy `st.hubLv`). */
  hubTier: Tier | null;
  round: Round | null;
  queue: Requeued[];
  kasusQueue: KasusRequeue[];
  placement: PlacementState | null;
}

export interface SessionSpec {
  kind: SessionKind;
  topicId?: string | undefined;
  sub?: number[] | undefined;
  kasusMode?: KasusSessionMode | undefined;
  speak?: boolean | undefined;
  hubTier?: Tier | null | undefined;
}

export type Pick =
  | {
      track: "item";
      exercise: Exercise;
      topicId: string;
      /** Mode the rating uses (legacy `pickMode`). */
      mode: GenericMode;
      presentation: PresentationMode;
      origin: "new" | "requeue" | "due";
      review: boolean;
      placement: boolean;
      /** Key of the due entry (review rounds put a wrong one back). */
      dueKey?: string | undefined;
      difficulty: number;
    }
  | {
      track: "topic";
      exercise: Exercise;
      topicId: string;
      mode: TopicMode;
      presentation: PresentationMode;
      origin: "new" | "requeue";
      /** Spot mode: index of the replaced word (−1: the phrase is correct) and the wrong form. */
      spot?: { alt: number; word: string | null } | undefined;
      difficulty: number;
    };

export type RoundMessage = "review-good" | "review-again" | "strong" | "good" | "keep-going";

/** Legacy summary texts (UI copy; views may use their own). */
export const ROUND_MESSAGE_TEXT: Readonly<Record<RoundMessage, string>> = {
  "review-good": "Sehr gut erinnert. Diese Aufgaben kommen erst in ein paar Tagen wieder.",
  "review-again": "Was noch nicht saß, kommt schon morgen wieder. So bleibt es hängen.",
  strong: "Stark! Die nächste Runde wird etwas anspruchsvoller.",
  good: "Gut gemacht. Was noch nicht saß, kommt in den nächsten Tagen wieder.",
  "keep-going": "Dranbleiben lohnt sich. Lies die Regel noch einmal und versuch dann die nächste Runde.",
};

export interface RoundSummary {
  kind: SessionKind;
  /** The topic of a topic round, else null. */
  topicId: string | null;
  answered: number;
  correct: number;
  percent: number;
  heading: "Sehr gut" | "Gut gemacht" | "Weiter so";
  message: RoundMessage;
  masteryBefore: number | null;
  masteryAfter: number | null;
  /** Change in percentage points (rounded), 0 without a topic. */
  masteryDelta: number;
  missed: Exercise[];
  /** Offer "Regel noch einmal lesen" (below 70 % in a topic with a rule page). */
  suggestRule: boolean;
}

export type Step<R> =
  | { type: "item"; session: Session; state: EngineState<R>; pick: Pick }
  | { type: "summary"; session: Session; state: EngineState<R>; summary: RoundSummary }
  /** Review session with nothing due. */
  | { type: "empty"; session: Session; state: EngineState<R> }
  | {
      type: "placement-result";
      session: Session;
      state: EngineState<R>;
      result: PlacementResult;
      event: LearningEvent;
    };

export interface AnswerInput {
  /** Correct or not; defaults to the verdict (anything but "wrong" is correct). */
  ok?: boolean | undefined;
  verdict?: LearningEvent["outcome"]["verdict"] | undefined;
  score?: number | undefined;
  errors?: LearningEvent["outcome"]["errors"];
  /** The mode actually used, if the learner switched (legacy "Weiß ich nicht, Auswahl zeigen" → "mc"). */
  mode?: GenericMode | undefined;
  durationMs?: number | undefined;
}

export interface EventOptions {
  id?: string | undefined;
  feature?: FeatureId | undefined;
}

export interface EngineOptions<R> {
  topics: readonly EngineTopic[];
  items: ItemSource;
  scheduler?: ReviewScheduler<R> | undefined;
}

/** Bank row of an exercise: tag `bank:<id>` and key `<id>#<index>`. */
export function bankOf(ex: Exercise): { id: string; index: number } | undefined {
  const tag = ex.tags?.find((t) => t.startsWith("bank:"));
  if (!tag) return undefined;
  const id = tag.slice(5);
  if (!ex.key.startsWith(`${id}#`)) return undefined;
  const index = Number(ex.key.slice(id.length + 1));
  return Number.isInteger(index) && index >= 0 ? { id, index } : undefined;
}

export interface Engine<R> {
  readonly topics: TopicIndex;
  readonly scheduler: ReviewScheduler<R>;
  openSession(spec: SessionSpec, state: EngineState<R>, clock: Clock): Session;
  /** The next round of the same session ("Nächste Runde"); requeued items carry over. */
  nextRound(session: Session, state: EngineState<R>, clock: Clock): Session;
  /** The next item, the round summary, or the placement result. */
  selectNext(session: Session, state: EngineState<R>, rng: Rng, clock: Clock): Step<R>;
  /** Records an answer: new session and state, and the learning event to append. */
  answer(
    session: Session,
    state: EngineState<R>,
    pick: Pick,
    input: AnswerInput,
    clock: Clock,
    opts?: EventOptions,
  ): { session: Session; state: EngineState<R>; event: LearningEvent };
  applyEvent(state: EngineState<R>, event: LearningEvent): EngineState<R>;
  replay(events: readonly LearningEvent[], from?: EngineState<R>): EngineState<R>;
  /** Due item keys, most urgent first (legacy `dueKeys`); `sub` limits to the banks of those generators. */
  dueKeys(state: EngineState<R>, clock: Clock, topicId?: string | null, sub?: number[] | null): string[];
  dueCount(state: EngineState<R>, clock: Clock): number;
  /** Rebuilds a remembered item for review (legacy `itemFromKey`; shuffles the options like legacy). */
  itemFromKey(state: EngineState<R>, key: string, rng: Rng): { exercise: Exercise; topicId: string } | null;
  rating(state: EngineState<R>, topicId: string): number;
  mastery(state: EngineState<R>, topicId: string): number;
  /** Legacy `mixPick`: unsure topics more often, secure ones rarely. */
  mixPick(state: EngineState<R>, rng: Rng, hubTier?: Tier | null): EngineTopic;
}

export function createEngine<R = LeitnerReview>(options: EngineOptions<R>): Engine<R> {
  const topics = new TopicIndex(options.topics);
  const src = options.items;
  const scheduler = (options.scheduler ?? leitnerScheduler) as ReviewScheduler<R>;
  const ctx: RecordContext<R> = { topics, scheduler };
  const kasusId = options.topics.find((t) => t.special === "kasus")?.id ?? "kasus";

  const dueKeys = (state: EngineState<R>, clock: Clock, topicId: string | null = null, sub: number[] | null = null) => {
    const day = dayNumber(clock);
    const bankIds =
      topicId && sub
        ? src
            .drawList(topicId)
            .filter((_, i) => sub.includes(i))
            .filter((g) => g.startsWith("bank:"))
            .map((g) => g.slice(5))
        : null;
    const items = state.items;
    return Object.keys(items)
      .filter((k) => {
        const e = items[k];
        if (!e) return false;
        return (
          scheduler.isDue(e.review, day, clock.now) &&
          (!topicId || e.topicId === topicId) &&
          (e.bank ? src.hasBank(e.bank.id) : !!e.snapshot) &&
          (!bankIds || (!!e.bank && bankIds.includes(e.bank.id))) &&
          topics.has(e.topicId)
        );
      })
      .sort((a, b) => scheduler.compare((items[a] as { review: R }).review, (items[b] as { review: R }).review));
  };

  const itemFromKey = (state: EngineState<R>, key: string, rng: Rng) => {
    const e = state.items[key];
    if (!e) return null;
    let ex: Exercise | null = null;
    if (e.bank && src.hasBank(e.bank.id)) ex = src.bankRow(e.bank.id, e.bank.index, rng);
    else if (e.snapshot) ex = structuredClone(e.snapshot);
    if (!ex) return null;
    ex = { ...ex, key, topicId: e.topicId };
    if (ex.kind === "choice") ex = { ...ex, options: rng.shuffle([...ex.options]) };
    else if (ex.kind === "gap" && ex.options) ex = { ...ex, options: rng.shuffle([...ex.options]) };
    return { exercise: ex, topicId: e.topicId };
  };

  const startRound = (
    topicId: string,
    state: EngineState<R>,
    clock: Clock,
    opt: { size?: number; due?: string[]; sub?: number[] | null } = {},
  ): Round => ({
    topicId,
    size: opt.size ?? ROUND_SIZE,
    n: 0,
    ok: 0,
    r0: topicId !== "mix" && topicId !== "review" ? rating(state, topics, topicId) : null,
    missed: [],
    due:
      opt.due ?? (topics.has(topicId) ? dueKeys(state, clock, topicId, opt.sub ?? null).slice(0, ROUND_DUE_TOPIC) : []),
    touched: [],
  });

  const newRound = (session: Session, state: EngineState<R>, clock: Clock): Round | null => {
    if (session.kind === "review") {
      const due = dueKeys(state, clock);
      return startRound("review", state, clock, { size: Math.min(REVIEW_ROUND_MAX, Math.max(1, due.length)), due });
    }
    if (session.kind === "mix") {
      const visible = new Set(topics.visible(session.hubTier).map((t) => t.id));
      const due = dueKeys(state, clock).filter((k) => visible.has(state.items[k]?.topicId ?? ""));
      return startRound("mix", state, clock, { due: due.slice(0, ROUND_DUE_MIX) });
    }
    if (session.kind === "topic" && session.topicId)
      return startRound(session.topicId, state, clock, { sub: session.sub });
    return null;
  };

  const mixPick = (state: EngineState<R>, rng: Rng, hubTier: Tier | null = null): EngineTopic => {
    const pool = topics.visible(hubTier).filter((t) => t.category !== "wo");
    const w = pool.map((t) => {
      const n = answerCount(state, t.id);
      return { t, w: n < 4 ? 1.3 : 0.25 + 2.6 * (1 - mastery(state, topics, t.id)) };
    });
    let r = rng.next() * w.reduce((s, x) => s + x.w, 0);
    for (const x of w) {
      r -= x.w;
      if (r <= 0) return x.t;
    }
    const fallback = pool[0] ?? topics.list[0];
    if (!fallback) throw new Error("no topics");
    return fallback;
  };

  /** Legacy `genItem`: avoid what was just seen or is well known and not yet due (25 tries). */
  const genItem = (state: EngineState<R>, topicId: string, sub: number[] | null, rng: Rng, clock: Clock) => {
    const all = src.drawList(topicId);
    const gens = sub ? all.filter((_, i) => sub.includes(i)) : all;
    if (!gens.length) throw new Error(`topic ${topicId} has no generators to draw from`);
    const recent = new Set(state.seen[topicId] ?? []);
    const day = dayNumber(clock);
    let ex: Exercise | null = null;
    for (let k = 0; k < DRAW_TRIES; k++) {
      ex = src.make(rng.pick(gens), rng);
      const e = state.items[ex.key];
      if (!recent.has(ex.key) && !(e && scheduler.isSecure(e.review, day, clock.now))) break;
    }
    if (!ex) throw new Error("unreachable");
    const seen = [...(state.seen[topicId] ?? []), ex.key];
    if (seen.length > SEEN_MAX) seen.splice(0, seen.length - SEEN_MAX);
    return { exercise: ex, state: { ...state, seen: { ...state.seen, [topicId]: seen } } };
  };

  const itemPick = (
    session: Session,
    state: EngineState<R>,
    ex: Exercise,
    topicId: string,
    origin: "new" | "requeue" | "due",
    review: boolean,
    rng: Rng,
    extra: { dueKey?: string; placement?: boolean } = {},
  ): Pick => {
    const tier = topics.tier(topicId);
    const adj = state.items[ex.key]?.adj ?? 0;
    const mode: GenericMode = extra.placement ? "mc" : pickMode(ex, rating(state, topics, topicId), tier, adj, rng);
    const presentation: PresentationMode = extra.placement ? "choose" : presentationOf(ex, mode, session.speak);
    return {
      track: "item",
      exercise: ex,
      topicId,
      mode,
      presentation,
      origin,
      review,
      placement: !!extra.placement,
      ...(extra.dueKey ? { dueKey: extra.dueKey } : {}),
      difficulty: itemDifficulty(tier, mode, adj),
    };
  };

  /** Legacy `genericNext`: a requeued item, a due item (every third of a topic round), or a fresh one. */
  const genericNext = (session: Session, state: EngineState<R>, topicId: string, rng: Rng, clock: Clock): Step<R> => {
    const queue = session.queue.map((q) => ({ ...q, wait: q.wait - 1 }));
    const i = queue.findIndex((q) => q.wait <= 0 && q.topicId === topicId);
    let round = session.round;
    let found: { exercise: Exercise; topicId: string; origin: "requeue" | "due"; review: boolean } | null = null;
    if (i >= 0) {
      const [q] = queue.splice(i, 1);
      if (q) found = { exercise: q.exercise, topicId: q.topicId, origin: "requeue", review: q.review };
    }
    if (!found && round && round.topicId === topicId && round.due.length && round.n % 3 === 1) {
      const [k, ...rest] = round.due;
      round = { ...round, due: rest };
      const it = k ? itemFromKey(state, k, rng) : null;
      if (it) found = { ...it, origin: "due", review: true };
    }
    const next = { ...session, queue, round };
    if (!found) {
      const sub = session.kind === "topic" && session.topicId === topicId ? session.sub : null;
      const g = genItem(state, topicId, sub, rng, clock);
      const pick = itemPick(next, g.state, g.exercise, topicId, "new", false, rng);
      return { type: "item", session: next, state: g.state, pick };
    }
    const pick = itemPick(next, state, found.exercise, found.topicId, found.origin, found.review, rng);
    return { type: "item", session: next, state, pick };
  };

  const kasusNext = (session: Session, state: EngineState<R>, setting: KasusSessionMode, rng: Rng): Step<R> => {
    const mode: TopicMode = setting === "auto" ? kasusAutoMode(rating(state, topics, kasusId), rng) : setting;
    const difficulty = topicModeDifficulty(topics.tier(kasusId), mode);
    if (mode === "mine") {
      const exercise = src.mine(rng);
      const pick: Pick = {
        track: "topic",
        exercise,
        topicId: kasusId,
        mode,
        presentation: TOPIC_MODE_PRESENTATION[mode],
        origin: "new",
        difficulty,
      };
      return { type: "item", session, state, pick };
    }
    const allCases = mode === "case";
    const kasusQueue = session.kasusQueue.map((q) => ({ ...q, wait: q.wait - 1 }));
    const i = kasusQueue.findIndex((q) => q.wait <= 0);
    let draw = null;
    let origin: "new" | "requeue" = "new";
    if (i >= 0) {
      const [q] = kasusQueue.splice(i, 1);
      if (q) draw = src.kasus(rng, { allCases, fixed: { template: q.template, noun: q.noun } });
      if (draw) origin = "requeue";
    }
    draw ??= src.kasus(rng, { allCases });
    if (!draw) throw new Error("Kasus engine found no phrase");
    const spot = mode === "spot" ? src.kasusSpot(draw.phrase, rng) : undefined;
    const pick: Pick = {
      track: "topic",
      exercise: draw.exercise,
      topicId: kasusId,
      mode,
      presentation: TOPIC_MODE_PRESENTATION[mode],
      origin,
      ...(spot ? { spot } : {}),
      difficulty,
    };
    return { type: "item", session: { ...session, kasusQueue }, state, pick };
  };

  const pronounNext = (session: Session, state: EngineState<R>, topicId: string, rng: Rng): Step<R> => {
    const pick: Pick = {
      track: "topic",
      exercise: src.pronoun(rng),
      topicId,
      mode: "pron",
      presentation: "choose",
      origin: "new",
      difficulty: topicModeDifficulty(topics.tier(topicId), "pron"),
    };
    return { type: "item", session, state, pick };
  };

  const summaryOf = (session: Session, state: EngineState<R>): RoundSummary => {
    const r = session.round as Round;
    const percent = Math.round((100 * r.ok) / Math.max(1, r.n));
    const tp = topics.has(r.topicId) ? r.topicId : null;
    const typeD = (id: string) => LVBASE[topics.tier(id)] + MODEOFF.type;
    const m0 = tp && r.r0 != null ? elo(r.r0, typeD(tp)) : null;
    const m1 = tp ? mastery(state, topics, tp) : null;
    const message: RoundMessage =
      session.kind === "review"
        ? percent >= 80
          ? "review-good"
          : "review-again"
        : percent >= 90
          ? "strong"
          : percent >= 70
            ? "good"
            : "keep-going";
    return {
      kind: session.kind,
      topicId: tp,
      answered: r.n,
      correct: r.ok,
      percent,
      heading: percent >= 90 ? "Sehr gut" : percent >= 70 ? "Gut gemacht" : "Weiter so",
      message,
      masteryBefore: m0,
      masteryAfter: m1,
      masteryDelta: m0 != null && m1 != null ? Math.round(100 * (m1 - m0)) || 0 : 0,
      missed: r.missed,
      suggestRule: !!tp && percent < 70 && !!topics.get(tp)?.refId,
    };
  };

  const selectNext = (session: Session, state: EngineState<R>, rng: Rng, clock: Clock): Step<R> => {
    if (session.kind === "placement") return placementNext(session, state, rng, clock);
    const round = session.round;
    if (round && round.n >= round.size) return { type: "summary", session, state, summary: summaryOf(session, state) };
    if (session.kind === "review") {
      if (!round) return { type: "empty", session, state };
      const [k, ...rest] = round.due;
      const next = { ...session, round: { ...round, due: rest } };
      const it = k ? itemFromKey(state, k, rng) : null;
      if (!it || !k) {
        return round.n
          ? { type: "summary", session: next, state, summary: summaryOf(next, state) }
          : { type: "empty", session: next, state };
      }
      const pick = itemPick(next, state, it.exercise, it.topicId, "due", true, rng, { dueKey: k });
      return { type: "item", session: next, state, pick };
    }
    if (session.kind === "mix") {
      let s = session;
      if (round?.due.length && round.n % 3 === 2) {
        const [k, ...rest] = round.due;
        s = { ...session, round: { ...round, due: rest } };
        const it = k ? itemFromKey(state, k, rng) : null;
        if (it) {
          const pick = itemPick(s, state, it.exercise, it.topicId, "due", true, rng);
          return { type: "item", session: s, state, pick };
        }
      }
      const t = mixPick(state, rng, s.hubTier);
      if (t.special === "kasus") return kasusNext(s, state, "auto", rng);
      if (t.special === "pron") return pronounNext(s, state, t.id, rng);
      return genericNext(s, state, t.id, rng, clock);
    }
    const t = session.topicId ? topics.get(session.topicId) : undefined;
    if (!t) throw new Error(`unknown topic ${session.topicId}`);
    if (t.special === "kasus") return kasusNext(session, state, session.kasusMode, rng);
    if (t.special === "pron") return pronounNext(session, state, t.id, rng);
    return genericNext(session, state, t.id, rng, clock);
  };

  const placementNext = (session: Session, state: EngineState<R>, rng: Rng, clock: Clock): Step<R> => {
    const p = session.placement ?? startPlacement();
    if (p.i >= p.n) {
      const result = placementResult(p);
      const event: LearningEvent = {
        id: createUuid(),
        ts: clock.now,
        feature: "ueben",
        skill: "grammatik",
        mode: "placement",
        outcome: {
          verdict: "correct",
          score: (p.res.G[0] + p.res.B2[0] + p.res.C1[0]) / Math.max(1, p.res.G[1] + p.res.B2[1] + p.res.C1[1]),
        },
        meta: {
          engine: "placement",
          ratingG: result.ratings.G,
          ratingB2: result.ratings.B2,
          ratingC1: result.ratings.C1,
          placementLevel: result.level,
          tz: clock.tz,
        },
      };
      return { type: "placement-result", session, state: applyEvent(state, ctx, event), result, event };
    }
    const list = PLACE_TOPICS[p.tier];
    const pool = list.filter((t) => topics.has(t) && !p.used.includes(t));
    const tp = rng.pick(pool.length ? pool : list);
    const g = genItem(state, tp, null, rng, clock);
    const used = p.used.includes(tp) ? p.used : [...p.used, tp];
    const next = { ...session, placement: { ...p, used } };
    const pick = itemPick(next, g.state, g.exercise, tp, "new", false, rng, { placement: true });
    return { type: "item", session: next, state: g.state, pick };
  };

  const answer: Engine<R>["answer"] = (session, state, pick, input, clock, opts = {}) => {
    const ok = input.ok ?? (input.verdict ? isOk(input.verdict) : false);
    const day = dayNumber(clock);
    const topic = topics.get(pick.topicId);
    let record: AnswerRecord;
    let presentation = pick.presentation;
    if (pick.track === "item") {
      const mode = input.mode ?? pick.mode;
      if (input.mode && input.mode !== pick.mode && !session.speak)
        presentation = presentationOf(pick.exercise, mode, false);
      const bank = bankOf(pick.exercise);
      record = {
        track: "item",
        topicId: pick.topicId,
        key: pick.exercise.key,
        mode,
        ok,
        bank,
        snapshot: bank ? undefined : pick.exercise,
        day,
        now: clock.now,
      };
    } else {
      record = { track: "topic", topicId: pick.topicId, mode: pick.mode, ok, day, now: clock.now };
    }
    const difficulty = answerDifficulty(state, ctx, record);
    const meta = answerMeta(record, clock.tz);
    if (pick.track === "item" && pick.review) meta.review = true;
    const event: LearningEvent = {
      id: opts.id ?? createUuid(),
      ts: clock.now,
      feature: opts.feature ?? "ueben",
      skill: topic ? skillOf(topic) : pick.exercise.skill,
      itemKey: pick.exercise.key,
      topicId: pick.topicId,
      level: topic?.level ?? pick.exercise.level,
      mode: pick.track === "item" && pick.placement ? "placement" : presentation,
      difficulty,
      outcome: {
        verdict: input.verdict ?? (ok ? "correct" : "wrong"),
        score: input.score ?? (ok ? 1 : 0),
        ...(input.errors?.length ? { errors: input.errors } : {}),
      },
      ...(input.durationMs !== undefined ? { durationMs: input.durationMs } : {}),
      meta,
    };
    const nextState = applyAnswer(state, ctx, record);

    if (pick.track === "item" && pick.placement) {
      const p = placementAnswer(session.placement ?? startPlacement(), ok);
      return { session: { ...session, placement: p }, state: nextState, event };
    }
    let round = session.round;
    if (round) {
      const it = pick.track === "item" ? pick.exercise : null;
      const missed =
        !ok && it && round.missed.length < ROUND_MISS_MAX && !round.missed.some((x) => x.key && x.key === it.key)
          ? [...round.missed, it]
          : round.missed;
      const touched = it && !round.touched.includes(pick.topicId) ? [...round.touched, pick.topicId] : round.touched;
      round = { ...round, n: round.n + 1, ok: round.ok + (ok ? 1 : 0), missed, touched };
    }
    let next: Session = { ...session, round };
    if (pick.track === "item" && !ok && pick.exercise.key) {
      if (session.kind === "review") {
        if (round && pick.dueKey) {
          const due = [...round.due];
          due.splice(3, 0, pick.dueKey);
          next = { ...next, round: { ...round, due } };
        }
      } else {
        next = {
          ...next,
          queue: [
            ...next.queue,
            { exercise: pick.exercise, topicId: pick.topicId, review: pick.review, wait: REQUEUE_WAIT },
          ],
        };
      }
    }
    if (pick.track === "topic" && !ok && pick.exercise.kind === "kasus") {
      const phrase = pick.exercise.phrase as { template?: unknown; noun?: unknown };
      const template = Number(phrase.template);
      const noun = String(phrase.noun);
      if (!next.kasusQueue.some((q) => q.template === template && q.noun === noun)) {
        next = { ...next, kasusQueue: [...next.kasusQueue, { template, noun, wait: KASUS_REQUEUE_WAIT }] };
      }
    }
    return { session: next, state: nextState, event };
  };

  const openSession: Engine<R>["openSession"] = (spec, state, clock) => {
    const session: Session = {
      kind: spec.kind,
      topicId: spec.kind === "topic" ? (spec.topicId ?? null) : null,
      sub: spec.kind === "topic" ? (spec.sub ?? null) : null,
      kasusMode: spec.kasusMode ?? "auto",
      speak: !!spec.speak,
      hubTier: spec.hubTier ?? null,
      round: null,
      queue: [],
      kasusQueue: [],
      placement: spec.kind === "placement" ? startPlacement() : null,
    };
    if (session.kind === "topic" && (!session.topicId || !topics.has(session.topicId)))
      throw new Error(`unknown topic ${spec.topicId}`);
    return { ...session, round: newRound(session, state, clock) };
  };

  return {
    topics,
    scheduler,
    openSession,
    nextRound: (session, state, clock) => ({ ...session, round: newRound(session, state, clock) }),
    selectNext,
    answer,
    applyEvent: (state, event) => applyEvent(state, ctx, event),
    replay: (events, from) => replay(events, ctx, from),
    dueKeys,
    dueCount: (state, clock) => dueKeys(state, clock).length,
    itemFromKey,
    rating: (state, id) => rating(state, topics, id),
    mastery: (state, id) => mastery(state, topics, id),
    mixPick,
  };
}
