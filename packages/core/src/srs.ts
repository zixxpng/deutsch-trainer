// Section 6: Spaced repetition types

export interface CardState {
  due: number;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  state: "new" | "learning" | "review" | "relearning";
  last?: number | undefined;
}

export interface Scheduler {
  next(state: CardState | null, rating: 1 | 2 | 3 | 4, now: number): CardState;
  retrievability(state: CardState, now: number): number;
  isDue(state: CardState, now: number): boolean;
}
