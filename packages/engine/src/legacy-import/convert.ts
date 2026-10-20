// Legacy progress → learning events + engine/learner state pieces (task 2.7). The events are the source of truth
// (D9): `replay(result.events)` rebuilds `result.engine` (except `seen`, which is not part of the log). What the new
// app keeps outside the event log (settings, favourites, decks, drafts) is returned as typed pieces.

import { type DeckStates, type KasusSettings, type RawItem, toExercise } from "@dt/content";
import {
  type ErrorTag,
  type Exercise,
  ExerciseSchema,
  type FeatureId,
  type LearnerState,
  type LearningEvent,
  type Level,
  type Skill,
  createUuid,
} from "@dt/core";
import { type Clock, dayKey, dayNumber, dayNumberOfKey } from "../clock.js";
import { BOXDAYS, type LegacyTier } from "../constants.js";
import { replay } from "../events.js";
import type { RecordContext } from "../record.js";
import { type LeitnerReview, leitnerScheduler } from "../review.js";
import { type EngineState, masteryOfRating, ratingForMastery } from "../state.js";
import { type EngineTopic, TopicIndex, skillOf } from "../topics.js";
import { type LegacyFormat, type ParsedLegacy, parseLegacyProgress } from "./parse.js";
import type { LegacyItem, LegacySettings, LegacyStats } from "./schemas.js";

/** Hand-off format for WS-07's FSRS migration: one legacy Leitner entry (`kt6-items`). */
export interface LegacySrsSeed {
  /** Item key: the exercise key of @dt/content (same as `LearningEvent.itemKey`). */
  key: string;
  topicId: string;
  /** Leitner box 0–6 and its interval in days (0, 1, 3, 7, 14, 30, 60). */
  box: number;
  intervalDays: number;
  /** Due date (local) and ms epoch of its local midnight on the importing device. */
  dueDay: string;
  due: number;
  lastDay: string | null;
  reviews: number;
  lapses: number;
  /** Legacy difficulty adjustment (−80 … 200; +30 per mistake, −10 per correct answer). */
  adj: number;
  /** Bank row, rebuilt with `GeneratorSet.get("bank:<id>").byIndex(index, rng)`. */
  bank: { id: string; index: number } | null;
  /** Generated item answered wrongly: its copy, so it can be shown again. */
  snapshot: Exercise | null;
}

export interface LegacyImportOptions {
  /** Compiled topics (`topics` chunk). */
  topics: readonly EngineTopic[];
  /** When the import runs (also the time stamp of state snapshots). */
  clock: Clock;
  /** Scenario types, so scenario events get the right skill ("text" → schreiben, else sprechen). */
  scenarios?: readonly { id: string; type: string }[] | undefined;
  /** Event id generator (default UUID v7). */
  newId?: (() => string) | undefined;
}

export interface LegacyExamResult {
  date: string | null;
  score: number;
  level: string | null;
}

export interface LegacyImportResult {
  format: LegacyFormat;
  createdAt: string | null;
  events: LearningEvent[];
  engine: EngineState<LeitnerReview>;
  learner: Pick<LearnerState, "ratings" | "errorProfile" | "streak"> & {
    placement?: LearnerState["placement"] | undefined;
  };
  srsSeeds: LegacySrsSeed[];
  decks: DeckStates;
  settings: {
    dailyGoal?: number | undefined;
    theme?: "light" | "dark" | "system" | undefined;
    speakAloud?: boolean | undefined;
    kasus: Partial<KasusSettings> & {
      mode?: string | undefined;
      showCase?: boolean | undefined;
      showGender?: boolean | undefined;
    };
    courseLevel?: string | undefined;
    lastChapter?: string | undefined;
    /** Everything else legacy stored, unchanged. */
    legacy: LegacySettings;
  };
  /** Favourite Redemittel: positions in the concatenated `content/redemittel/*.json` lists (legacy `kt4-stars`). */
  favourites: number[];
  scenarios: {
    done: Record<string, { count: number; lastDay: string | null; level: string | null }>;
    drafts: Record<string, string>;
    dailyQuestions: Record<string, { question: string; text: string }>;
    levelHistory: { day: string; level: string; type: string | null }[];
  };
  /** Reading results per `<chapter id>-<module index>`. */
  reading: Record<string, { correct: number; total: number; day: string | null }>;
  exams: Record<string, LegacyExamResult[]>;
  /** Legacy statistics (`kt3-stats`) as they were. */
  stats: LegacyStats | null;
  /** Topics whose rating was derived from the statistics (no `kt6-rating` entry). */
  derivedRatings: string[];
  ignoredKeys: string[];
  warnings: string[];
}

