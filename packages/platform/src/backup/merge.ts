import type { CardState } from "@dt/core";

/**
 * Merge rules for "Zusammenführen" (restore with mode "merge"):
 * - events: a set by id (the log is append-only, so the same id is the same event);
 * - card states: per card id, the newer state wins (see isNewerCardState);
 * - notes, settings, listening feedback, scenario history: what this device already has stays, the backup fills gaps;
 * - read articles: union.
 */

/**
 * True when `a` reflects more learning than `b`: a later last review, then more reviews, then more lapses, then a
 * later due date. FSRS states only move forward with reviews, so this orders two copies of the same card.
 */
export function isNewerCardState(a: CardState, b: CardState): boolean {
  const order: [number, number][] = [
    [a.last ?? Number.NEGATIVE_INFINITY, b.last ?? Number.NEGATIVE_INFINITY],
    [a.reps, b.reps],
    [a.lapses, b.lapses],
    [a.due, b.due],
  ];
  for (const [x, y] of order) if (x !== y) return x > y;
  return false;
}

/** Ids from `incoming` whose state should replace (or fill in) the local one. */
export function cardStatesToTake(
  local: Record<string, CardState | undefined>,
  incoming: Record<string, CardState>,
): string[] {
  return Object.keys(incoming).filter((id) => {
    const mine = local[id];
    const theirs = incoming[id] as CardState;
    return mine === undefined || isNewerCardState(theirs, mine);
  });
}
