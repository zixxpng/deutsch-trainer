// Comfort settings store (WS-01, task 1.6): applies the learner's theme, font size, contrast, motion and spacing
// choices to <html> instantly and keeps them on the device.
//
// Where the values live:
// - Source of truth: the platform settings table (IndexedDB, key "comfort"), so backups carry them and WS-09's
//   "Alle Daten löschen" can remove them.
// - Pre-paint mirror: localStorage "dt-comfort". IndexedDB is asynchronous, so the inline script at the top of
//   <head> (prepaintScript() from @dt/ui, injected by the comfortPrepaint Vite plugin) reads this mirror
//   synchronously and sets the <html> attributes before the first paint: no flash of the wrong theme or size.
//   It is a per-device convenience: every read and write is wrapped, and the app works without it.
// - At start the store reads the mirror (what the page already shows), then loads the settings table and, when it
//   differs, applies the stored value and refreshes the mirror. A value missing from the table but present in the
//   mirror is written back (self-healing after a failed write). A change the learner makes before the table loads
//   wins over the stored one.

import {
  type AttributeTarget,
  COMFORT_SETTINGS_KEY,
  COMFORT_STORAGE_KEY,
  type ComfortPrefs,
  DEFAULT_COMFORT,
  applyComfort,
  comfortValidator,
  parseComfort,
  sameComfort,
} from "@dt/ui";

/** The part of @dt/platform's SettingsRepository the store needs. */
export interface ComfortSettingsRepo {
  get(key: string, schema: typeof comfortValidator): Promise<ComfortPrefs | undefined>;
  set(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ComfortStoreEnv {
  root: AttributeTarget;
  /** localStorage, or a getter that may throw (blocked storage). */
  storage: () => StorageLike | undefined;
  /** The settings table, or null when the device has no usable IndexedDB. */
  settings: () => Promise<ComfortSettingsRepo | null>;
  /** Called after every apply, e.g. to update the theme-color meta. */
  afterApply?: (prefs: ComfortPrefs) => void;
}

export interface ComfortStore {
  get(): ComfortPrefs;
  subscribe(listener: () => void): () => void;
  /** Applies at once, mirrors to localStorage, and saves to the settings table. */
  set(next: ComfortPrefs): Promise<void>;
  /** Loads the settings table and applies it (at start, and after a backup restore). */
  load(): Promise<void>;
  /** Back to the defaults, removing the stored value and the mirror (for "Alle Daten löschen"). */
  reset(): Promise<void>;
  /** Re-reads the mirror; used when another tab changed the settings. */
  syncFromMirror(): void;
}

function readMirror(env: ComfortStoreEnv): ComfortPrefs | undefined {
  try {
    const raw = env.storage()?.getItem(COMFORT_STORAGE_KEY);
    return raw ? parseComfort(JSON.parse(raw)) : undefined;
  } catch {
    return undefined;
  }
}

function writeMirror(env: ComfortStoreEnv, prefs: ComfortPrefs | undefined): void {
  try {
    const storage = env.storage();
    if (!storage) return;
    if (prefs === undefined || sameComfort(prefs, DEFAULT_COMFORT)) storage.removeItem(COMFORT_STORAGE_KEY);
    else storage.setItem(COMFORT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage blocked or full: the attributes still apply; only the pre-paint shortcut is lost.
  }
}

async function repo(env: ComfortStoreEnv): Promise<ComfortSettingsRepo | null> {
  try {
    return await env.settings();
  } catch {
    return null;
  }
}

export function createComfortStore(env: ComfortStoreEnv): ComfortStore {
  let current: ComfortPrefs = readMirror(env) ?? { ...DEFAULT_COMFORT };
  /** Bumped by every learner change, so a slower load never overwrites a newer choice. */
  let revision = 0;
  const listeners = new Set<() => void>();

  const apply = (next: ComfortPrefs) => {
    current = next;
    applyComfort(env.root, next);
    env.afterApply?.(next);
    for (const l of listeners) l();
  };

  // Sync the attributes with the mirror (the pre-paint script normally did this already).
  apply(current);

  return {
    get: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async set(next) {
      const prefs = parseComfort(next) ?? { ...DEFAULT_COMFORT };
      revision++;
      apply(prefs);
      writeMirror(env, prefs);
      const settings = await repo(env);
      await settings?.set(COMFORT_SETTINGS_KEY, prefs).catch(() => undefined);
    },
    async load() {
      const started = revision;
      const settings = await repo(env);
      if (!settings) return;
      const stored = await settings.get(COMFORT_SETTINGS_KEY, comfortValidator).catch(() => undefined);
      if (revision !== started) return;
      if (stored === undefined) {
        if (!sameComfort(current, DEFAULT_COMFORT))
          await settings.set(COMFORT_SETTINGS_KEY, current).catch(() => undefined);
        return;
      }
      writeMirror(env, stored);
      if (!sameComfort(stored, current)) apply(stored);
    },
    async reset() {
      revision++;
      apply({ ...DEFAULT_COMFORT });
      writeMirror(env, undefined);
      const settings = await repo(env);
      await settings?.remove(COMFORT_SETTINGS_KEY).catch(() => undefined);
    },
    syncFromMirror() {
      const mirrored = readMirror(env) ?? { ...DEFAULT_COMFORT };
      if (!sameComfort(mirrored, current)) {
        revision++;
        apply(mirrored);
      }
    },
  };
}