const ERROR_TAG: Readonly<Record<string, ErrorTag>> = {
  Artikel: "ENDUNG.ARTIKEL",
  Adjektiv: "ENDUNG.ADJEKTIV",
  Nomen: "ENDUNG.NOMEN",
  Kasus: "REKTION",
  Pronomen: "PRONOMEN",
};

const EXAM_KEYS: readonly [string, string][] = [
  ["kt4-b2-hist", "b2"],
  ["kt5-c1-hist", "c1"],
  ["kt-exam-hist", "k"],
];

/** Legacy accuracy-derived ratings stay within this mastery band, so 0 % / 100 % do not become extreme ratings. */
const DERIVED_MASTERY_MIN = 0.015;
const DERIVED_MASTERY_MAX = 0.985;

const PLACEMENT_LEVEL: Readonly<Record<string, Level>> = { C1: "C1", "B2+": "B2", B2: "B2", "B1+": "B1" };

/** "20.10.2026" (legacy `toLocaleDateString("de-DE")`) → "2026-10-20". */
export function germanDateToKey(d: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(d.trim());
  if (!m) return null;
  return `${m[3]}-${String(m[2]).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`;
}

/** Day number → "YYYY-MM-DD". */
const keyOfDay = (day: number): string => new Date(day * 864e5).toISOString().slice(0, 10);

function snapshotExercise(key: string, e: LegacyItem, topic: EngineTopic): Exercise | null {
  const s = e.s;
  if (!s) return null;
  // an item that cannot be shown again: no tiles, or no answer among at least two options
  if (s.t === "tl" ? !s.tiles?.length : !s.a || (s.o?.length ?? 0) < 2 || !s.o?.includes(s.a)) return null;
  const raw: RawItem =
    s.t === "tl"
      ? {
          t: "tl",
          q: s.q,
          pre: s.pre ?? "",
          post: s.post ?? "",
          tiles: s.tiles ?? [],
          decoy: s.decoy ?? [],
          ex: s.ex,
          k: key,
          ...(s.alts ? { alts: s.alts } : {}),
        }
      : {
          t: "mc",
          q: s.q,
          s: s.s ?? "",
          o: s.o ?? [],
          a: s.a ?? "",
          ex: s.ex,
          k: key,
          ...(s.full !== undefined ? { full: s.full } : {}),
        };
  const meta = { topicId: topic.id, level: topic.level, skill: skillOf(topic), refId: topic.refId };
  const parsed = ExerciseSchema.safeParse(toExercise(raw, meta));
  return parsed.success ? (parsed.data as Exercise) : null;
}

