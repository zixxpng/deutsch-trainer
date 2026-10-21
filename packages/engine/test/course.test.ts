import { type LearningEvent, LearningEventSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import { clockAt } from "../src/clock.js";
import {
  CHAPTER_DONE,
  chapterRefProgress,
  continueChapter,
  readingEvent,
  readingKey,
  readingResults,
  todayWork,
} from "../src/course.js";
import { chapterProgress, chapterTopics } from "../src/progress.js";
import { emptyEngineState } from "../src/state.js";
import { TopicIndex } from "../src/topics.js";
import { PORT_INPUT, loadChapters } from "./legacy/twin.js";

const topics = new TopicIndex(PORT_INPUT.topics);
const chapters = loadChapters();

describe("course helpers", () => {
  it("chapter progress from the chapter list equals the progress from the full chapter", () => {
    const state = emptyEngineState();
    state.ratings = {
      mf: { r: 1300, n: 20, updated: 0 },
      neg: { r: 1100, n: 6, updated: 0 },
      "ws-B2-1": { r: 1200, n: 12, updated: 0 },
    };
    for (const c of chapters) {
      const ref = { id: c.id, number: c.number, topicIds: chapterTopics(c).filter((id) => !id.startsWith("ws-")) };
      expect(chapterRefProgress(state, topics, ref)).toBeCloseTo(chapterProgress(state, topics, c), 10);
    }
  });

  it("continues with the last chapter, else the first not done", () => {
    const list = [
      { id: "B2-1", number: 1, topicIds: [] },
      { id: "B2-2", number: 2, topicIds: [] },
    ];
    const p = (c: { id: string }) => (c.id === "B2-1" ? CHAPTER_DONE : 0.2);
    expect(continueChapter(list, p, "B2-1")?.id).toBe("B2-1");
    expect(continueChapter(list, p, null)?.id).toBe("B2-2");
    expect(continueChapter(list, () => 1, null)?.id).toBe("B2-1");
    expect(continueChapter([], p, null)).toBeUndefined();
  });

  it("records reading quizzes like the legacy import and reads back the latest result", () => {
    const clock = clockAt(Date.UTC(2026, 9, 20, 9));
    const a = readingEvent("B2-3", 1, 2, 4, clock, "B2");
    const b = readingEvent("B2-3", 1, 4, 4, clock);
    const c = readingEvent("B2-3", 2, 1, 4, clock);
    for (const e of [a, b, c]) expect(LearningEventSchema.safeParse(e).success).toBe(true);
    expect(a.itemKey).toBe(readingKey("B2-3", 1));
    expect([a.outcome.verdict, b.outcome.verdict, c.outcome.verdict]).toEqual(["partial", "correct", "wrong"]);
    const other: LearningEvent = { ...a, id: "x", meta: { engine: "reading" } };
    const r = readingResults([a, b, c, other]);
    expect(r.get("B2-3-1")).toEqual({ correct: 4, total: 4 });
    expect(r.get("B2-3-2")).toEqual({ correct: 1, total: 4 });
    expect(readingEvent("B2-3", 0, 0, 0, clock).outcome.score).toBe(0);
  });

  it("counts today's answers and readings, not yesterday's or imported ones", () => {
    const now = Date.UTC(2026, 9, 20, 12);
    const clock = clockAt(now);
    const answer = (ts: number, verdict: "correct" | "wrong", extra: Record<string, string> = {}): LearningEvent => ({
      id: `a${ts}${verdict}`,
      ts,
      feature: "ueben",
      skill: "grammatik",
      itemKey: "komp#1",
      topicId: "komp",
      outcome: { verdict, score: verdict === "correct" ? 1 : 0 },
      meta: { engine: "answer", engineMode: "mc", track: "item", tz: clock.tz, ...extra },
    });
    const events = [
      answer(now - 1000, "correct"),
      answer(now - 2000, "wrong"),
      answer(now - 86_400_000 * 2, "correct"),
      answer(now - 3000, "correct", { source: "legacy-import" }),
      readingEvent("B2-1", 0, 3, 4, clock),
    ];
    expect(todayWork(events, clock)).toEqual({ answers: 2, correct: 1, readings: 1 });
  });
});
