// The app's comfort settings (WS-01, task 1.6): the browser singleton of the comfort store, a hook, and the
// connected <ComfortSettings /> section that WS-09 places in the Profil screen ("Einstellungen").

import { COMFORT_STORAGE_KEY, type ComfortPrefs, ComfortSettingsForm, Section, uiStrings } from "@dt/ui";
import { useSyncExternalStore } from "react";
import { createComfortStore } from "./comfort.js";
import { getPlatform } from "./platform.js";
import { useMediaQuery } from "./useMediaQuery.js";

/** The original theme-color values (per colour scheme), restored when the theme follows the system again. */
const themeColorDefaults = new WeakMap<HTMLMetaElement, string>();

/** Status bar and title bar follow an explicit theme choice, not only the system scheme. */
function updateThemeColor(prefs: ComfortPrefs) {
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (metas.length === 0) return;
  const bg =
    prefs.theme === "system" ? "" : getComputedStyle(document.documentElement).getPropertyValue("--color-bg").trim();
  for (const meta of metas) {
    if (!themeColorDefaults.has(meta)) themeColorDefaults.set(meta, meta.content);
    meta.content = bg || (themeColorDefaults.get(meta) ?? meta.content);
  }
}

function localStorageOrUndefined(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** The one comfort store of this page. */
export const comfortStore = createComfortStore({
  root: document.documentElement,
  storage: localStorageOrUndefined,
  settings: async () => (await getPlatform())?.store.settings ?? null,
  afterApply: updateThemeColor,
});

let started = false;

/**
 * Loads the stored settings and follows changes from other tabs. Called once from main.tsx after the first render;
 * the pre-paint script has already applied the mirrored values by then.
 */
export function startComfort(): void {
  if (started) return;
  started = true;
  void comfortStore.load();
  window.addEventListener("storage", (e) => {
    if (e.key === COMFORT_STORAGE_KEY || e.key === null) comfortStore.syncFromMirror();
  });
}

/** Current comfort settings and a setter that applies and stores them. */
export function useComfort(): [ComfortPrefs, (next: ComfortPrefs) => void] {
  const prefs = useSyncExternalStore(comfortStore.subscribe, comfortStore.get, comfortStore.get);
  return [prefs, (next) => void comfortStore.set(next)];
}

export interface ComfortSettingsProps {
  /** Heading level of the section title "Darstellung"; 2 on a settings page, 3 inside a group. */
  headingLevel?: 2 | 3;
  /** The settings layout of Section (heading beside the panel from 1024 px). */
  aside?: boolean;
  className?: string;
}

/**
 * Theme, font size, motion, high contrast and wider spacing, applied instantly and kept on this device.
 * Place it in Profil → Einstellungen: `<ComfortSettings />`.
 */
export function ComfortSettings({ headingLevel = 2, aside, className }: ComfortSettingsProps) {
  const [prefs, setPrefs] = useComfort();
  const systemReduces = useMediaQuery("(prefers-reduced-motion: reduce)");
  return (
    <Section
      title={uiStrings.comfort.title}
      description={uiStrings.comfort.description}
      level={headingLevel}
      {...(aside ? { aside } : {})}
      {...(className ? { className } : {})}
    >
      <div className="rounded-lg bg-surface shadow-card p-4 md:p-5">
        <ComfortSettingsForm value={prefs} onChange={setPrefs} systemReducesMotion={systemReduces} />
      </div>
    </Section>
  );
}
