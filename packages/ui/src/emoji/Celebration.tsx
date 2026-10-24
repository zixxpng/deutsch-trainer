import type { CSSProperties, ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { Emoji, type EmojiName } from "./Emoji.js";

const PIECES = ["bg-brand", "bg-hl", "bg-medien", "bg-ueben", "bg-kurs", "bg-sprechen"];
/** Fixed spread so the burst looks the same on every render (no randomness in the interface). */
const SPREAD = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const distance = 64 + (i % 3) * 22;
  return {
    x: Math.round(Math.cos(angle) * distance),
    y: Math.round(Math.sin(angle) * distance * 0.8),
    turn: (i % 2 ? 1 : -1) * (90 + (i % 4) * 45),
    colour: PIECES[i % PIECES.length] ?? "bg-brand",
    shape: i % 3 === 0 ? "h-2 w-2 rounded-full" : "h-3 w-1.5 rounded-xs",
  };
});

/** A decorative confetti burst from the centre of its parent (which needs `relative`). Gone with reduced motion. */
export function Confetti({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cx("pointer-events-none absolute inset-0 grid place-items-center", className)}>
      {SPREAD.map((p) => (
        <span
          key={`${p.x}:${p.y}`}
          className={cx("absolute opacity-0 motion-safe:animate-confetti", p.colour, p.shape)}
          style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, "--turn": `${p.turn}deg` } as CSSProperties}
        />
      ))}
    </span>
  );
}

export interface CelebrationProps {
  /** The 3D emoji in the middle of the burst. */
  emoji?: EmojiName;
  title: ReactNode;
  /** One line under the title: what the learner achieved, in figures. */
  children?: ReactNode;
  /** Buttons under the text. */
  actions?: ReactNode;
  className?: string;
}

/**
 * The end of a round or a text: a 3D emoji that pops in with a small confetti burst around it. The burst is
 * decorative and disappears with reduced motion; the title and the figures carry the message.
 */
export function Celebration({ emoji = "party", title, children, actions, className }: CelebrationProps) {
  return (
    <div className={cx("flex flex-col items-center gap-3 rounded-xl bg-feature px-6 py-8 text-center", className)}>
      <div className="relative grid size-32 place-items-center">
        <Confetti />
        <Emoji name={emoji} size="hero" className="relative animate-pop" />
      </div>
      <h2 className="type-title">{title}</h2>
      {children && <div className="max-w-reader text-ink-2">{children}</div>}
      {actions && <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
