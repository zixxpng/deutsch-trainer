// Section hues (design v3): each of the five sections has a hue for its icon, its data marks and a leading stripe,
// plus a soft tint for an active row or a small identity band. Tailwind only generates classes it can read in the
// source, so every class is spelled out here once; components take a `tone` and look its classes up.

export type SectionTone = "heute" | "kurs" | "ueben" | "medien" | "sprechen";

export const SECTION_TONES: readonly SectionTone[] = ["heute", "kurs", "ueben", "medien", "sprechen"];

export interface ToneClasses {
  /** The hue as text colour: icons (lucide uses currentColor). */
  icon: string;
  /** The hue as a fill: stripes, bars, meter fills. */
  mark: string;
  /** The soft tint: active nav rows, identity bands. Ink text stays readable on it. */
  soft: string;
  /** The hue as a border colour (left stripe on a row). */
  border: string;
  /** The hue as an SVG stroke (rings). */
  stroke: string;
}

export const TONE_CLASSES: Readonly<Record<SectionTone, ToneClasses>> = {
  heute: {
    icon: "text-heute",
    mark: "bg-heute",
    soft: "bg-heute-soft",
    border: "border-heute",
    stroke: "stroke-heute",
  },
  kurs: { icon: "text-kurs", mark: "bg-kurs", soft: "bg-kurs-soft", border: "border-kurs", stroke: "stroke-kurs" },
  ueben: {
    icon: "text-ueben",
    mark: "bg-ueben",
    soft: "bg-ueben-soft",
    border: "border-ueben",
    stroke: "stroke-ueben",
  },
  medien: {
    icon: "text-medien",
    mark: "bg-medien",
    soft: "bg-medien-soft",
    border: "border-medien",
    stroke: "stroke-medien",
  },
  sprechen: {
    icon: "text-sprechen",
    mark: "bg-sprechen",
    soft: "bg-sprechen-soft",
    border: "border-sprechen",
    stroke: "stroke-sprechen",
  },
};

export function toneClasses(tone: SectionTone | undefined): ToneClasses | undefined {
  return tone ? TONE_CLASSES[tone] : undefined;
}

/**
 * Props that make an element and everything inside it use a section's hue as the data hue (`bg-data`, `text-data`,
 * meters, week strip, step progress): tokens.css maps `data-section` to the hue.
 */
export function sectionScope(tone: SectionTone | undefined): { "data-section"?: SectionTone } {
  return tone ? { "data-section": tone } : {};
}
