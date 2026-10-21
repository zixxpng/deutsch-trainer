import type { ReactNode } from "react";
import {
  ProgressBar as AriaProgressBar,
  type ProgressBarProps as AriaProgressBarProps,
  Label,
} from "react-aria-components";
import { cx } from "../lib/cx.js";

/** `data` (default) is the data hue: the brand, or the section hue on a section's screens. */
export type ProgressTone = "data" | "ink" | "ok";

const BAR_TONE: Record<ProgressTone, string> = { data: "bg-data", ink: "bg-ink", ok: "bg-ok" };
const RING_TONE: Record<ProgressTone, string> = { data: "stroke-data", ink: "stroke-ink", ok: "stroke-ok" };

export interface ProgressBarProps extends Omit<AriaProgressBarProps, "children" | "className"> {
  /** Visible label; without it pass `aria-label`. */
  label?: ReactNode;
  /** Show the value text ("60 %" or `valueLabel`) next to the label. */
  showValue?: boolean;
  /** `ok` once a goal is reached. */
  tone?: ProgressTone;
  className?: string;
}

/** A linear progress indicator (round progress, daily goal). Indeterminate without `value`. */
export function ProgressBar({ label, showValue = true, tone = "data", className, ...props }: ProgressBarProps) {
  return (
    <AriaProgressBar {...props} className={cx("flex w-full flex-col gap-1.5", className)}>
      {({ percentage, valueText, isIndeterminate }) => (
        <>
          {(label || (showValue && !isIndeterminate)) && (
            <span className="flex items-baseline justify-between gap-3 text-sm">
              {label && <Label className="font-semibold">{label}</Label>}
              {showValue && !isIndeterminate && <span className="ml-auto text-ink-2">{valueText}</span>}
            </span>
          )}
          <span className="block h-2 overflow-hidden rounded-full bg-surface-3">
            <span
              className={cx(
                "block h-full rounded-full",
                BAR_TONE[tone],
                isIndeterminate ? "w-1/3 animate-indeterminate" : "transition-[width] duration-slow",
              )}
              style={isIndeterminate ? undefined : { width: `${percentage ?? 0}%` }}
            />
          </span>
        </>
      )}
    </AriaProgressBar>
  );
}

export type StepResult = "ok" | "wrong";

export interface StepProgressProps extends Omit<AriaProgressBarProps, "children" | "className" | "isIndeterminate"> {
  /** Steps in the round (10 in an exercise round). */
  total: number;
  /** Results of the steps done so far, in order; the next step is the current one. */
  results: readonly StepResult[];
  /** Mark the step after the results as current (false once the round is over). */
  showCurrent?: boolean;
  className?: string;
}

/**
 * Progress through a round as one segment per step: right answers filled, wrong ones hollow (shape, not only
 * colour, tells them apart), the current step in the data hue, the rest on the track. A progressbar for
 * assistive technology; pass the counts in words as `valueLabel` ("3 von 10, 2 richtig").
 */
export function StepProgress({ total, results, showCurrent = true, className, ...props }: StepProgressProps) {
  const done = Math.min(results.length, total);
  return (
    <AriaProgressBar
      {...props}
      value={done}
      minValue={0}
      maxValue={Math.max(1, total)}
      className={cx("grid w-full gap-1", className)}
      style={{ gridTemplateColumns: `repeat(${Math.max(1, total)}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: total }, (_, i) => {
        const r = results[i];
        const current = showCurrent && i === done;
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: steps are positions
            key={i}
            aria-hidden="true"
            className={cx(
              "block h-1.5 rounded-full",
              r === "ok"
                ? "bg-ok"
                : r === "wrong"
                  ? "bg-transparent ring-[1.5px] ring-bad ring-inset"
                  : current
                    ? "bg-data"
                    : "bg-surface-3",
            )}
          />
        );
      })}
    </AriaProgressBar>
  );
}

export interface ProgressRingProps extends Omit<AriaProgressBarProps, "children" | "className" | "isIndeterminate"> {
  /** Accessible name; a ring has no visible label. */
  "aria-label": string;
  size?: "sm" | "md" | "lg";
  tone?: ProgressTone;
  /** Content in the middle; defaults to the value text (none on `sm`, it does not fit). `null` leaves it empty. */
  children?: ReactNode;
  className?: string;
}

const RING_SIZE = { sm: "size-10 text-xs", md: "size-16 text-sm", lg: "size-24 text-lg" } as const;
const R = 20;
const C = 2 * Math.PI * R;

/** A circular progress indicator (daily goal in the header, chapter progress). */
export function ProgressRing({ size = "md", tone = "data", children, className, ...props }: ProgressRingProps) {
  return (
    <AriaProgressBar
      {...props}
      className={cx("relative inline-grid shrink-0 place-items-center", RING_SIZE[size], className)}
    >
      {({ percentage, valueText }) => (
        <>
          <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
            <circle cx="24" cy="24" r={R} fill="none" strokeWidth="5" className="stroke-surface-3" />
            <circle
              cx="24"
              cy="24"
              r={R}
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - (percentage ?? 0) / 100)}
              className={cx(
                "transition-[stroke-dashoffset] duration-slow",
                RING_TONE[tone],
                (percentage ?? 0) === 0 && "opacity-0",
              )}
            />
          </svg>
          {children !== null && (children !== undefined || size !== "sm") && (
            <span className="relative font-bold">{children ?? valueText}</span>
          )}
        </>
      )}
    </AriaProgressBar>
  );
}