/** Converts parsed legacy progress. */
export function convertLegacyProgress(parsed: ParsedLegacy, opts: LegacyImportOptions): LegacyImportResult {
  const topics = new TopicIndex(opts.topics);
  const newId = opts.newId ?? createUuid;
  const { clock } = opts;
  const v = parsed.values;
  const warnings: string[] = [];
  const events: LearningEvent[] = [];
  const base = { source: "legacy-import", summary: true } as const;
  const tsOfDay = (key: string | null | undefined): number => {
    const day = key ? dayNumberOfKey(key) : null;
    return day == null ? clock.now : day * 864e5 + 12 * 36e5 + clock.tz * 6e4;
  };
  const topicEvent = (topic: EngineTopic, ts: number, score: number, meta: Record<string, string | number | boolean>) =>
    events.push({
      id: newId(),
      ts,
      feature: "ueben",
      skill: skillOf(topic),
      topicId: topic.id,
      level: topic.level,
      outcome: { verdict: score >= 0.5 ? "correct" : "wrong", score },
      meta: { ...base, ...meta },
    });

  // ---- topic ratings: kt6-rating, else derived from the statistics ----
  const stats = v["kt3-stats"] ?? null;
  const ratings = v["kt6-rating"] ?? {};
  for (const [id, rt] of Object.entries(ratings)) {
    const topic = topics.get(id);
    if (!topic) {
      warnings.push(`Unbekanntes Thema „${id}“ übersprungen.`);
      continue;
    }
    topicEvent(topic, clock.now, masteryOfRating(rt.r, topics.tier(id)), { engine: "rating", r: rt.r, n: rt.n });
  }
  const derivedRatings: string[] = [];
  for (const [id, [ok, n]] of Object.entries(stats?.topics ?? {})) {
    const topic = topics.get(id);
    if (!topic || ratings[id] || !n) continue;
    const m = Math.min(DERIVED_MASTERY_MAX, Math.max(DERIVED_MASTERY_MIN, ok / n));
    const r = Math.round(ratingForMastery(m, topics.tier(id)));
    topicEvent(topic, clock.now, m, { engine: "rating", r, n, derived: true });
    derivedRatings.push(id);
  }

  // ---- statistics per topic (event summary; not answers, never counted as such) ----
  for (const [id, [ok, n]] of Object.entries(stats?.topics ?? {})) {
    if (!n) continue;
    const topic = topics.get(id);
    const meta = { ...base, engine: "summary", correct: ok, total: n };
    const score = ok / n;
    if (topic) {
      topicEvent(topic, clock.now, score, meta);
      continue;
    }
    // legacy pseudo-topics: reading questions and Redemittel cards
    const where: { feature: FeatureId; skill: Skill } | null =
      id === "lesen"
        ? { feature: "kurs", skill: "lesen" }
        : id === "chunks"
          ? { feature: "sprechen", skill: "sprechen" }
          : null;
    if (!where) {
      warnings.push(`Statistik zu unbekanntem Thema „${id}“ übersprungen.`);
      continue;
    }
    events.push({
      id: newId(),
      ts: clock.now,
      ...where,
      topicId: id,
      outcome: { verdict: score >= 0.5 ? "correct" : "wrong", score },
      meta,
    });
  }

  // ---- item memory: kt6-items (Leitner) ----
  const srsSeeds: LegacySrsSeed[] = [];
  for (const [key, e] of Object.entries(v["kt6-items"] ?? {})) {
    const topic = topics.get(e.tp);
    if (!topic) {
      warnings.push(`Wiederholung „${key}“ zu unbekanntem Thema übersprungen.`);
      continue;
    }
    const snapshot = snapshotExercise(key, e, topic);
    if (e.s && !snapshot) warnings.push(`Gespeicherte Aufgabe „${key}“ ließ sich nicht übernehmen.`);
    const bank = e.bk && e.bi !== undefined ? { id: e.bk, index: e.bi } : null;
    const meta: Record<string, string | number | boolean> = {
      ...base,
      engine: "item",
      box: e.b,
      due: e.due,
      n: e.n,
      wrong: e.w,
      adj: e.adj,
      last: e.last ?? 0,
    };
    if (bank) {
      meta.bank = bank.id;
      meta.bankIndex = bank.index;
    }
    if (snapshot) meta.snapshot = JSON.stringify(snapshot);
    events.push({
      id: newId(),
      ts: clock.now,
      feature: "ueben",
      skill: skillOf(topic),
      itemKey: key,
      topicId: topic.id,
      level: topic.level,
      outcome: { verdict: e.b > 0 ? "correct" : "wrong", score: e.n ? (e.n - e.w) / e.n : 0 },
      meta,
    });
    srsSeeds.push({
      key,
      topicId: topic.id,
      box: e.b,
      intervalDays: BOXDAYS[e.b] ?? 0,
      dueDay: keyOfDay(e.due),
      due: e.due * 864e5 + clock.tz * 6e4,
      lastDay: e.last !== undefined ? keyOfDay(e.last) : null,
      reviews: e.n,
      lapses: e.w,
      adj: e.adj,
      bank,
      snapshot,
    });
  }

  // ---- placement: kt6-place (start ratings) + kt6-place-res (level) ----
  const place = v["kt6-place"];
  const placeRes = v["kt6-place-res"];
  let placement: LearnerState["placement"];
  if (place) {
    const meta: Record<string, string | number | boolean> = { ...base, engine: "placement" };
    for (const tier of ["G", "B2", "C1"] as LegacyTier[]) {
      const r = place[tier];
      if (typeof r === "number") meta[`rating${tier}`] = r;
    }
    if (placeRes?.level) meta.placementLevel = placeRes.level;
    const resPairs = Object.values(placeRes?.res ?? {});
    const total = resPairs.reduce((s, p) => s + p[1], 0);
    const date = placeRes?.d ? germanDateToKey(placeRes.d) : null;
    events.push({
      id: newId(),
      ts: tsOfDay(date),
      feature: "ueben",
      skill: "grammatik",
      mode: "placement",
      outcome: { verdict: "correct", score: total ? resPairs.reduce((s, p) => s + p[0], 0) / total : 0 },
      meta,
    });
    const level = placeRes?.level ? PLACEMENT_LEVEL[placeRes.level] : undefined;
    if (level) placement = { date: date ?? dayKey(clock), level, perSkill: { grammatik: level } };
  }

  // ---- reading results: kt6-read ----
  const reading: LegacyImportResult["reading"] = {};
  for (const [key, r] of Object.entries(v["kt6-read"] ?? {})) {
    reading[key] = { correct: r.ok, total: r.n, day: r.d ?? null };
    const score = r.n ? r.ok / r.n : 0;
    const level = /^(B2|C1)-/.exec(key)?.[1] as Level | undefined;
    events.push({
      id: newId(),
      ts: tsOfDay(r.d),
      feature: "kurs",
      skill: "lesen",
      itemKey: key,
      ...(level ? { level } : {}),
      mode: "quiz",
      outcome: { verdict: score === 1 ? "correct" : score >= 0.5 ? "partial" : "wrong", score },
      meta: { ...base, engine: "reading", correct: r.ok, total: r.n },
    });
  }

  // ---- scenarios: kt6-sz ----
  const sz = v["kt6-sz"];
  const types = new Map((opts.scenarios ?? []).map((s) => [s.id, s.type]));
  const scenarios: LegacyImportResult["scenarios"] = {
    done: {},
    drafts: sz?.drafts ?? {},
    dailyQuestions: Object.fromEntries(
      Object.entries(sz?.tf ?? {}).map(([day, x]) => [day, { question: x.q, text: x.text }]),
    ),
    levelHistory: (sz?.lv ?? []).map((x) => ({ day: x[0] ?? "", level: x[1] ?? "", type: x[2] ?? null })),
  };
  for (const [id, d] of Object.entries(sz?.done ?? {})) {
    scenarios.done[id] = { count: d.n, lastDay: d.last ?? null, level: d.lvl ?? null };
    const meta: Record<string, string | number | boolean> = { ...base, engine: "scenario", count: d.n };
    if (d.lvl) meta.level = d.lvl;
    events.push({
      id: newId(),
      ts: tsOfDay(d.last),
      feature: "sprechen",
      skill: types.get(id) === "text" ? "schreiben" : "sprechen",
      itemKey: id,
      mode: types.get(id) === "text" ? "essay" : "chat",
      outcome: { verdict: "correct", score: 1 },
      meta,
    });
  }

  // ---- exam history ----
  const exams: LegacyImportResult["exams"] = {};
  for (const [key, exam] of EXAM_KEYS) {
    const hist = v[key as "kt4-b2-hist"];
    if (!hist) continue;
    exams[exam] = hist.map((h) => ({ date: germanDateToKey(h.d), score: h.s, level: h.lv ?? null }));
    for (const h of exams[exam] ?? []) {
      events.push({
        id: newId(),
        ts: tsOfDay(h.date),
        feature: "pruefung",
        skill: "grammatik",
        itemKey: exam,
        mode: "mock-exam",
        outcome: { verdict: h.score >= 80 ? "correct" : h.score >= 50 ? "partial" : "wrong", score: h.score / 100 },
        meta: { ...base, engine: "exam", ...(h.level ? { examLevel: h.level } : {}) },
      });
    }
  }

  // ---- state ----
  const ctx: RecordContext<LeitnerReview> = { topics, scheduler: leitnerScheduler };
  const replayed = replay(events, ctx);
  const engine: EngineState<LeitnerReview> = { ...replayed, seen: v["kt4-seen"] ?? {} };

  const errorProfile: Partial<Record<ErrorTag, number>> = {};
  for (const [k, n] of Object.entries(stats?.err ?? {})) {
    const tag = ERROR_TAG[k];
    if (tag) errorProfile[tag] = (errorProfile[tag] ?? 0) + n;
  }

  const s = v["kt3-settings"];
  const kasus: LegacyImportResult["settings"]["kasus"] = {};
  if (s?.cases) kasus.cases = { N: true, A: true, D: true, G: true, ...s.cases };
  if (s?.dets) kasus.dets = { der: true, ein: true, null: true, ...s.dets };
  if (s?.ctx) kasus.ctx = { wohnen: true, uni: true, amt: true, job: true, text: true, ...s.ctx };
  if (s?.traps !== undefined) kasus.traps = s.traps;
  if (s?.kmode ?? s?.mode) kasus.mode = s?.kmode ?? s?.mode;
  if (s?.showCase !== undefined) kasus.showCase = s.showCase;
  if (s?.showGender !== undefined) kasus.showGender = s.showGender;
  const theme = s?.theme === "light" || s?.theme === "dark" || s?.theme === "system" ? s.theme : undefined;

  return {
    format: parsed.format,
    createdAt: parsed.createdAt,
    events,
    engine,
    learner: {
      ratings: engine.ratings,
      errorProfile,
      streak: streakOf(stats, clock),
      ...(placement ? { placement } : {}),
    },
    srsSeeds,
    decks: Object.fromEntries(
      Object.entries(v["kt4-decks"] ?? {}).map(([id, d]) => [
        id,
        { n: d.n, q: d.q, ...(d.last !== undefined ? { last: d.last } : {}) },
      ]),
    ),
    settings: {
      ...(s?.goal !== undefined ? { dailyGoal: s.goal } : {}),
      ...(theme ? { theme } : {}),
      ...(s?.speak !== undefined ? { speakAloud: s.speak } : {}),
      kasus,
      ...(s?.kursLv ? { courseLevel: s.kursLv } : {}),
      ...(s?.lastCh ? { lastChapter: s.lastCh } : {}),
      legacy: s ?? {},
    },
    favourites: Object.entries(v["kt4-stars"] ?? {})
      .filter(([, on]) => on)
      .map(([i]) => Number(i))
      .filter((i) => Number.isInteger(i) && i >= 0)
      .sort((a, b) => a - b),
    scenarios,
    reading,
    exams,
    stats,
    derivedRatings,
    ignoredKeys: parsed.ignoredKeys,
    warnings,
  };
}

