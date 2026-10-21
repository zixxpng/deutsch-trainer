// Heute's view of the learner's recent days (design v2): tasks per local day for the last week and the streak, both
// derived from the event log the same way todayWork counts today. Interim until WS-10's learner model owns streaks.

import type { LearningEvent } from "@dt/core";
import { type Clock, dayNumber, eventAnswer } from "@dt/engine/light";

export interface DayActivity {
  /** Local day number (see dayNumber). */
  day: number;
  /** Practice answers plus finished reading quizzes on that day. */
  count: number;
}

/** Counts answers and reading quizzes per local day; legacy imports carry no real day, so they are left out. */
function countsByDay(events: readonly LearningEvent[], clock: Clock): Map<number, number> {
  const out = new Map<number, number>();
  for (const e of events) {
    if (e.meta?.source === "legacy-import") continue;
    if (!eventAnswer(e) && e.meta?.engine !== "reading") continue;
    const tz = typeof e.meta?.tz === "number" ? e.meta.tz : clock.tz;
    const day = dayNumber({ now: e.ts, tz });
    out.set(day, (out.get(day) ?? 0) + 1);
  }
  return out;
}

/** The last `days` local days, oldest first, ending today; days without practice count 0. */
export function recentDays(events: readonly LearningEvent[], clock: Clock, days = 7): DayActivity[] {
  const counts = countsByDay(events, clock);
  const today = dayNumber(clock);
  return Array.from({ length: days }, (_, i) => {
    const day = today - (days - 1 - i);
    return { day, count: counts.get(day) ?? 0 };
  });
}

/**
 * Days in a row with practice, ending today; a streak that ended yesterday still counts until today is over (the
 * learner has not missed today yet).
 */
export function streakDays(events: readonly LearningEvent[], clock: Clock): number {
  const counts = countsByDay(events, clock);
  let day = dayNumber(clock);
  if (!counts.get(day)) day--;
  let n = 0;
  while (counts.get(day)) {
    n++;
    day--;
  }
  return n;
}
