import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

export interface StatTileProps {
  label: ReactNode;
  value: ReactNode;
  /** A short note under the label, e.g. "+3 seit letzter Woche". */
  hint?: ReactNode;
  /** Direction of change, shown as an arrow with a text alternative. */
  trend?: "up" | "down" | "flat";
  /** Optional small chart (Sparkline) under the value. */
  chart?: ReactNode;
  className?: string;
}

const TREND_ICON = { up: ArrowUpRight, down: ArrowDownRight, flat: ArrowRight };

/** One number with its label (streak, words learned, minutes). Group several in a grid. */
export function StatTile({ label, value, hint, trend, chart, className }: StatTileProps) {
  const Icon = trend ? TREND_ICON[trend] : null;
  return (
    <div className={cx("flex min-w-0 flex-col gap-1 rounded-lg bg-surface p-5 shadow-card", className)}>
      <span className="flex items-center gap-1.5">
        <span className="font-medium text-3xl leading-tight tracking-tighter tabular-nums">{value}</span>
        {Icon && trend && (
          <>
            <Icon aria-hidden="true" className="size-5 text-ink-2" />
            <span className="sr-only">{uiStrings.trend[trend]}</span>
          </>
        )}
      </span>
      <span className="text-ink-2 text-sm">{label}</span>
      {hint && <span className="text-ink-2 text-xs">{hint}</span>}
      {chart && <span className="mt-2 block">{chart}</span>}
    </div>
  );
}
