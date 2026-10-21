// Where Üben, Kurs and Heute keep the learner's progress: the event log and a few settings in IndexedDB through
// @dt/platform (WS-09). The platform (Dexie, about 30 KB gzip) is loaded on first use, so the initial bundle stays
// small. When the browser refuses IndexedDB (private windows in some browsers), practice still works for the visit
// and the pages say that progress is not kept.

import type { LearningEvent } from "@dt/core";
import { buildTarget } from "../../../target.js";

export interface PracticeStorage {
  /** False when nothing survives a reload (IndexedDB unavailable). */
  readonly persistent: boolean;
  append(events: LearningEvent | LearningEvent[]): Promise<void>;
  /** The whole event log in order. */
  events(): Promise<LearningEvent[]>;
  getSetting(key: string): Promise<unknown>;
  setSetting(key: string, value: unknown): Promise<void>;
}

/** Fallback for the visit when the device refuses storage. */
export function memoryStorage(): PracticeStorage {
  const log: LearningEvent[] = [];
  const settings = new Map<string, unknown>();
  return {
    persistent: false,
    async append(e) {
      log.push(...(Array.isArray(e) ? e : [e]));
    },
    async events() {
      return [...log];
    },
    async getSetting(key) {
      return settings.get(key);
    },
    async setSetting(key, value) {
      settings.set(key, value);
    },
  };
}

let storage: Promise<PracticeStorage> | null = null;

export function practiceStorage(): Promise<PracticeStorage> {
  storage ??= (async () => {
    try {
      const { createWebPlatform } = await import("@dt/platform");
      const platform = await createWebPlatform({ target: buildTarget });
      const { store } = platform;
      return {
        persistent: true,
        append: (e) => store.append(e),
        events: () => store.query({}),
        getSetting: (key) => store.settings.get(key),
        setSetting: (key, value) => store.settings.set(key, value),
      } satisfies PracticeStorage;
    } catch {
      return memoryStorage();
    }
  })();
  return storage;
}

/** Tests only: start over with a given storage. */
export function setPracticeStorageForTests(s: PracticeStorage | null): void {
  storage = s ? Promise.resolve(s) : null;
}
