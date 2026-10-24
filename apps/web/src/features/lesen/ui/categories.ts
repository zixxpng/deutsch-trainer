// The highlighter's colours, the learner's own system from their study notes: orange Nomen, green Verben, blue
// Adjektive, pink Wendungen, yellow Wichtig. Verbs keep green on purpose (the learner's convention), with the label
// and their own underline, so it never reads as "right". Each colour has a second cue: its underline style.

import type { MarkCategory } from "@dt/daily";

export interface CategoryStyle {
  /** The highlight in the text: a soft tint and an underline in the colour. */
  mark: string;
  /** A filled dot or pill in the colour (legend, pen, chips). */
  dot: string;
  /** The tint alone (a selected pen, a list row). */
  soft: string;
}

export const CATEGORY_STYLE: Record<MarkCategory, CategoryStyle> = {
  nomen: {
    mark: "bg-[color-mix(in_oklab,var(--color-kurs)_22%,transparent)] underline decoration-kurs decoration-2 underline-offset-[0.22em]",
    dot: "bg-kurs",
    soft: "bg-kurs-soft",
  },
  verb: {
    mark: "bg-[color-mix(in_oklab,var(--color-ok)_20%,transparent)] underline decoration-ok decoration-double underline-offset-[0.2em]",
    dot: "bg-ok",
    soft: "bg-ok-soft",
  },
  adjektiv: {
    mark: "bg-[color-mix(in_oklab,var(--color-ueben)_20%,transparent)] underline decoration-ueben decoration-dotted decoration-2 underline-offset-[0.22em]",
    dot: "bg-ueben",
    soft: "bg-ueben-soft",
  },
  wendung: {
    mark: "bg-[color-mix(in_oklab,var(--color-medien)_20%,transparent)] underline decoration-medien decoration-wavy underline-offset-[0.22em]",
    dot: "bg-medien",
    soft: "bg-medien-soft",
  },
  wichtig: {
    mark: "bg-hl-soft underline decoration-kurs decoration-dashed underline-offset-[0.22em]",
    dot: "bg-hl",
    soft: "bg-hl-soft",
  },
};