/** Legacy `dayStreak` on the import day: consecutive days with answers up to today (or yesterday). */
function streakOf(stats: LegacyStats | null, clock: Clock): LearnerState["streak"] {
  const days = stats?.days ?? {};
  let day = dayNumber(clock);
  if (!days[keyOfDay(day)]) day--;
  let n = 0;
  while (days[keyOfDay(day - n)]) n++;
  const active = Object.keys(days)
    .filter((k) => (days[k] ?? 0) > 0)
    .sort();
  return { days: n, lastDay: active[active.length - 1] ?? "", freezes: 0 };
}

/** Parses and converts legacy progress in one step. Throws `LegacyImportError` with a German message. */
export function importLegacyProgress(text: string, opts: LegacyImportOptions): LegacyImportResult {
  return convertLegacyProgress(parseLegacyProgress(text), opts);
}

/**
 * Suggested first FSRS state for a seed (for WS-07; FSRS owns the final mapping): the Leitner interval becomes the
 * stability, box 0 is relearning, boxes 1–2 learning, higher boxes review.
 */
export function seedToCardState(seed: LegacySrsSeed): import("@dt/core").CardState {
  return {
    due: seed.due,
    stability: Math.max(0.5, seed.intervalDays),
    difficulty: Math.min(10, Math.max(1, 5 + seed.adj / 40)),
    elapsedDays: 0,
    scheduledDays: seed.intervalDays,
    reps: seed.reviews,
    lapses: seed.lapses,
    state: seed.box === 0 ? (seed.reviews ? "relearning" : "new") : seed.box <= 2 ? "learning" : "review",
    ...(seed.lastDay ? { last: (dayNumberOfKey(seed.lastDay) ?? 0) * 864e5 } : {}),
  };
}
