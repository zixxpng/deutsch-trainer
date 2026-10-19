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

const toned = ["bg", "surface", "surface-2", "surface-3", "hl-soft", "ok-soft", "bad-soft", "der", "die", "das"];

function each(fgs: string[], bgs: string[], min: 4.5 | 3, use: string): ContrastPair[] {
  return fgs.flatMap((fg) => bgs.map((bg) => ({ fg, bg, min, use })));
}

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  ...each(["ink"], toned, TEXT, "Body text and headings"),
  ...each(["ink-2"], toned, TEXT, "Secondary text"),
  ...each(["ink-3"], ["bg", "surface", "surface-2"], TEXT, "Tertiary text: hints, placeholders"),
  ...each(["on-ink"], ["ink"], TEXT, "Primary button, selected chip"),
  ...each(["hl-ink"], ["hl"], TEXT, "Text on the highlighter: mark, current step"),
  ...each(["ok"], ["bg", "surface", "surface-2", "ok-soft"], TEXT, "Success text and icons"),
  ...each(["bad"], ["bg", "surface", "surface-2", "bad-soft"], TEXT, "Error text and icons"),
  ...each(["on-ok"], ["ok"], TEXT, "Text on a solid success fill"),
  ...each(["on-bad"], ["bad"], TEXT, "Text on a solid error fill"),
  ...each(["der-ink"], ["der", "bg", "surface"], TEXT, "Article der, coloured"),
  ...each(["die-ink"], ["die", "bg", "surface"], TEXT, "Article die, coloured"),
  ...each(["das-ink"], ["das", "bg", "surface"], TEXT, "Article das, coloured"),
  ...each(["focus"], ["bg", "surface", "surface-2", "surface-3"], NON_TEXT, "Focus ring"),
  ...each(["line-strong"], ["bg", "surface", "surface-2"], NON_TEXT, "Input and control borders"),
  ...each(["ink", "ok"], ["surface-3"], NON_TEXT, "Progress fill on its track"),
];
