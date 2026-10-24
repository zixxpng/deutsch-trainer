// The learner's highlights per text (learner data, part of backups), and what Lesen counts for the hub: the reading
// streak, texts this week and words marked. An own text shows the highlights from its file until the learner
// changes one; from then on the stored list is the text's highlights.

import type { LearningEvent } from "@dt/core";
import { MARK_CATEGORIES, type Mark } from "@dt/daily";
import { useCallback } from "react";
import { z } from "zod";
import { useSetting } from "../../../platform/index.js";

export const MARKS_KEY = "lesen.marks";
export const RECENT_KEY = "lesen.recent";

const MarkSchema = z.object({
  from: z.number().int().nonnegative(),
  to: z.number().int().nonnegative(),
  category: z.enum(MARK_CATEGORIES as [Mark["category"], ...Mark["category"][]]),
});
export const MarksSchema = z.record(z.string(), z.array(MarkSchema));
export type MarksByText = z.infer<typeof MarksSchema>;
const NO_MARKS: MarksByText = {};

export function useMarks(articleId: string, fileMarks: readonly Mark[] = []) {
  const all = useSetting(MARKS_KEY, MarksSchema, NO_MARKS);
  const marks = all.value[articleId] ?? fileMarks;
  const set = useCallback(
    (next: readonly Mark[]) => void all.set({ ...all.value, [articleId]: [...next] }),
    [all, articleId],
  );
  return { marks, set, loaded: all.loaded };
}

/** Every text's highlights, the file's for own texts the learner has not changed. */
export function useAllMarks(): MarksByText {
  return useSetting(MARKS_KEY, MarksSchema, NO_MARKS).value;
}

export const RecentSchema = z.array(z.object({ id: z.string(), at: z.number(), progress: z.number().min(0).max(1) }));
export type Recent = z.infer<typeof RecentSchema>;
const NO_RECENT: Recent = [];

export function useRecent() {
  return useSetting(RECENT_KEY, RecentSchema, NO_RECENT);
}

/** The recent list with `id` moved to the front at `progress` (kept to 12 texts). */
export function withProgress(list: Recent, id: string, progress: number, now = Date.now()): Recent {
  const prev = list.find((r) => r.id === id);
  const p = Math.max(prev?.progress ?? 0, Math.min(1, Math.max(0, progress)));
  return [{ id, at: now, progress: p }, ...list.filter((r) => r.id !== id)].slice(0, 12);
}

const DAY = 24 * 60 * 60 * 1000;

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * Days in a row with reading (any Lesen event), ending today or yesterday (a streak is not lost before the day is
 * over), and the texts finished in the last seven days.
 */
export function readingStats(events: readonly LearningEvent[], now = Date.now()): { streak: number; week: number } {
  const days = new Set(events.map((e) => dayKey(e.ts)));
  let streak = 0;
  let t = days.has(dayKey(now)) ? now : now - DAY;
  while (days.has(dayKey(t))) {
    streak++;
    t -= DAY;
  }
  const week = new Set(events.filter((e) => e.ts > now - 7 * DAY && e.meta?.kind === "read").map((e) => e.itemKey))
    .size;
  return { streak, week };
}

export function countMarks(all: MarksByText, own: readonly { id: string; fileMarks: readonly Mark[] }[]): number {
  let n = 0;
  for (const marks of Object.values(all)) n += marks.length;
  for (const o of own) if (!(o.id in all)) n += o.fileMarks.length;
  return n;
}
