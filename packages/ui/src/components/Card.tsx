import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";

export type CardTone = "surface" | "inset" | "highlight" | "feature";

const tones: Record<CardTone, string> = {
  surface: "bg-surface shadow-card",
  inset: "bg-surface-2",
  highlight: "bg-hl-soft",
  feature: "bg-feature",
};

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /**
   * `surface` floats on the page, `inset` sits inside another surface, `highlight` for a rule or tip that matters,
   * `feature` (the lavender-to-blush wash) for the one hero panel of a screen.
   */
  tone?: CardTone;
  /** The element to render; use `section` or `article` when the card has its own heading. */
  as?: "div" | "section" | "article" | "aside" | "li";
  padding?: "md" | "lg";
  children?: ReactNode;
}

/** A surface one tone step above the page. Not interactive; put Buttons or Links inside. */
export function Card({ tone = "surface", as: Tag = "div", padding = "md", className, ...props }: CardProps) {
  return (
    <Tag
      {...props}
      className={cx(
        "flex flex-col gap-3",
        tone === "feature" ? "rounded-xl" : "rounded-lg",
        tones[tone],
        padding === "lg" ? "p-6 md:p-7" : "p-5 md:p-6",
        className,
      )}
    />
  );
}
