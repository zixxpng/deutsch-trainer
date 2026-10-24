import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { ProgressBar as AriaProgressBar, Button, Link } from "react-aria-components";
import { IconButton } from "../components/Button.js";
import { ProgressRing } from "../components/Progress.js";
import { Emoji } from "../emoji/Emoji.js";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

/**
 * The "de" mark of the legacy app: ink tile, serif letters, a stroke of highlighter across their feet. The letters
 * are drawn by CSS so they never count as the visible label of the link around the mark.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[0.75rem] bg-brand font-bold font-serif text-base text-on-brand leading-none",
        "before:relative before:-mt-0.5 before:content-['de']",
        className,
      )}
    >
      <span className="absolute inset-x-[7px] bottom-[7px] h-[3px] rounded-full bg-hl" />
    </span>
  );
}

export interface BrandLinkProps {
  href?: string;
  /**
   * `always` shows "Deutsch-Trainer" next to the mark; `sm` only from 640 px; `none` never (the collapsed rail).
   * Screen readers always hear it.
   */
  name?: "always" | "sm" | "none";
}

/** The mark and name, linking to Heute ("Deutsch-Trainer, zu Heute"). */
export function BrandLink({ href = "/", name = "always" }: BrandLinkProps) {
  return (
    <Link
      href={href}
      className={cx(
        "flex min-h-touch shrink-0 items-center gap-2.5 rounded-md px-1 text-ink outline-none data-focus-visible:focus-ring",
        name !== "none" && "-ml-1",
      )}
    >
      <BrandMark />
      <span
        className={cx(
          "font-bold text-lg tracking-tight",
          name === "sm" && "sr-only sm:not-sr-only",
          name === "none" && "sr-only",
        )}
      >
        Deutsch-
        {/* The highlighter stroke under the lower part of "Trainer": a flat bar behind the letters. */}
        <span className="relative isolate px-px">
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[28%] bg-hl" />
          Trainer
        </span>
        <span className="sr-only">{uiStrings.brandHomeSuffix}</span>
      </span>
    </Link>
  );
}

export interface AppHeaderProps {
  /** Left side: brand, or a back button. */
  start?: ReactNode;
  /** Right side: search, daily status, Profil. */
  end?: ReactNode;
  className?: string;
}

/**
 * The top bar on phones and tablets. Sticky, translucent over the page, below the status bar (safe area). The app
 * reserves its height with `--app-top-inset` (set while `[data-app-header]` is in the page).
 */
export function AppHeader({ start, end, className }: AppHeaderProps) {
  return (
    <header
      data-app-header=""
      className={cx("sticky top-0 z-30 bg-bg/40 pt-[env(safe-area-inset-top)] backdrop-blur-lg", className)}
    >
      <div className="mx-auto flex h-14 max-w-wide items-center gap-2 pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(var(--spacing-gutter),env(safe-area-inset-left))]">
        {start}
        <div className="ml-auto flex items-center gap-0.5">{end}</div>
      </div>
    </header>
  );
}

export interface SkipLinkProps {
  /** Id of the element to jump to; it needs tabIndex={-1}. */
  targetId?: string;
  children?: ReactNode;
}

/**
 * "Zum Inhalt springen": the first stop of the Tab key, visible only when focused. It moves focus with script, so it
 * also works with hash routes (the single-file build), where `#main` would be read as a route.
 */
export function SkipLink({ targetId = "main", children = uiStrings.skipToContent }: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      onClick={(event) => {
        const target = document.getElementById(targetId);
        if (!target) return;
        event.preventDefault();
        target.focus();
        target.scrollIntoView({ block: "start" });
      }}
      className={cx(
        "fixed top-[max(0.5rem,env(safe-area-inset-top))] left-2 z-70 -translate-y-[200%] rounded-full bg-ink px-5 py-3",
        "font-semibold text-on-ink shadow-overlay transition-transform duration-fast focus:translate-y-0",
      )}
    >
      {children}
    </a>
  );
}

export interface DailyStatusProps {
  /** Minutes practised today and the daily goal (from the learner model, WS-10). */
  goal: { done: number; target: number };
  /** Days in a row with practice. */
  streakDays: number;
  /**
   * `compact` in the phone header (ring and number), `row` in the rail (with the values written out), `ring` the
   * ring alone (collapsed rail; the streak is in its label).
   */
  variant?: "compact" | "row" | "ring";
  className?: string;
}

