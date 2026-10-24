// Small single-series charts in plain SVG: Bars (columns, e.g. minutes per day) and Sparkline (a trend line).
// Rules (see the dataviz notes in packages/ui/README.md): one series, so no legend; thin marks; text in ink tokens;
// hover and keyboard focus show the same tooltip; a visually hidden table carries every value.

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";

export interface Datum {
  label: string;
  value: number;
}

const defaultFormat = (n: number) => new Intl.NumberFormat("de-DE").format(n);

/** Width of an element in px, kept current with ResizeObserver; `fallback` until measured (and in tests). */
function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setWidth(w);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Which datum the pointer or keyboard points at; one tab stop, arrow keys move. */
function useCursor(count: number, indexAt: (x: number) => number) {
  const [active, setActive] = useState<number | null>(null);
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));
  return {
    active,
    handlers: {
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        setActive(clamp(indexAt(e.clientX - box.left)));
      },
      onPointerLeave: () => setActive(null),
      onFocus: () => setActive(count - 1),
      onBlur: () => setActive(null),
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        const keys: Record<string, (i: number) => number> = {
          ArrowLeft: (i) => i - 1,
          ArrowRight: (i) => i + 1,
          Home: () => 0,
          End: () => count - 1,
        };
        const move = keys[e.key];
        if (!move) return;
        e.preventDefault();
        setActive((i) => clamp(move(i ?? count - 1)));
      },
    },
  };
}

function ChartTooltip({
  x,
  width,
  datum,
  format,
}: { x: number; width: number; datum: Datum; format: (n: number) => string }) {
  // Keep the tooltip inside the chart: centre it on x, but not closer than 48 px to either edge.
  const left = Math.max(48, Math.min(width - 48, x));
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full z-10 mb-1 flex -translate-x-1/2 flex-col items-center whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-on-ink text-xs leading-tight shadow-overlay"
      style={{ left }}
    >
      <strong className="font-bold text-sm">{format(datum.value)}</strong>
      <span>{datum.label}</span>
    </span>
  );
}

