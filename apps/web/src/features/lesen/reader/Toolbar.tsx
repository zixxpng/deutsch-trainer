// The reading tools above the text, stuck to the top while reading: the highlighter pen (off or one of the five
// colours), read aloud (play, pause, stop, tempo), the text settings, and how far the learner has read.

import { MARK_CATEGORIES, type MarkCategory } from "@dt/daily";
import { Button, IconButton, Popover, SegmentedControl, cx } from "@dt/ui";
import { Highlighter, Pause, Play, Square, Type } from "lucide-react";
import { ProgressBar as AriaProgressBar, DialogTrigger, ToggleButton, ToggleButtonGroup } from "react-aria-components";
import { CATEGORY_LABEL, t } from "../strings.js";
import { CATEGORY_STYLE } from "../ui/categories.js";
import type { Speech } from "./speech.js";

export type Pen = MarkCategory | "off";
export type TextSize = "s" | "m" | "l";
export type Spacing = "normal" | "wide";

const SIZES: readonly { id: TextSize; label: string; "aria-label": string }[] = [
  { id: "s", label: "A−", "aria-label": t.sizeS },
  { id: "m", label: "A", "aria-label": t.sizeM },
  { id: "l", label: "A+", "aria-label": t.sizeL },
];
const SPACINGS: readonly { id: Spacing; label: string }[] = [
  { id: "normal", label: t.spacingNormal },
  { id: "wide", label: t.spacingWide },
];
const RATES: readonly { id: string; label: string }[] = [
  { id: "0.8", label: t.rateSlow },
  { id: "1", label: t.rateNormal },
  { id: "1.15", label: t.rateFast },
];

export function PenDot({ pen, className }: { pen: Pen; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "size-3.5 shrink-0 rounded-full",
        pen === "off" ? "border-2 border-line-strong" : CATEGORY_STYLE[pen].dot,
        className,
      )}
    />
  );
}

export function Toolbar({
  pen,
  onPen,
  speech,
  size,
  onSize,
  spacing,
  onSpacing,
  progress,
}: {
  pen: Pen;
  onPen: (pen: Pen) => void;
  speech: Speech;
  size: TextSize;
  onSize: (s: TextSize) => void;
  spacing: Spacing;
  onSpacing: (s: Spacing) => void;
  progress: number;
}) {
  const listening = speech.state !== "idle";
  return (
    <div className="sticky top-[calc(var(--app-top-inset,0px)+0.5rem)] z-20 max-w-reader">
      <div
        role="toolbar"
        aria-label="Lesewerkzeuge"
        className="relative flex items-center gap-1 overflow-hidden rounded-full bg-surface p-1 shadow-overlay"
      >
        {/* The five pens, one tap away: tap a colour to take that pen, tap it again to put it down. */}
        <Highlighter aria-hidden="true" className="ml-3 hidden size-5 shrink-0 text-ink-2 sm:block" />
        <ToggleButtonGroup
          aria-label={t.pen}
          selectionMode="single"
          selectedKeys={pen === "off" ? [] : [pen]}
          onSelectionChange={(keys) => onPen(([...keys][0] as MarkCategory | undefined) ?? "off")}
          className="flex items-center"
        >
          {MARK_CATEGORIES.map((c) => (
            <ToggleButton
              key={c}
              id={c}
              aria-label={CATEGORY_LABEL[c]}
              className={cx(
                "group grid size-11 shrink-0 place-items-center rounded-full outline-none transition-colors duration-fast",
                "data-hovered:bg-surface-2 data-focus-visible:outline-2 data-focus-visible:outline-focus",
                "data-focus-visible:-outline-offset-2",
              )}
            >
              <span
                aria-hidden="true"
                className={cx(
                  "size-4 rounded-full transition-transform duration-fast",
                  "group-data-pressed:scale-90 group-data-selected:scale-125 group-data-selected:ring-2",
                  "group-data-selected:ring-ink group-data-selected:ring-offset-2 group-data-selected:ring-offset-surface",
                  CATEGORY_STYLE[c].dot,
                )}
              />
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        {speech.supported && (
          <>
            <Button
              variant={listening ? "secondary" : "ghost"}
              className="px-4"
              isDisabled={!speech.hasVoice}
              onPress={() => (speech.state === "playing" ? speech.pause() : speech.play())}
              aria-label={
                speech.state === "playing" ? t.listenPause : speech.state === "paused" ? t.listenResume : t.listen
              }
            >
              {speech.state === "playing" ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              <span className="hidden sm:inline">
                {speech.state === "playing" ? t.listenPause : speech.state === "paused" ? t.listenResume : t.listen}
              </span>
            </Button>
            {listening && (
              <span className="hidden sm:contents">
                <IconButton label={t.listenStop} icon={<Square />} onPress={speech.stop} />
              </span>
            )}
          </>
        )}

        <span className="flex-1" />

        <DialogTrigger>
          <IconButton label={t.textSettings} icon={<Type />} tooltip={false} />
          <Popover title={t.textSettings} placement="bottom end">
            <div className="flex flex-col gap-3">
              <SegmentedControl aria-label={t.textSize} options={SIZES} value={size} onChange={onSize} />
              <SegmentedControl aria-label={t.spacing} options={SPACINGS} value={spacing} onChange={onSpacing} />
              {speech.supported && (
                <SegmentedControl
                  aria-label={t.listenRate}
                  options={RATES}
                  value={String(speech.rate)}
                  onChange={(r) => speech.setRate(Number(r))}
                />
              )}
              {speech.supported && !speech.hasVoice && <p className="text-ink-2 text-sm">{t.listenNoVoice}</p>}
              {listening && (
                <Button variant="secondary" className="self-start sm:hidden" onPress={speech.stop}>
                  <Square aria-hidden="true" />
                  {t.listenStop}
                </Button>
              )}
            </div>
          </Popover>
        </DialogTrigger>

        <AriaProgressBar
          aria-label={t.progress}
          value={Math.round(progress * 100)}
          className="absolute inset-x-0 bottom-0 h-1"
        >
          {({ percentage }) => (
            <div className="h-full bg-hl transition-[width] duration-fast" style={{ width: `${percentage ?? 0}%` }} />
          )}
        </AriaProgressBar>
      </div>
      {pen !== "off" && (
        <output className="mt-2 ml-4 flex items-center gap-2 text-ink-2 text-sm">
          <PenDot pen={pen} />
          {t.penHint(CATEGORY_LABEL[pen])}
        </output>
      )}
    </div>
  );
}
