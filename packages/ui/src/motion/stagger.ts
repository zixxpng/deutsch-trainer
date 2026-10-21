// List stagger on first load only (WS-01, task 1.4). The `stagger` utility in tokens.css animates the children; this
// decides when it is on: on the first mount (and, with a key, only the first time that key mounts in this visit),
// and only until the children have risen, so rows added later appear without animation.

import { useEffect, useState } from "react";

/** Longest stagger: the eighth child's delay (1.75 × 120 ms) plus a rise (180 ms), with a margin. */
export const STAGGER_WINDOW_MS = 600;

const seenKeys = new Set<string>();

/** Whether a list should stagger on this mount (pure; the key is marked as seen after mounting). */
export function shouldStagger(stagger: boolean | string | undefined, seen: ReadonlySet<string> = seenKeys): boolean {
  if (!stagger) return false;
  return stagger === true || !seen.has(stagger);
}

/** Forgets the keys (tests). */
export function resetStaggerKeys(): void {
  seenKeys.clear();
}

export function useFirstLoadStagger(stagger: boolean | string | undefined): boolean {
  const [on, setOn] = useState(() => shouldStagger(stagger));
  useEffect(() => {
    if (typeof stagger === "string") seenKeys.add(stagger);
  }, [stagger]);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setOn(false), STAGGER_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [on]);
  return on;
}