/** The table view of a chart, for screen readers. The wrapper clips it: tables ignore sr-only's 1 px width. */
function DataTable({ title, data, format, labelHeader, valueHeader }: ChartTextProps & { data: readonly Datum[] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{labelHeader}</th>
            <th scope="col">{valueHeader}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface ChartTextProps {
  /** Names the chart (accessible name and table caption), e.g. "Minuten pro Tag, letzte 14 Tage". */
  title: string;
  format: (n: number) => string;
  labelHeader: string;
  valueHeader: string;
}

export interface BarsProps {
  title: string;
  data: readonly Datum[];
  /** Index of the bar to emphasise (today); defaults to the last one. Pass `null` for none. */
  highlight?: number | null;
  /** Plot height in px, without the axis labels. */
  height?: number;
  formatValue?: (n: number) => string;
  /** Column headers of the hidden table view. */
  labelHeader?: string;
  valueHeader?: string;
  className?: string;
}

const BAR_MAX = 24;
const BAR_RADIUS = 4;

/** Columns from one baseline; the highlighted one is ink and labelled at its cap, the others a lighter ink. */
export function Bars({
  title,
  data,
  highlight = data.length - 1,
  height = 96,
  formatValue = defaultFormat,
  labelHeader = "Eintrag",
  valueHeader = "Wert",
  className,
}: BarsProps) {
  const [ref, width] = useWidth<HTMLDivElement>(320);
  const n = Math.max(1, data.length);
  const slot = width / n;
  const barWidth = Math.min(BAR_MAX, Math.max(2, slot - 2));
  const max = Math.max(1, ...data.map((d) => d.value));
  const top = 18; // room for the direct label above the highlighted bar
  const plot = height - top;
  const { active, handlers } = useCursor(n, (x) => Math.floor(x / slot));
  const first = data[0];
  const last = data[data.length - 1];
  const labelled = highlight === null ? undefined : data[highlight];

  return (
    <figure className={cx("m-0 flex flex-col gap-1", className)}>
      <div
        ref={ref}
        role="img"
        aria-label={title}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: one tab stop so keyboard users get the same tooltip as hover
        tabIndex={0}
        {...handlers}
        className="relative rounded-xs"
        style={{ height }}
      >
        <svg width={width} height={height} aria-hidden="true" className="block max-w-full overflow-visible">
          {data.map((d, i) => {
            const h = d.value > 0 ? Math.max(2, (d.value / max) * plot) : 0;
            const x = i * slot + (slot - barWidth) / 2;
            const y = height - h;
            const r = Math.min(BAR_RADIUS, barWidth / 2, h);
            const tone = i === active ? "fill-ink-2" : i === highlight ? "fill-data" : "fill-data opacity-45";
            return h === 0 ? (
              <rect key={d.label} x={x} y={height - 2} width={barWidth} height={2} className="fill-line" />
            ) : (
              <path
                key={d.label}
                className={cx(tone, "transition-colors duration-fast")}
                d={`M${x},${height}V${y + r}Q${x},${y} ${x + r},${y}H${x + barWidth - r}Q${x + barWidth},${y} ${x + barWidth},${y + r}V${height}Z`}
              />
            );
          })}
          {labelled && highlight !== null && labelled.value > 0 && (
            <text
              x={highlight * slot + slot / 2}
              y={height - Math.max(2, (labelled.value / max) * plot) - 6}
              textAnchor="middle"
              className="fill-ink font-semibold text-xs"
            >
              {formatValue(labelled.value)}
            </text>
          )}
        </svg>
        {active !== null && data[active] && (
          <ChartTooltip x={active * slot + slot / 2} width={width} datum={data[active]} format={formatValue} />
        )}
      </div>
      <div aria-hidden="true" className="flex justify-between border-line border-t pt-1 text-ink-2 text-xs">
        <span>{first?.label}</span>
        <span>{n > 1 ? last?.label : null}</span>
      </div>
      <DataTable title={title} data={data} format={formatValue} labelHeader={labelHeader} valueHeader={valueHeader} />
    </figure>
  );
}

export interface SparklineProps {
  title: string;
  data: readonly Datum[];
  height?: number;
  formatValue?: (n: number) => string;
  labelHeader?: string;
  valueHeader?: string;
  className?: string;
}

/** A small trend line: 2 px line in a lighter ink, a soft wash below, the latest point as an ink dot. */
export function Sparkline({
  title,
  data,
  height = 40,
  formatValue = defaultFormat,
  labelHeader = "Eintrag",
  valueHeader = "Wert",
  className,
}: SparklineProps) {
  const [ref, width] = useWidth<HTMLDivElement>(160);
  const n = data.length;
  const pad = 6; // keeps the 2 px line and the end dot with its ring inside the box
  const values = data.map((d) => d.value);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const step = n > 1 ? (width - 2 * pad) / (n - 1) : 0;
  const xAt = (i: number) => pad + i * step;
  const yAt = (v: number) => pad + (1 - (v - min) / (max - min || 1)) * (height - 2 * pad);
  const { active, handlers } = useCursor(n, (x) => Math.round((x - pad) / (step || 1)));
  const points = data.map((d, i) => `${xAt(i)},${yAt(d.value)}`);
  const lastIndex = n - 1;
  const focus = active ?? lastIndex;
  const focused = data[focus];

  return (
    <figure className={cx("m-0", className)}>
      <div
        ref={ref}
        role="img"
        aria-label={title}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: one tab stop so keyboard users get the same tooltip as hover
        tabIndex={0}
        {...handlers}
        className="relative rounded-xs"
        style={{ height }}
      >
        {n > 0 && (
          <svg width={width} height={height} aria-hidden="true" className="block max-w-full overflow-visible">
            {n > 1 && (
              <>
                <path
                  d={`M${xAt(0)},${height - pad}L${points.join("L")}L${xAt(lastIndex)},${height - pad}Z`}
                  className="fill-data opacity-15"
                />
                <polyline
                  points={points.join(" ")}
                  fill="none"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="stroke-data"
                />
              </>
            )}
            {active !== null && (
              <line x1={xAt(active)} x2={xAt(active)} y1={0} y2={height} strokeWidth={1} className="stroke-line" />
            )}
            {focused && (
              <circle
                cx={xAt(focus)}
                cy={yAt(focused.value)}
                r={4}
                strokeWidth={2}
                className="fill-data stroke-surface"
              />
            )}
          </svg>
        )}
        {active !== null && data[active] && (
          <ChartTooltip x={xAt(active)} width={width} datum={data[active]} format={formatValue} />
        )}
      </div>
      <DataTable title={title} data={data} format={formatValue} labelHeader={labelHeader} valueHeader={valueHeader} />
    </figure>
  );
}
