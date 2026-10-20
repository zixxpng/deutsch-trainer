// Daily goal and streak for the header and the rail. Placeholder until WS-10's learner model provides them; the
// numbers are honest for a learner without any progress (nothing done today, no streak yet).

export interface DailyStatusData {
  goal: { done: number; target: number };
  streakDays: number;
}

/** WS-10 replaces this with the derived LearnerState (streak) and the Heute plan (minutes). */
export function useDailyStatus(): DailyStatusData {
  return { goal: { done: 0, target: 10 }, streakDays: 0 };
}
