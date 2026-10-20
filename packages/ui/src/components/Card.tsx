import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";

export type CardTone = "surface" | "inset" | "highlight";

const tones: Record<CardTone, string> = {
  surface: "bg-surface",
  inset: "bg-surface-2",
  highlight: "bg-hl-soft",
};

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** `surface` sits on the page, `inset` inside another surface, `highlight` for a rule or tip that matters. */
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
        "flex flex-col gap-3 rounded-lg",
        tones[tone],
        padding === "lg" ? "p-5 md:p-6" : "p-4 md:p-5",
        className,
      )}
    />
  );
}
