import type { Level } from "@dt/core";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

const LEVEL_TONE: Record<Level, string> = {
  A1: "bg-surface-2 text-ink-2",
  A2: "bg-surface-2 text-ink-2",
  B1: "bg-hl-soft text-ink",
  B2: "bg-hl-soft text-ink",
  C1: "bg-ink text-on-ink",
  C2: "bg-ink text-on-ink",
};

export interface LevelBadgeProps {
  level: Level;
  /** Read before the level by screen readers ("Niveau B2"). */
  srPrefix?: string;
  className?: string;
}

/** The CEFR level as a small tag; the tone deepens from A to C, the text carries the meaning. */
export function LevelBadge({ level, srPrefix = uiStrings.level, className }: LevelBadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2 py-0.5 font-bold text-xs leading-none",
        LEVEL_TONE[level],
        className,
      )}
    >
      <span className="sr-only">{srPrefix} </span>
      {level}
    </span>
  );
}

export type Article = "der" | "die" | "das";

const ARTICLE_TONE: Record<Article, string> = {
  der: "bg-der text-der-ink",
  die: "bg-die text-die-ink",
  das: "bg-das text-das-ink",
};

/** The article as a tinted tag. The colour is a help, the written article is the signal. */
export function ArticleTag({ article, className }: { article: Article; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2 py-0.5 font-semibold text-sm leading-tight",
        ARTICLE_TONE[article],
        className,
      )}
    >
      {article}
    </span>
  );
}
