// The learner's avatar (Lavendel live): one of the animals in AVATARS, picked in Profil. A personal touch with no
// personal data: it stays in this browser's localStorage ("dt-avatar") and is never sent anywhere. The owl is the
// default until the learner picks another one.

import { type AvatarName, isAvatarName } from "@dt/ui";
import { useSyncExternalStore } from "react";

const KEY = "dt-avatar";
const DEFAULT: AvatarName = "owl";
const listeners = new Set<() => void>();

function read(): AvatarName {
  try {
    const value = window.localStorage.getItem(KEY);
    return isAvatarName(value) ? value : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

export function setAvatar(name: AvatarName): void {
  try {
    window.localStorage.setItem(KEY, name);
  } catch {
    // Blocked storage: the choice lasts until the page closes.
  }
  current = name;
  for (const l of listeners) l();
}

let current: AvatarName | undefined;

/** "Alle Daten löschen": forget the choice, back to the owl. */
export function resetAvatar(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Blocked storage: nothing was kept.
  }
  current = DEFAULT;
  for (const l of listeners) l();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAvatar(): AvatarName {
  return useSyncExternalStore(
    subscribe,
    () => {
      current ??= read();
      return current;
    },
    () => DEFAULT,
  );
}
