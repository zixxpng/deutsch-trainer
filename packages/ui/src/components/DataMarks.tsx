// Data marks of design v2: the figures and small charts that carry a screen's answer (Heute's day, a topic's
// mastery, a round's progress). Marks in the data hue (design v3: the brand, or the section's hue on its screens) on
// tone steps; the highlighter marks only today; every value is also written out, so nothing depends on colour or on
// seeing the bars.

import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";

export interface FigureProps {
  /** The number as text, already formatted ("7", "43 %", "–" for nothing to show). */
  value: ReactNode;
  /** A short unit after the value, in a smaller grey ("Tage", "fällig"). */
  unit?: ReactNode;
  /** What the figure counts, under it. */
  label?: ReactNode;
  /** `lead` is the screen's answer figure; `sibling` sits beside others (about two thirds of the size). */
  size?: "lead" | "sibling";
  /** Grey value: a zero that is not the point of the screen. */
  muted?: boolean;
  /** Nothing to show yet (no answers, so no accuracy): a short grey dash at text size, never a full-size "–". */
  missing?: boolean;
  className?: string;
}

/** One figure: value at regular weight in tabular digits, its unit as a grey suffix, its label below. */
export function Figure({ value, unit, label, size = "sibling", muted, missing, className }: FigureProps) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1", className)}>
      <span className="flex items-baseline gap-1.5">
        <span
          className={cx(
            size === "lead" ? "type-figure" : "type-figure-sm",
            muted || missing ? "text-ink-2" : "text-ink",
          )}
        >
          {missing ? <span className="text-base">{value}</span> : value}
        </span>
        {unit && <span className="text-ink-2 text-sm">{unit}</span>}
      </span>
      {label && <span className="type-meta text-ink-2">{label}</span>}
    </div>
  );
}

export interface MeterProps {
  /** 0-100, the true ratio; `null` for "not measured yet" (track only, no stub). */
  value: number | null;
  /** `thin` (3 px) inside rows, `regular` (6 px) as the main mark of a block. */
  weight?: "thin" | "regular";
  className?: string;
}

/**
 * A plain horizontal meter in the data hue on a tone-step track. Decorative by itself: put the value in words next to it
 * (the component is aria-hidden).
 */
export function Meter({ value, weight = "thin", className }: MeterProps) {
  const pct = value === null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <span
      aria-hidden="true"
      className={cx(
        "block overflow-hidden rounded-full bg-surface-3",
        weight === "thin" ? "h-[3px]" : "h-1.5",
        className,
      )}
    >
      {pct > 0 && <span className="block h-full rounded-full bg-data" style={{ width: `${pct}%` }} />}
    </span>
  );
}

export interface WeekDay {
  /** Short visible label ("Mo"); today shows `todayLabel` instead. */
  short: string;
  /** Full name for screen readers ("Montag, 20. Oktober"). */
  name: string;
  value: number;
  isToday?: boolean;
}

export interface WeekStripProps {
  /** Names the list ("Die letzten 7 Tage"). */
  title: string;
  days: readonly WeekDay[];
  /** Spoken and tooltip text of one value ("3 Aufgaben"). */
  formatValue: (n: number) => string;
  /** Visible label of today's column. */
  todayLabel?: string;
  /** Plot height in px. */
  height?: number;
  className?: string;
}

/**
 * Days as columns on one baseline (Heute: tasks per day, the streak as unbroken columns). Past days in a lighter
 * step of the data hue, today in the full hue with the highlighter under its label; a day without practice is a flat 2 px mark, not a gap.
 * Values above the columns, so the scale never has to be guessed.
 */
export function WeekStrip({ title, days, formatValue, todayLabel = "Heute", height = 56, className }: WeekStripProps) {
  const max = Math.max(1, ...days.map((d) => d.value));
  return (
    <ol
      aria-label={title}
      className={cx("m-0 grid list-none gap-1.5 p-0", className)}
      style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
    >
      {days.map((d) => {
        const h = d.value > 0 ? Math.max(4, Math.round((d.value / max) * height)) : 2;
        return (
          <li key={d.name} className="flex min-w-0 flex-col items-center gap-1.5">
            <span className="sr-only">
              {d.name}: {formatValue(d.value)}
            </span>
            <span
              aria-hidden="true"
              className="flex w-full flex-col items-center justify-end gap-1"
              style={{ height: height + 20 }}
            >
              <span
                className={cx(
                  "type-meta tabular-nums",
                  d.isToday ? "font-semibold text-ink" : "text-ink-2",
                  d.value === 0 && "invisible",
                )}
              >
                {d.value}
              </span>
              <span
                className={cx(
                  "block w-full max-w-7 rounded-t-xs",
                  d.value === 0 ? "bg-line" : d.isToday ? "bg-data" : "bg-data opacity-45",
                )}
                style={{ height: h }}
              />
            </span>
            <span
              aria-hidden="true"
              className={cx(
                "type-meta relative whitespace-nowrap px-0.5",
                d.isToday ? "bg-hl font-semibold text-hl-ink" : "text-ink-2",
                d.isToday && "rounded-xs",
              )}
            >
              {d.isToday ? todayLabel : d.short}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
