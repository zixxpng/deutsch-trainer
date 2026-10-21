// Comfort settings (WS-01, task 1.6): the learner's theme, font size, contrast, motion and spacing choices, and how
// each maps to an attribute on <html>. tokens.css and base.css react to the attributes; nothing else changes.
// Pure data and functions so the app's store, the pre-paint script and the tests share one definition.

export type ThemeChoice = "system" | "light" | "dark";
export type FontSizeChoice = "s" | "m" | "l" | "xl";
export type ContrastChoice = "standard" | "high";
export type MotionChoice = "system" | "reduce";
export type SpacingChoice = "standard" | "wide";

export interface ComfortPrefs {
  theme: ThemeChoice;
  fontSize: FontSizeChoice;
  contrast: ContrastChoice;
  motion: MotionChoice;
  spacing: SpacingChoice;
}

export type ComfortKey = keyof ComfortPrefs;

/**
 * The defaults. Light is the default theme (owner decision 10, 2026-10-21): a learner whose device is dark still
 * starts in light and can choose "System" or "Dunkel". Stored choices, "System" included, are kept as they are.
 */
export const DEFAULT_COMFORT: Readonly<ComfortPrefs> = Object.freeze({
  theme: "light",
  fontSize: "m",
  contrast: "standard",
  motion: "system",
  spacing: "standard",
});

/** Every allowed value per setting, in display order. */
export const COMFORT_VALUES: { readonly [K in ComfortKey]: readonly ComfortPrefs[K][] } = {
  theme: ["system", "light", "dark"],
  fontSize: ["s", "m", "l", "xl"],
  contrast: ["standard", "high"],
  motion: ["system", "reduce"],
  spacing: ["standard", "wide"],
};

/**
 * The attribute each setting sets on <html>, and its value per choice. A choice without a value removes the
 * attribute; for every setting but the theme that is the default. The theme's default, light, is the attribute
 * `data-theme="light"` (index.html carries it too), because no attribute means "follow the system" in tokens.css.
 * `data-theme` and `data-motion` are the hooks tokens.css has had since task 1.1.
 */
export const COMFORT_ATTRIBUTES: {
  readonly [K in ComfortKey]: { readonly name: string; readonly values: Partial<Record<ComfortPrefs[K], string>> };
} = {
  theme: { name: "data-theme", values: { light: "light", dark: "dark" } },
  fontSize: { name: "data-font-size", values: { s: "s", l: "l", xl: "xl" } },
  contrast: { name: "data-contrast", values: { high: "high" } },
  motion: { name: "data-motion", values: { reduce: "reduce" } },
  spacing: { name: "data-spacing", values: { wide: "wide" } },
};

export const COMFORT_KEYS = Object.keys(COMFORT_ATTRIBUTES) as ComfortKey[];

/**
 * Root font size per choice, as base.css sets it. Type, spacing and touch targets are in rem, so the whole
 * interface scales with it (and with the browser's own font size, which these percentages multiply).
 */
export const FONT_SIZE_PERCENT: Readonly<Record<FontSizeChoice, number>> = { s: 93.75, m: 100, l: 112.5, xl: 125 };

/** localStorage key of the pre-paint mirror (see apps/web/src/app/comfort.ts). */
export const COMFORT_STORAGE_KEY = "dt-comfort";
/** Key in the platform settings table (the source of truth). */
export const COMFORT_SETTINGS_KEY = "comfort";

function isChoice<K extends ComfortKey>(key: K, value: unknown): value is ComfortPrefs[K] {
  return (COMFORT_VALUES[key] as readonly unknown[]).includes(value);
}

/**
 * Reads stored prefs written by any app version: unknown or invalid fields fall back to their default, so one bad
 * value never resets the others. Returns undefined when the input is not an object at all.
 */
export function parseComfort(input: unknown): ComfortPrefs | undefined {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return undefined;
  const raw = input as Record<string, unknown>;
  const out: Record<ComfortKey, string> = { ...DEFAULT_COMFORT };
  for (const key of COMFORT_KEYS) {
    const value = raw[key];
    if (isChoice(key, value)) out[key] = value;
  }
  return out as ComfortPrefs;
}

/** Zod-compatible validator for SettingsRepository.get (a value that does not parse reads as undefined). */
export const comfortValidator = {
  safeParse(v: unknown): { success: true; data: ComfortPrefs } | { success: false } {
    const data = parseComfort(v);
    return data ? { success: true, data } : { success: false };
  },
};

export function sameComfort(a: ComfortPrefs, b: ComfortPrefs): boolean {
  return COMFORT_KEYS.every((k) => a[k] === b[k]);
}

/** The attributes for a set of prefs: name → value, or null to remove it. */
export function comfortAttributes(prefs: ComfortPrefs): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const key of COMFORT_KEYS) {
    const { name, values } = COMFORT_ATTRIBUTES[key];
    out[name] = (values as Record<string, string | undefined>)[prefs[key]] ?? null;
  }
  return out;
}

/** Minimal element interface, so the function also runs against a fake in Node tests. */
export interface AttributeTarget {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

/** Sets the comfort attributes on <html> (or any element). The change applies on the next frame, no reload. */
export function applyComfort(root: AttributeTarget, prefs: ComfortPrefs): void {
  for (const [name, value] of Object.entries(comfortAttributes(prefs))) {
    if (value === null) root.removeAttribute(name);
    else root.setAttribute(name, value);
  }
}

/**
 * A tiny classic script for the top of <head>: reads the localStorage mirror synchronously and sets the attributes
 * before the stylesheet paints, so a stored "Dunkel" or "XL" never flashes the default first. Every setting without a
 * valid stored value gets its default, so the light default holds without storage too. It is generated from
 * COMFORT_ATTRIBUTES and DEFAULT_COMFORT, so it cannot drift from applyComfort. Errors (no storage, private mode, bad
 * JSON) are swallowed: the page then starts with the defaults and the app's store applies the device settings once
 * loaded.
 */
export function prepaintScript(): string {
  const spec = JSON.stringify(
    COMFORT_KEYS.map((key) => [key, COMFORT_ATTRIBUTES[key].name, COMFORT_ATTRIBUTES[key].values, COMFORT_VALUES[key]]),
  );
  return [
    "(function(){var p={},r=document.documentElement,",
    `d=${spec},`,
    `f=${JSON.stringify(DEFAULT_COMFORT)};`,
    `try{var s=localStorage.getItem(${JSON.stringify(COMFORT_STORAGE_KEY)});if(s){s=JSON.parse(s);if(s&&typeof s==='object')p=s}}catch(e){}`,
    "for(var i=0;i<d.length;i++){var v=p[d[i][0]],m=d[i][2];",
    "if(d[i][3].indexOf(v)<0)v=f[d[i][0]];",
    "if(Object.prototype.hasOwnProperty.call(m,v))r.setAttribute(d[i][1],m[v]);else r.removeAttribute(d[i][1])}",
    "})();",
  ].join("");
}