/**
 * Goal ring and streak for the header and the rail. Read-only; the numbers come from the learner model. In the rail
 * (`row`) it is a small panel with both values written out in ink, so it reads at a glance in light and dark.
 */
export function DailyStatus({ goal, streakDays, variant = "compact", className }: DailyStatusProps) {
  const reached = goal.target > 0 && goal.done >= goal.target;
  const ring = (
    <ProgressRing
      size="sm"
      aria-label={uiStrings.dailyGoal}
      value={Math.min(goal.done, goal.target)}
      maxValue={goal.target}
      valueLabel={uiStrings.goalValue(goal.done, goal.target)}
      tone={reached ? "ok" : "ink"}
    >
      <span aria-hidden="true">{goal.done}</span>
    </ProgressRing>
  );
  if (variant === "ring") return <div className={className}>{ring}</div>;
  if (variant === "row") {
    const percent = goal.target > 0 ? Math.min(100, Math.round((100 * goal.done) / goal.target)) : 0;
    return (
      <div className={cx("flex flex-col gap-2.5 rounded-lg bg-surface-2 p-4", className)}>
        <div className="flex items-center gap-2.5">
          <Emoji name="fire" size="sm" className={cx(streakDays === 0 && "opacity-50 grayscale")} />
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="font-semibold text-ink">{uiStrings.dailyGoal}</span>
            <span className="whitespace-nowrap text-ink-2 text-sm">{uiStrings.streak(streakDays)}</span>
          </div>
          <span className="shrink-0 whitespace-nowrap font-semibold text-ink text-sm tabular-nums">
            {uiStrings.goalShort(goal.done, goal.target)}
          </span>
        </div>
        <AriaProgressBar
          aria-label={uiStrings.dailyGoal}
          minValue={0}
          maxValue={goal.target}
          value={Math.min(goal.done, goal.target)}
          valueLabel={uiStrings.goalValue(goal.done, goal.target)}
          className="block h-2 overflow-hidden rounded-full bg-surface-3"
        >
          <span
            className={cx(
              "block h-full origin-left rounded-full transition-transform duration-slow",
              reached ? "bg-ok" : "bg-brand",
            )}
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </AriaProgressBar>
      </div>
    );
  }
  return (
    <div className={cx("flex items-center gap-1.5", className)}>
      {ring}
      <span className="flex items-center gap-0.5 pr-1 font-semibold text-ink-2 text-sm">
        <Emoji name="fire" size="xs" className={cx(streakDays === 0 && "opacity-50 grayscale")} />
        <span aria-hidden="true">{streakDays}</span>
        <span className="sr-only">{uiStrings.streak(streakDays)}</span>
      </span>
    </div>
  );
}

export interface SearchButtonProps {
  onPress: () => void;
  /** `icon` in the phone header, `field` (looks like a search field, with the shortcut) in the rail. */
  variant?: "icon" | "field";
  /** Show "⌘ K" instead of "Strg K". */
  apple?: boolean;
}

/** Opens the global search. */
export function SearchButton({ onPress, variant = "icon", apple = false }: SearchButtonProps) {
  if (variant === "icon") {
    return <IconButton label={uiStrings.searchOpen} icon={<Search />} onPress={onPress} tooltip={false} />;
  }
  const shortcut = uiStrings.searchShortcut(apple);
  return (
    <Button
      onPress={onPress}
      aria-keyshortcuts={apple ? "Meta+K" : "Control+K"}
      className={cx(
        "flex min-h-touch w-full items-center gap-2 rounded-full bg-surface-2 pr-2 pl-3.5 text-ink-2 outline-none",
        "transition-colors duration-fast data-hovered:bg-surface-3 data-hovered:text-ink data-focus-visible:focus-ring",
      )}
    >
      <Search aria-hidden="true" className="size-5 shrink-0" />
      <span className="flex-1 text-left">{uiStrings.searchOpen}</span>
      <span aria-hidden="true" className="rounded-full bg-surface px-2 py-0.5 text-ink-2 text-xs">
        {shortcut}
      </span>
    </Button>
  );
}
