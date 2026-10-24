import { Check, X } from "lucide-react";
import { type ReactNode, useId } from "react";
import {
  Button,
  type ButtonProps,
  type ButtonRenderProps,
  Label,
  Radio,
  RadioGroup,
  type RadioGroupProps,
  type RadioProps,
  type RadioRenderProps,
  composeRenderProps,
} from "react-aria-components";
import { cx, withBase } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

export interface ExerciseFrameProps {
  /** A small line above the prompt: topic, level badge, "3 von 10". */
  meta?: ReactNode;
  /** The instruction ("Ergänze im Konjunktiv II."); it names the exercise for screen readers. */
  prompt: ReactNode;
  /** Sentence and answer area. */
  children: ReactNode;
  /** The FeedbackPanel once checked; screen readers hear it when it appears. */
  feedback?: ReactNode;
  /** The actions ("Prüfen", "Weiter"); they stick to the bottom of the screen while the exercise is visible. */
  actions?: ReactNode;
  className?: string;
}

/** The frame every exercise type shares: meta, prompt, body, feedback slot and a sticky action bar. */
export function ExerciseFrame({ meta, prompt, children, feedback, actions, className }: ExerciseFrameProps) {
  const promptId = useId();
  return (
    <section
      aria-labelledby={promptId}
      className={cx("flex flex-col gap-4 rounded-lg bg-surface shadow-card p-4 md:p-6", className)}
    >
      {meta && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-ink-2 text-sm">{meta}</div>
      )}
      <h2 id={promptId} className="font-semibold text-base text-ink-2 leading-snug">
        {prompt}
      </h2>
      <div className="flex flex-col gap-4">{children}</div>
      {/* Always rendered, so the live region exists before the feedback arrives. */}
      <div aria-live="polite" className="empty:hidden">
        {feedback}
      </div>
      {actions && (
        <div className="sticky bottom-[calc(var(--app-bottom-inset,0px)+env(safe-area-inset-bottom)+0.75rem)] z-10 flex gap-2 *:flex-1">
          {actions}
        </div>
      )}
    </section>
  );
}

/** A German sentence in an exercise (serif, larger; long words may break). */
export function ExerciseSentence({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("type-sentence [overflow-wrap:anywhere]", className)}>{children}</p>;
}

/** A blank in a sentence; screen readers hear "Lücke". Pass the filled-in answer as children once known. */
export function Gap({ children, label = uiStrings.gap }: { children?: ReactNode; label?: string }) {
  return (
    <span className="inline-block min-w-[2.4em] border-ink border-b-[2.5px] text-center text-ink-3 leading-tight">
      <span className="sr-only">{label}</span>
      {children}
    </span>
  );
}

export type AnswerStatus = "correct" | "wrong";

function StatusMark({ status }: { status: AnswerStatus | undefined }) {
  if (!status) return null;
  const Icon = status === "correct" ? Check : X;
  return (
    <>
      <Icon aria-hidden="true" className={cx("size-5 shrink-0", status === "correct" ? "text-ok" : "text-bad")} />
      <span className="sr-only">, {status === "correct" ? uiStrings.correct : uiStrings.wrong}</span>
    </>
  );
}

export interface ChoiceGroupProps extends Omit<RadioGroupProps, "children" | "className"> {
  /** Names the group; hidden by default because the prompt already says it. */
  label: ReactNode;
  showLabel?: boolean;
  /** Two columns from 640 px, e.g. for the four cases. */
  columns?: 1 | 2;
  children: ReactNode;
  className?: string;
}

/** Answer options as a radio group: arrow keys move, Space selects. Lock it with isDisabled once checked. */
export function ChoiceGroup({
  label,
  showLabel = false,
  columns = 1,
  children,
  className,
  ...props
}: ChoiceGroupProps) {
  return (
    <RadioGroup {...props} className={cx("flex flex-col gap-2", className)}>
      <Label className={showLabel ? "font-semibold text-sm" : "sr-only"}>{label}</Label>
      <div className={cx("grid gap-2", columns === 2 && "sm:grid-cols-2")}>{children}</div>
    </RadioGroup>
  );
}

