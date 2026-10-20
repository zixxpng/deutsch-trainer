// When to tell the learner about a new version or about offline readiness. Pure, so the rule is testable: never
// interrupt a session screen (an exercise round, a role-play, a review); the message waits until it ends, and the
// new version is only applied when the learner presses "Neu laden".

export type PwaNotice = "update" | "offline-ready";

export interface UpdateController {
  /** The service worker found a new version that waits for the learner. */
  needRefresh: () => void;
  /** The app is cached and works offline from now on (first install). */
  offlineReady: () => void;
  /** The shell enters or leaves session mode. */
  setSessionActive: (active: boolean) => void;
}

export function createUpdateController(notify: (notice: PwaNotice) => void): UpdateController {
  let session = false;
  const pending = new Set<PwaNotice>();
  const shown = new Set<PwaNotice>();
  const flush = () => {
    if (session) return;
    for (const notice of ["update", "offline-ready"] as const) {
      if (!pending.has(notice) || shown.has(notice)) continue;
      pending.delete(notice);
      shown.add(notice);
      notify(notice);
    }
  };
  return {
    needRefresh: () => {
      pending.add("update");
      flush();
    },
    offlineReady: () => {
      pending.add("offline-ready");
      flush();
    },
    setSessionActive: (active) => {
      session = active;
      flush();
    },
  };
}
