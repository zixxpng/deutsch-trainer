import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { type Practice, loadPractice } from "./practice.js";

export type PracticeStatus =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "ready"; practice: Practice };

const noop = () => () => {};

/** The practice runtime for a page; re-renders when progress or settings change. */
export function usePractice(): PracticeStatus {
  const [practice, setPractice] = useState<Practice | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    void attempt;
    let live = true;
    setFailed(false);
    loadPractice().then(
      (p) => live && setPractice(p),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  useSyncExternalStore(practice ? practice.subscribe : noop, practice ? practice.version : () => 0, () => 0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (practice) return { status: "ready", practice };
  return failed ? { status: "error", retry } : { status: "loading" };
}
