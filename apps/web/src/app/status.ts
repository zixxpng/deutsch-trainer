// Daily goal and streak for the header and the rail. Placeholder until WS-10's learner model provides them.
// The minutes goal is not measured yet, so it stays honest for a learner without progress (nothing done today).
// The streak is reported by the page that derives it from the event log (Heute, design v2), so the shell and Heute
// always show the same number; until a page has reported it, the shell shows 0.

import { useSyncExternalStore } from "react";

export interface DailyStatusData {
  goal: { done: number; target: number };
  streakDays: number;
}

let streak = 0;
const listeners = new Set<() => void>();

/** Called by a page that knows the streak (one value for the whole screen: Heute's figure and the shell). */
export function reportStreak(days: number): void {
  if (days === streak) return;
  streak = days;
  for (const cb of listeners) cb();
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const getStreak = () => streak;

/** WS-10 replaces this with the derived LearnerState (streak) and the Heute plan (minutes). */
export function useDailyStatus(): DailyStatusData {
  const streakDays = useSyncExternalStore(subscribe, getStreak, getStreak);
  return { goal: { done: 0, target: 10 }, streakDays };
}
