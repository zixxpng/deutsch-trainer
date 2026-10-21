import type { LearningEvent } from "@dt/core";
import { describe, expect, it } from "vitest";
import { recentDays, streakDays } from "./activity.js";

const DAY = 864e5;
// Noon UTC on a fixed day, UTC time zone, so day numbers are easy to read.
const now = 20_000 * DAY + DAY / 2;
const clock = { now, tz: 0 };

let id = 0;
function answer(daysAgo: number, extra: Partial<LearningEvent["meta"]> = {}): LearningEvent {
  return {
    id: String(++id),
    ts: now - daysAgo * DAY,
    feature: "ueben",
    skill: "grammatik",
    topicId: "neg",
    outcome: { verdict: "correct", score: 1 },
    meta: { engine: "answer", track: "topic", engineMode: "tap", tz: 0, ...extra },
  } as LearningEvent;
}
const reading = (daysAgo: number): LearningEvent =>
  ({
    id: String(++id),
    ts: now - daysAgo * DAY,
    feature: "kurs",
    skill: "lesen",
    outcome: { verdict: "correct", score: 1 },
    meta: { engine: "reading", correct: 4, total: 4, tz: 0 },
  }) as LearningEvent;

describe("recentDays", () => {
  it("counts answers and readings per day, oldest first, with zeros for empty days", () => {
    const events = [answer(0), answer(0), reading(0), answer(2), answer(9)];
    const days = recentDays(events, clock);
    expect(days).toHaveLength(7);
    expect(days.map((d) => d.count)).toEqual([0, 0, 0, 0, 1, 0, 3]);
    expect(days[6]?.day).toBe(20_000);
  });

  it("leaves out legacy imports and snapshots that are not answers", () => {
    const events = [
      answer(0, { source: "legacy-import" }),
      { ...answer(0), meta: { engine: "rating" } } as LearningEvent,
    ];
    expect(recentDays(events, clock).every((d) => d.count === 0)).toBe(true);
  });
});

describe("streakDays", () => {
  it("is 0 without practice", () => {
    expect(streakDays([], clock)).toBe(0);
  });
  it("counts consecutive days ending today", () => {
    expect(streakDays([answer(0), answer(1), answer(2), answer(4)], clock)).toBe(3);
  });
  it("keeps a streak that ended yesterday until today is over", () => {
    expect(streakDays([answer(1), answer(2)], clock)).toBe(2);
  });
  it("breaks after a missed day", () => {
    expect(streakDays([answer(2), answer(3)], clock)).toBe(0);
  });
});
