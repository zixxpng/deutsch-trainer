// Install prompt (WS-01, task 1.8). Chrome and Edge fire `beforeinstallprompt` once, early, on any page; the shell
// starts listening at boot so the Profil screen (WS-09, task 9.5) can offer "App installieren" later with
// useInstallPrompt() and the InstallCard from @dt/ui. iOS has no such event: the card explains "Zum Home-Bildschirm".

import type { InstallState } from "@dt/ui";
import { useSyncExternalStore } from "react";

/** The non-standard event Chromium fires when the app can be installed. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

export interface InstallEnvironment extends EventTarget {
  matchMedia?: (query: string) => { matches: boolean };
  navigator?: { userAgent?: string; maxTouchPoints?: number; standalone?: boolean };
}

export interface InstallStore {
  getState: () => InstallState;
  subscribe: (onChange: () => void) => () => void;
  /** Shows the browser's install dialog; resolves with the learner's choice. */
  install: () => Promise<InstallOutcome>;
}

export function isStandalone(env: InstallEnvironment): boolean {
  return Boolean(env.matchMedia?.("(display-mode: standalone)").matches || env.navigator?.standalone);
}

export function isIos(env: InstallEnvironment): boolean {
  const ua = env.navigator?.userAgent ?? "";
  // iPadOS reports a Mac; it has touch points, a Mac has none.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (env.navigator?.maxTouchPoints ?? 0) > 1);
}

export function createInstallStore(env: InstallEnvironment): InstallStore {
  let deferred: BeforeInstallPromptEvent | null = null;
  let installed = isStandalone(env);
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const l of listeners) l();
  };

  env.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // keep the mini-infobar away; the Profil screen offers it at a good moment
    deferred = event as BeforeInstallPromptEvent;
    emit();
  });
  env.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    emit();
  });

  return {
    getState: () => (installed ? "installed" : deferred ? "available" : isIos(env) ? "ios" : "unavailable"),
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    install: async () => {
      const event = deferred;
      if (!event) return "unavailable";
      deferred = null; // the event can be used only once
      await event.prompt();
      const { outcome } = await event.userChoice;
      emit();
      return outcome;
    },
  };
}

let store: InstallStore | null = null;

/** The app-wide store; the first call (from the shell at boot) starts listening. */
export function installStore(): InstallStore {
  store ??= createInstallStore(window as unknown as InstallEnvironment);
  return store;
}

/** For the Profil screen: whether the app can be installed here, and the function that asks. */
export function useInstallPrompt(): { state: InstallState; install: () => Promise<InstallOutcome> } {
  const s = installStore();
  const state = useSyncExternalStore(s.subscribe, s.getState, () => "unavailable" as const);
  return { state, install: s.install };
}
