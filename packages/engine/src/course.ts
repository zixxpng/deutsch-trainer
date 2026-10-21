// Course helpers for Kurs and Heute (legacy 55-kurs-view.js `chProgress`, `answerRead`, `renderKurs` "Weiter mit",
// 52-heute-view.js `curChapter`): chapter progress from the chapter list, reading-quiz results as learning events,
// the chapter to continue with, and today's work.

import { type LearningEvent, type Level, createUuid } from "@dt/core";
import { type Clock, dayNumber } from "./clock.js";
import { eventAnswer } from "./events.js";
import { topicScore } from "./progress.js";
import type { EngineState } from "./state.js";
import type { TopicIndex } from "./topics.js";

/** A chapter as the chapter list knows it (the `levels` chunk of @dt/content). */
export interface ChapterRef {
  id: string;
  number: number;
  /** Topics the chapter's grammar points practise. */
  topicIds: readonly string[];
}

/** Legacy `chProgress` from the chapter list: the chapter's grammar topics and its word list `ws-<chapter id>`. */
export function chapterRefProgress(state: EngineState<unknown>, topics: TopicIndex, chapter: ChapterRef): number {
  const ids = [...new Set(chapter.topicIds), `ws-${chapter.id}`];
  return ids.reduce((s, id) => s + topicScore(state, topics, id), 0) / ids.length;
}

/** A chapter counts as done from 85 % (legacy). */
export const CHAPTER_DONE = 0.85;

/** Legacy "Weiter mit Kapitel": the last opened chapter of the level, else the first one not done, else the first. */
export function continueChapter<C extends ChapterRef>(
  chapters: readonly C[],
  progress: (c: C) => number,
  lastId: string | null,
): C | undefined {
  return chapters.find((c) => c.id === lastId) ?? chapters.find((c) => progress(c) < CHAPTER_DONE) ?? chapters[0];
}

/** Key of a module's reading quiz (legacy `kt6-read`): "<chapter id>-<module index>". */
export const readingKey = (chapterId: string, moduleIndex: number): string => `${chapterId}-${moduleIndex}`;

/** The event a finished reading quiz records (same shape as the legacy import's reading events). */
export function readingEvent(
  chapterId: string,
  moduleIndex: number,
  correct: number,
  total: number,
  clock: Clock,
  level?: Level,
): LearningEvent {
  const score = total ? correct / total : 0;
  return {
    id: createUuid(),
    ts: clock.now,
    feature: "kurs",
    skill: "lesen",
    itemKey: readingKey(chapterId, moduleIndex),
    ...(level ? { level } : {}),
    mode: "quiz",
    outcome: { verdict: score === 1 ? "correct" : score >= 0.5 ? "partial" : "wrong", score },
    meta: { engine: "reading", correct, total, tz: clock.tz },
  };
}

/** The latest result of every reading quiz in the log. */
export function readingResults(events: readonly LearningEvent[]): Map<string, { correct: number; total: number }> {
  const out = new Map<string, { correct: number; total: number }>();
  for (const e of events) {
    const m = e.meta;
    if (!m || m.engine !== "reading" || !e.itemKey) continue;
    if (typeof m.correct !== "number" || typeof m.total !== "number") continue;
    out.set(e.itemKey, { correct: m.correct, total: m.total });
  }
  return out;
}

/** Today's work: practice answers and finished reading quizzes on the learner's local day. */
export function todayWork(
  events: readonly LearningEvent[],
  clock: Clock,
): { answers: number; correct: number; readings: number } {
  const today = dayNumber(clock);
  let answers = 0;
  let correct = 0;
  let readings = 0;
  for (const e of events) {
    const tz = typeof e.meta?.tz === "number" ? e.meta.tz : clock.tz;
    if (dayNumber({ now: e.ts, tz }) !== today) continue;
    if (e.meta?.source === "legacy-import") continue;
    if (eventAnswer(e)) {
      answers++;
      if (e.outcome.verdict !== "wrong") correct++;
    } else if (e.meta?.engine === "reading") readings++;
  }
  return { answers, correct, readings };
}
