// The cover of a chapter card (design v5): the chapter's own picture when one is bundled under
// public/images/kurs/<chapter id>.webp (listed in KURS_IMAGES), otherwise its theme as a large 3D emoji on a soft
// tint. Decorative: the card names the chapter in text.

import { Emoji, type EmojiName, cx } from "@dt/ui";

/** Chapters with a bundled picture. Add an id here when its file is added to public/images/kurs/. */
export const KURS_IMAGES: ReadonlySet<string> = new Set<string>([
  ...Array.from({ length: 10 }, (_, i) => `B2-${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `C1-${i + 1}`),
]);

/** One picture per chapter theme; chapters added later fall back to books. */
const CHAPTER_EMOJI: Record<string, [EmojiName, EmojiName]> = {
  "B2-1": ["house", "luggage"],
  "B2-2": ["speech", "megaphone"],
  "B2-3": ["briefcase", "office"],
  "B2-4": ["handshake", "heart"],
  "B2-5": ["microscope", "bulb"],
  "B2-6": ["phonecall", "cart"],
  "B2-7": ["museum", "books"],
  "B2-8": ["scroll", "hourglass"],
  "B2-9": ["music", "palette"],
  "B2-10": ["robot", "rocket"],
  "C1-1": ["alarm", "coffee"],
  "C1-2": ["megaphone", "speech"],
  "C1-3": ["office", "briefcase"],
  "C1-4": ["chartup", "globe"],
  "C1-5": ["target", "rocket"],
  "C1-6": ["apple", "stethoscope"],
  "C1-7": ["scales", "magnifier"],
  "C1-8": ["brain", "microscope"],
  "C1-9": ["palette", "film"],
  "C1-10": ["picture", "hourglass"],
};

/** Soft tints that ink text and the emoji read on; the chapter number picks one, so neighbours differ. */
const TINTS = ["bg-kurs-soft", "bg-ueben-soft", "bg-medien-soft", "bg-sprechen-soft", "bg-brand-soft", "bg-hl-soft"];

export function chapterEmoji(id: string): EmojiName {
  return CHAPTER_EMOJI[id]?.[0] ?? "books";
}

export function ChapterCover({
  id,
  number,
  size = "card",
  className,
}: {
  id: string;
  number: number;
  /** `card` on the chapter grid, `banner` at the top of a chapter, `thumb` in the chapter strip. */
  size?: "card" | "banner" | "thumb";
  className?: string;
}) {
  if (KURS_IMAGES.has(id)) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}images/kurs/${id}.webp`}
        alt=""
        loading="lazy"
        decoding="async"
        className={cx("size-full bg-surface-2 object-cover", className)}
      />
    );
  }
  const [main, side] = CHAPTER_EMOJI[id] ?? ["books", "sparkles"];
  const tint = TINTS[(number - 1) % TINTS.length];
  if (size === "thumb") {
    return (
      <span aria-hidden="true" className={cx("grid size-full place-items-center", tint, className)}>
        <Emoji name={main} size="md" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={cx("relative block size-full overflow-hidden", tint, className)}>
      <Emoji
        name={main}
        size="hero"
        className={cx(
          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-sm transition-transform duration-slow group-hover:scale-110 group-hover:-rotate-3",
          size === "banner" && "size-36",
        )}
      />
      <Emoji
        name={side}
        size="lg"
        className="absolute top-4 right-5 rotate-12 opacity-90 transition-transform duration-slow group-hover:rotate-0"
      />
    </span>
  );
}