export interface ChoiceOptionProps extends RadioProps {
  /** After checking: marks the right option and the learner's wrong pick, with an icon and a text, not colour alone. */
  status?: AnswerStatus;
  /** Keyboard hint shown on devices with a mouse, e.g. "1". */
  shortcut?: string;
}

export function ChoiceOption({ status, shortcut, className, children, ...props }: ChoiceOptionProps) {
  return (
    <Radio
      {...props}
      className={withBase<RadioRenderProps>(className, ({ isSelected, isFocusVisible, isDisabled }) =>
        cx(
          "flex min-h-[3.375rem] cursor-pointer items-center gap-3 rounded-lg px-5 py-2.5 font-serif text-lg leading-snug",
          "transition-[background-color,box-shadow] duration-fast",
          status === "correct"
            ? "bg-ok-soft ring-2 ring-ok ring-inset"
            : status === "wrong"
              ? "bg-bad-soft ring-2 ring-bad ring-inset"
              : isSelected
                ? "bg-hl-soft ring-2 ring-ink ring-inset"
                : "bg-surface-2 data-hovered:bg-surface-3",
          isFocusVisible && "outline-2 outline-focus outline-offset-2",
          isDisabled && "cursor-default",
        ),
      )}
    >
      {composeRenderProps(children, (content) => (
        <>
          {shortcut && (
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-xs bg-surface font-bold font-sans text-ink-2 text-xs pointer-coarse:hidden"
            >
              {shortcut}
            </span>
          )}
          <span className="min-w-0 flex-1">{content}</span>
          <StatusMark status={status} />
        </>
      ))}
    </Radio>
  );
}

export type TileState = "idle" | "placed" | "used" | "correct" | "wrong";

const TILE_STATE: Record<TileState, string> = {
  idle: "bg-surface-2 data-hovered:bg-surface-3",
  placed: "bg-hl-soft ring-[1.5px] ring-hl ring-inset",
  used: "bg-surface-2 opacity-30",
  correct: "bg-ok-soft ring-[1.5px] ring-ok ring-inset",
  wrong: "bg-bad-soft ring-[1.5px] ring-bad ring-inset",
};

export interface TileProps extends ButtonProps {
  /** `placed` in the answer, `used` in the pool after placing (disabled, keeps its space), then checked states. */
  state?: TileState;
}

/** A word tile for word-order exercises. */
export function Tile({ state = "idle", className, children, isDisabled, ...props }: TileProps) {
  return (
    <Button
      {...props}
      isDisabled={isDisabled || state === "used"}
      className={withBase<ButtonRenderProps>(
        className,
        cx(
          "inline-flex min-h-touch items-center gap-1.5 rounded-full px-4 font-serif text-lg",
          "transition-[background-color,opacity,transform] duration-fast data-pressed:scale-[0.97]",
          "data-disabled:cursor-default",
          TILE_STATE[state],
        ),
      )}
    >
      {composeRenderProps(children, (content) => (
        <>
          {content}
          <StatusMark status={state === "correct" || state === "wrong" ? state : undefined} />
        </>
      ))}
    </Button>
  );
}

/** A labelled row of tiles: `pool` (the tiles to choose from) or `answer` (the sentence being built). */
export function TileGroup({
  label,
  tone = "pool",
  children,
  className,
}: {
  label: string;
  tone?: "pool" | "answer";
  children: ReactNode;
  className?: string;
}) {
  return (
    <fieldset
      aria-label={label}
      className={cx(
        "flex min-h-16 min-w-0 flex-wrap content-start items-center gap-2 rounded-lg p-3",
        tone === "pool" ? "bg-bg" : "bg-surface-2",
        className,
      )}
    >
      {children}
    </fieldset>
  );
}
