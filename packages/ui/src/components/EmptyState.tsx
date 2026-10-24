import type { ReactNode } from "react";
import { type EmojiName, EmojiWell } from "../emoji/Emoji.js";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  /** A lucide icon; shown in a soft circle. */
  icon?: ReactNode;
  /** A 3D emoji instead of the icon, larger and in a soft well (Lavendel live). */
  emoji?: EmojiName;
  /** The one thing to do next (a Button or Link). */
  action?: ReactNode;
  /** Heading level of the title in the page outline. */
  level?: 2 | 3;
  className?: string;
}

/** What a list or page shows before there is anything in it: say what goes here and how to start. */
export function EmptyState({ title, description, icon, emoji, action, level = 2, className }: EmptyStateProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div
      className={cx(
        "flex flex-col items-center gap-3 rounded-lg bg-surface px-6 py-10 text-center shadow-card",
        className,
      )}
    >
      {emoji && <EmojiWell name={emoji} tone="brand" size="xl" />}
      {icon && !emoji && (
        <span
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand [&_svg]:size-6"
        >
          {icon}
        </span>
      )}
      <Heading className="type-subheading">{title}</Heading>
      {description && <p className="max-w-sm text-ink-2 text-sm">{description}</p>}
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export interface InProgressStateProps {
  /** Heading of the state; defaults to "Entsteht gerade". */
  title?: ReactNode;
  /** One sentence: what this place will offer. */
  description: ReactNode;
  /** Something that already works and fits this place (a Link). */
  action?: ReactNode;
  level?: 2 | 3;
  className?: string;
}

/**
 * The honest state of a feature still being built: its frame kept as a dashed slot (the place exists, the content
 * is not there yet), one sentence on what will be here and the nearest thing that already works.
 */
export function InProgressState({
  title = uiStrings.inProgress,
  description,
  action,
  level = 2,
  className,
}: InProgressStateProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div
      className={cx("flex flex-col items-start gap-2 rounded-lg bg-surface px-6 py-6 shadow-card md:px-7", className)}
    >
      <EmojiWell name="construction" tone="hl" size="lg" />
      <Heading className="type-subheading">{title}</Heading>
      <p className="max-w-reader text-ink-2">{description}</p>
      {action && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}
