// Every foreground/background pair the design system allows, with its WCAG 2.2 AA minimum.
// Text needs 4.5:1 (1.4.3); focus rings, control borders and progress fills need 3:1 (1.4.11).
// A pair that is not listed here is not allowed (for example ink-3 on surface-3, or ink-2 on hl).
// test/tokens.test.ts checks every pair in light and dark; the report is contrast-report.md.

export interface ContrastPair {
  fg: string;
  bg: string;
  min: 4.5 | 3;
  use: string;
}

const TEXT = 4.5;
const NON_TEXT = 3;

const toned = [
  "bg",
  "surface",
  "surface-2",
  "surface-3",
  "hl-soft",
  "ok-soft",
  "bad-soft",
  "der",
  "die",
  "das",
  "brand-soft",
  "blush",
];
/** The five section hues (design v3); Heute is an alias of the brand hue. */
export const SECTION_HUES = ["heute", "kurs", "ueben", "medien", "sprechen"] as const;
const sectionSoft = SECTION_HUES.map((s) => `${s}-soft`);
const grounds = ["bg", "surface", "surface-2"];

function each(fgs: string[], bgs: string[], min: 4.5 | 3, use: string): ContrastPair[] {
  return fgs.flatMap((fg) => bgs.map((bg) => ({ fg, bg, min, use })));
}

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  ...each(["ink"], [...toned, ...sectionSoft], TEXT, "Body text and headings"),
  ...each(["ink-2"], [...toned, ...sectionSoft], TEXT, "Secondary text"),
  ...each(["ink-3"], ["bg", "surface", "surface-2"], TEXT, "Tertiary text: hints, placeholders"),
  ...each(["on-ink"], ["ink"], TEXT, "Inverted chip, tooltip"),
  ...each(["hl-ink"], ["hl"], TEXT, "Text on the highlighter: mark, current step"),
  ...each(["brand"], [...grounds, "brand-soft"], TEXT, "Links and brand-coloured text"),
  ...each(["on-brand"], ["brand"], TEXT, "Primary button, selected option"),
  ...each(["on-hero", "on-hero-2"], ["hero", "hero-glow"], TEXT, "Text on the dark hero panel (both ends of its glow)"),
  ...each(["ok"], ["bg", "surface", "surface-2", "ok-soft"], TEXT, "Success text and icons"),
  ...each(["bad"], ["bg", "surface", "surface-2", "bad-soft"], TEXT, "Error text and icons"),
  ...each(["on-ok"], ["ok"], TEXT, "Text on a solid success fill"),
  ...each(["on-bad"], ["bad"], TEXT, "Text on a solid error fill"),
  ...each(["der-ink"], ["der", "bg", "surface"], TEXT, "Article der, coloured"),
  ...each(["die-ink"], ["die", "bg", "surface"], TEXT, "Article die, coloured"),
  ...each(["das-ink"], ["das", "bg", "surface"], TEXT, "Article das, coloured"),
  ...each(["focus"], ["bg", "surface", "surface-2", "surface-3", "brand-soft", ...sectionSoft], NON_TEXT, "Focus ring"),
  ...each(["line-strong"], ["bg", "surface", "surface-2"], NON_TEXT, "Input and control borders"),
  ...each(["ink", "ok", "brand", "data"], ["surface-3"], NON_TEXT, "Progress fill on its track"),
  ...SECTION_HUES.flatMap((s) =>
    each([s], [...grounds, "surface-3", `${s}-soft`], NON_TEXT, "Section icon, stripe and data marks"),
  ),
];

/**
 * Hues that must stay apart (design v3), measured as OKLab distance in every palette. Colour is never the only signal
 * (articles always carry their word, feedback its icon and text), but a section's marks should not be taken for a
 * right or wrong answer, and on the screens that show articles (Kurs, Üben, Medien) not for an article either.
 */
export interface DistinctPair {
  a: string;
  b: string;
  min: number;
  use: string;
}

const FEEDBACK = ["ok", "bad"];
const ARTICLES = ["der-ink", "die-ink", "das-ink"];
const WITH_ARTICLES = ["kurs", "ueben", "medien"];

function apart(as: readonly string[], bs: readonly string[], min: number, use: string): DistinctPair[] {
  return as.flatMap((a) => bs.filter((b) => b !== a).map((b) => ({ a, b, min, use })));
}

export const DISTINCT_PAIRS: readonly DistinctPair[] = [
  ...apart(["brand", ...SECTION_HUES.slice(1)], [...FEEDBACK, "hl"], 0.1, "Not taken for feedback or the highlighter"),
  ...apart(WITH_ARTICLES, ARTICLES, 0.08, "Not taken for an article colour"),
  ...SECTION_HUES.flatMap((s, i) =>
    SECTION_HUES.slice(i + 1).map((t) => ({ a: s, b: t, min: 0.08, use: "Sections tell apart" })),
  ),
];
