import type { ReactNode } from "react";
import {
  ProgressBar as AriaProgressBar,
  type ProgressBarProps as AriaProgressBarProps,
  Label,
} from "react-aria-components";
import { cx } from "../lib/cx.js";

export type ProgressTone = "ink" | "ok";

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
export function ProgressBar({ label, showValue = true, tone = "ink", className, ...props }: ProgressBarProps) {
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
                tone === "ok" ? "bg-ok" : "bg-ink",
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
export function ProgressRing({ size = "md", tone = "ink", children, className, ...props }: ProgressRingProps) {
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
                tone === "ok" ? "stroke-ok" : "stroke-ink",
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
