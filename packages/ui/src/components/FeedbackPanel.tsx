import { ChevronRight, CircleCheck, CircleDot, CircleX } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

/** Same meaning as GradeResult.verdict in @dt/core. */
export type Verdict = "correct" | "acceptable" | "partial" | "wrong";

const TONE: Record<Verdict, { box: string; text: string; Icon: typeof CircleCheck }> = {
  correct: { box: "bg-ok-soft", text: "text-ok", Icon: CircleCheck },
  acceptable: { box: "bg-ok-soft", text: "text-ok", Icon: CircleCheck },
  partial: { box: "bg-hl-soft", text: "text-ink", Icon: CircleDot },
  wrong: { box: "bg-bad-soft", text: "text-bad", Icon: CircleX },
};

export interface FeedbackPanelProps {
  verdict: Verdict;
  /** Overrides the default verdict line ("Richtig.", "Noch nicht." …). */
  title?: ReactNode;
  /** The learner's answer; struck through unless correct. */
  yourAnswer?: ReactNode;
  /** The correct answer, in the serif of German text. */
  solution?: ReactNode;
  /** Why; collapsed under "Warum?". */
  explanation?: ReactNode;
  /** Slot for the grader's error list (WS-03). */
  children?: ReactNode;
  /** Slot for actions such as "Meine Antwort stimmt auch". */
  actions?: ReactNode;
  /**
   * The micro-interaction when the panel appears (task 1.4): a short pop of the check for a correct answer, a small
   * sideways nudge for a wrong one, a plain rise for "fast richtig". It plays once on mount and never with reduced
   * motion. Pass false when re-showing an earlier result (history, review).
   */
  animate?: boolean;
  className?: string;
}

/** Which feedback micro-interaction a verdict gets. */
export function feedbackMotion(verdict: Verdict): "pop" | "nudge" | "rise" {
  if (verdict === "correct" || verdict === "acceptable") return "pop";
  return verdict === "wrong" ? "nudge" : "rise";
}

/**
 * The result of a check. A shell: WS-03 fills the error list. The verdict is said in words with an icon; green and
 * red only support it. Honest: "Noch nicht." for a wrong answer, never praise.
 */
export function FeedbackPanel({
  verdict,
  title,
  yourAnswer,
  solution,
  explanation,
  children,
  actions,
  animate = true,
  className,
}: FeedbackPanelProps) {
  const tone = TONE[verdict];
  const struck = verdict === "wrong" || verdict === "partial";
  const motion = animate ? feedbackMotion(verdict) : undefined;
  return (
    <div
      data-feedback-motion={motion}
      className={cx(
        "flex flex-col gap-2.5 rounded-md p-4",
        (motion === "pop" || motion === "rise") && "motion-safe:animate-rise-in",
        motion === "nudge" && "motion-safe:animate-nudge",
        tone.box,
        className,
      )}
    >
      <p className={cx("flex items-center gap-2 font-bold", tone.text)}>
        <tone.Icon
          aria-hidden="true"
          className={cx("size-5 shrink-0", motion === "pop" && "motion-safe:animate-pop")}
        />
        {title ?? uiStrings.verdict[verdict]}
      </p>
      {yourAnswer !== undefined && (
        <p className="text-sm">
          <span className="text-ink-2">{uiStrings.yourAnswer}: </span>
          {struck ? <s className="decoration-2 decoration-bad">{yourAnswer}</s> : yourAnswer}
        </p>
      )}
      {solution !== undefined && (
        <p className="font-serif text-xl leading-snug">
          <span className="sr-only">{uiStrings.solution}: </span>
          {solution}
        </p>
      )}
      {children}
      {explanation && (
        <details className="group">
          <summary className="-mx-1 flex min-h-touch cursor-pointer list-none items-center gap-1.5 rounded-sm px-1 font-semibold text-ink-2 text-sm [&::-webkit-details-marker]:hidden">
            <ChevronRight
              aria-hidden="true"
              className="size-4 transition-transform duration-fast group-open:rotate-90"
            />
            {uiStrings.why}
          </summary>
          <div className="pb-1 text-sm leading-relaxed">{explanation}</div>
        </details>
      )}
      {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
    </div>
  );
}
