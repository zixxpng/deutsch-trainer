// Short counts at the end of the rail rows ("3 fällig", "Kap. 2", "57"). A page that knows its figure reports it;
// the shell also fills Heute and Kurs from the practice runtime once the page is idle. Nothing is invented: a
// section without a known figure shows no badge.

import { useSyncExternalStore } from "react";
import type { SectionId } from "./ia.js";

type Badges = Partial<Record<SectionId, string>>;

let badges: Badges = {};
const listeners = new Set<() => void>();

export function reportBadge(section: SectionId, text: string | undefined): void {
  if (badges[section] === text) return;
  badges = { ...badges, [section]: text };
  for (const cb of listeners) cb();
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const get = () => badges;

export function useBadges(): Badges {
  return useSyncExternalStore(subscribe, get, get);
}

/** Fills the Heute and Kurs badges from the practice runtime, loaded after first paint (its own chunk). */
export function primeBadges(): void {
  void Promise.all([import("../features/ueben/data/practice.js"), import("@dt/engine/light")])
    .then(async ([{ loadPractice }, { clockAt }]) => {
      const p = await loadPractice();
      const update = () => {
        const due = p.engine().dueCount(p.state(), clockAt(Date.now()));
        reportBadge("heute", due > 0 ? `${due} fällig` : undefined);
        const n = /-(\d+)$/.exec(p.course().lastChapter ?? "")?.[1];
        reportBadge("kurs", n ? `Kap. ${n}` : undefined);
      };
      update();
      p.subscribe(update);
    })
    .catch(() => undefined);
}
