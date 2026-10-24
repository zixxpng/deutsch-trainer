import type { CSSProperties } from "react";
import { cx } from "../lib/cx.js";
import { type SectionTone, toneClasses } from "../lib/section.js";
import { EMOJI, type EmojiName } from "./names.js";

export { EMOJI, type EmojiName } from "./names.js";

export type EmojiSize = "xs" | "sm" | "md" | "lg" | "xl" | "hero";

/** Rendered size in px for each step. The files are 128 px, so even `hero` stays sharp on 2x screens. */
const PX: Record<EmojiSize, number> = { xs: 18, sm: 24, md: 32, lg: 44, xl: 64, hero: 112 };

export interface EmojiProps {
  name: EmojiName;
  size?: EmojiSize;
  /** Accessible name when the emoji carries meaning on its own; leave empty when text next to it says the same. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** One 3D emoji (Fluent Emoji). Decorative unless it has a `label`. */
export function Emoji({ name, size = "md", label, className, style }: EmojiProps) {
  const px = PX[size];
  const common = {
    src: EMOJI[name],
    width: px,
    height: px,
    draggable: false,
    decoding: "async" as const,
    className: cx("inline-block shrink-0 select-none object-contain", className),
    style,
  };
  return label ? <img {...common} alt={label} /> : <img {...common} alt="" aria-hidden="true" />;
}

export type WellTone = SectionTone | "brand" | "surface" | "hl";

const WELL_SIZE: Record<"sm" | "md" | "lg" | "xl", { box: string; emoji: EmojiSize }> = {
  sm: { box: "size-9", emoji: "sm" },
  md: { box: "size-12", emoji: "md" },
  lg: { box: "size-16", emoji: "lg" },
  xl: { box: "size-24", emoji: "xl" },
};

export interface EmojiWellProps {
  name: EmojiName;
  /** The section tint behind the emoji, `surface` (white, on a tinted panel) or `hl` (highlighter). */
  tone?: WellTone;
  size?: keyof typeof WELL_SIZE;
  label?: string;
  className?: string;
}

/** A 3D emoji in a round tinted well: the identity of a section, a topic or a tip. */
export function EmojiWell({ name, tone = "surface", size = "md", label, className }: EmojiWellProps) {
  const s = WELL_SIZE[size];
  const bg =
    tone === "surface"
      ? "bg-surface shadow-xs"
      : tone === "brand"
        ? "bg-brand-soft"
        : tone === "hl"
          ? "bg-hl-soft"
          : toneClasses(tone)?.soft;
  return (
    <span className={cx("grid shrink-0 place-items-center rounded-full", s.box, bg, className)}>
      <Emoji name={name} size={s.emoji} {...(label ? { label } : {})} />
    </span>
  );
}

/** The animals a learner can pick as their avatar in Profil (no photos, nothing leaves the device). */
export const AVATARS = ["owl", "fox", "panda", "koala", "cat", "bear", "rabbit", "penguin"] as const;
export type AvatarName = (typeof AVATARS)[number];

export function isAvatarName(value: unknown): value is AvatarName {
  return typeof value === "string" && (AVATARS as readonly string[]).includes(value);
}

export interface AvatarProps {
  /** An animal from AVATARS, or any emoji (a character in a dialogue, a source). */
  name: EmojiName;
  size?: "sm" | "md" | "lg" | "xl";
  /** Accessible name ("Dein Avatar"); leave empty when a name is written next to it. */
  label?: string;
  className?: string;
}

const AVATAR_SIZE: Record<NonNullable<AvatarProps["size"]>, { box: string; emoji: EmojiSize }> = {
  sm: { box: "size-9", emoji: "sm" },
  md: { box: "size-11", emoji: "md" },
  lg: { box: "size-14", emoji: "lg" },
  xl: { box: "size-24", emoji: "xl" },
};

/** A round avatar: the emoji on a soft gradient disc with a white ring, like a profile photo. */
export function Avatar({ name, size = "md", label, className }: AvatarProps) {
  const s = AVATAR_SIZE[size];
  return (
    <span
      className={cx(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-feature ring-2 ring-surface shadow-xs",
        s.box,
        className,
      )}
    >
      <Emoji name={name} size={s.emoji} {...(label ? { label } : {})} className="translate-y-[6%]" />
    </span>
  );
}
