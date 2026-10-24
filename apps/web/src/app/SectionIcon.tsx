// The icon of a section in its hue (design v3), or its 3D emoji in a well (Lavendel live), for the blocks of a screen that lead into another section (Heute's
// "Kurs fortsetzen", a topic's grammar link). The same icons as the navigation, so the colour and the shape both say
// where a block leads. Decorative: the block's heading names it.

import { type EmojiName, EmojiWell, type SectionTone, cx, toneClasses } from "@dt/ui";
import { SECTION_SPECS } from "./ia.js";
import { iconFor } from "./icons.js";

const ICON_NAME: Record<SectionTone, string> = {
  heute: "Calendar",
  kurs: "BookOpen",
  ueben: "Dumbbell",
  medien: SECTION_SPECS.find((s) => s.id === "medien")?.icon ?? "Library",
  sprechen: "Mic",
};

/** The 3D emoji of each section (Lavendel live): the same picture wherever a block leads into that section. */
export const SECTION_EMOJI: Record<SectionTone, EmojiName> = {
  heute: "sun",
  kurs: "books",
  ueben: "target",
  medien: "openbook",
  sprechen: "speech",
};

/** The 3D emoji of each page inside a section, for hub tiles and empty states. */
export const PAGE_EMOJI = {
  heute: "sun",
  kurs: "books",
  ueben: "target",
  karteikarten: "cardindex",
  pruefung: "gradcap",
  grammatik: "puzzle",
  lesen: "newspaper",
  hoeren: "headphone",
  sprechen: "speech",
  profil: "gear",
} as const satisfies Record<string, EmojiName>;

export function SectionIcon({
  section,
  well,
  className,
}: {
  section: SectionTone;
  /**
   * The section's 3D emoji in a round well instead of the line icon: `soft` in the section's tint (on a white
   * card), `surface` in white (on a feature panel).
   */
  well?: "soft" | "surface";
  className?: string;
}) {
  if (well) {
    return (
      <EmojiWell
        name={SECTION_EMOJI[section]}
        tone={well === "soft" ? section : "surface"}
        {...(className ? { className } : {})}
      />
    );
  }
  const Icon = iconFor(ICON_NAME[section]);
  return (
    <Icon aria-hidden="true" strokeWidth={2} className={cx("size-5 shrink-0", toneClasses(section)?.icon, className)} />
  );
}
