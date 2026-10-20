// Learner settings through the platform, with change notifications so every screen that shows a setting updates
// when another one writes it (or when a restore or "Alle Daten löschen" replaces them all).

import type { Validator, WebPlatform } from "@dt/platform";

type Listener = (key: string | null) => void;
const listeners = new Set<Listener>();

/** key: the setting that changed; null: all of them may have changed (restore, delete, legacy import). */
export function onSettingsChanged(cb: Listener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function notifySettingsChanged(key: string | null = null): void {
  for (const l of listeners) l(key);
}

/** Writes a setting and tells every `useSetting` reading it. Use this instead of `store.settings.set`. */
export async function writeSetting(platform: WebPlatform, key: string, value: unknown): Promise<void> {
  await platform.store.settings.set(key, value);
  notifySettingsChanged(key);
}

export async function readSetting<T>(
  platform: WebPlatform,
  key: string,
  schema: Validator<T>,
  fallback: T,
): Promise<T> {
  return (await platform.store.settings.get(key, schema)) ?? fallback;
}
