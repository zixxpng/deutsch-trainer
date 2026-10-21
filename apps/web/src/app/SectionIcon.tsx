// The icon of a section in its hue (design v3), for the blocks of a screen that lead into another section (Heute's
// "Kurs fortsetzen", a topic's grammar link). The same icons as the navigation, so the colour and the shape both say
// where a block leads. Decorative: the block's heading names it.

import { type SectionTone, cx, toneClasses } from "@dt/ui";
import { SECTION_SPECS } from "./ia.js";
import { iconFor } from "./icons.js";

const ICON_NAME: Record<SectionTone, string> = {
  heute: "Calendar",
  kurs: "BookOpen",
  ueben: "Dumbbell",
  medien: SECTION_SPECS.find((s) => s.id === "medien")?.icon ?? "Library",
  sprechen: "Mic",
};

export function SectionIcon({ section, className }: { section: SectionTone; className?: string }) {
  const Icon = iconFor(ICON_NAME[section]);
  return (
    <Icon aria-hidden="true" strokeWidth={2} className={cx("size-5 shrink-0", toneClasses(section)?.icon, className)} />
  );
}
