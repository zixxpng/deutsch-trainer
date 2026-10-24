import { Pause, Play, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "react-aria-components";
import { cx } from "../lib/cx.js";
import { formatTime } from "../lib/text.js";
import { formatRate, uiStrings } from "../strings.js";
import { IconButton } from "./Button.js";

export interface AudioPlayerBarProps {
  /** What is playing; also names the player for screen readers. */
  title: string;
  /** A second line, e.g. the source. */
  subtitle?: ReactNode;
  isPlaying: boolean;
  onPlayPause: () => void;
  /** Seconds. */
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  /** Jumps back five seconds; hidden without it. */
  onBack?: () => void;
  rate?: number;
  /** Speeds to cycle through with the speed button; hidden without onRateChange. */
  rates?: readonly number[];
  onRateChange?: (rate: number) => void;
  isDisabled?: boolean;
  className?: string;
}

/**
 * Controls for audio (browser speech, audio packs, recordings). A shell: it shows state and reports intents; the
 * caller owns the audio element or speech engine. The position is a native range input, so screen readers hear
 * "1:23 von 4:56".
 */
export function AudioPlayerBar({
  title,
  subtitle,
  isPlaying,
  onPlayPause,
  currentTime,
  duration,
  onSeek,
  onBack,
  rate = 1,
  rates = [1, 0.75, 0.5],
  onRateChange,
  isDisabled,
  className,
}: AudioPlayerBarProps) {
  const current = formatTime(currentTime);
  const total = formatTime(duration);
  const nextRate = () => {
    const i = rates.indexOf(rate);
    const next = rates[(i + 1) % rates.length];
    if (next !== undefined) onRateChange?.(next);
  };
  return (
    <fieldset
      aria-label={title}
      className={cx("flex min-w-0 flex-col gap-2 rounded-lg bg-surface shadow-card p-3", className)}
    >
      <div className="flex min-w-0 flex-col px-1">
        <span className="truncate font-semibold text-sm">{title}</span>
        {subtitle && <span className="truncate text-ink-2 text-xs">{subtitle}</span>}
      </div>
      <div className="flex items-center gap-1.5">
        <IconButton
          label={isPlaying ? uiStrings.pause : uiStrings.play}
          icon={isPlaying ? <Pause /> : <Play />}
          variant="primary"
          tooltip={false}
          onPress={onPlayPause}
          {...(isDisabled ? { isDisabled } : {})}
        />
        {onBack && (
          <IconButton
            label={uiStrings.back5}
            icon={<RotateCcw />}
            onPress={onBack}
            {...(isDisabled ? { isDisabled } : {})}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col px-1">
          <input
            type="range"
            min={0}
            max={Math.max(0, duration)}
            step={1}
            value={Math.min(currentTime, duration)}
            disabled={isDisabled}
            aria-label={uiStrings.position}
            aria-valuetext={uiStrings.timeOf(current, total)}
            onChange={(e) => onSeek(Number(e.currentTarget.value))}
            className="h-6 w-full min-w-0 cursor-pointer accent-ink disabled:cursor-default"
          />
          <span aria-hidden="true" className="flex justify-between text-ink-2 text-xs tabular-nums">
            <span>{current}</span>
            <span>{total}</span>
          </span>
        </div>
        {onRateChange && (
          <Button
            aria-label={uiStrings.speed(rate)}
            onPress={nextRate}
            {...(isDisabled ? { isDisabled } : {})}
            className="grid min-h-touch min-w-touch place-items-center rounded-full px-2 font-semibold text-sm tabular-nums transition-colors duration-fast data-hovered:bg-surface-2 data-disabled:opacity-40"
          >
            {formatRate(rate)}
          </Button>
        )}
      </div>
    </fieldset>
  );
}
