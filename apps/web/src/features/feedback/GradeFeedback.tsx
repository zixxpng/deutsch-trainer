// The feedback component (WS-03 task 3.11): a GradeResult rendered on the @dt/ui FeedbackPanel shell. Used by every
// feature that grades typed answers (Üben, Karteikarten, Lesen, Hören, Sprechen, Prüfung). No AI calls: AI findings,
// AI explanations and the AI appeal plug in through props (see README.md).

import type { ErrorTag, GradeError, GradeResult, GradeTask, HelperLang, Level } from "@dt/core";
import {
  type AppealEvent,
  type MarkSegment,
  answerHighlights,
  canAppeal,
  rubricView,
  selfAppeal,
  tagInfo,
  wordDiff,
} from "@dt/grader";
import { Button, FeedbackPanel, type FeedbackPanelProps, Link, Popover, ProgressBar, cx, uiStrings } from "@dt/ui";
import { Check, ChevronUp, ExternalLink } from "lucide-react";
import { type ReactNode, useId, useMemo, useState } from "react";
import { Button as AriaButton, Checkbox, DialogTrigger } from "react-aria-components";
import { reportUrl as buildReportUrl } from "./report.js";
import { feedbackStrings as t } from "./strings.js";

/** Rule page of a grammar reference id (`GradeError.refId`). WS-02 owns the Grammatik routes. */
export const defaultRuleHref = (refId: string): string => `/grammatik/${refId}`;

/** A self-assessed rubric criterion the learner ticked or unticked. */
export interface SelfAssessment {
  criterion: string;
  score: number;
  max: number;
}

export interface GradeFeedbackProps extends Omit<FeedbackPanelProps, "verdict" | "yourAnswer"> {
  /** What the grader (or, later, the AI judge) returned. */
  result: GradeResult;
  /** The learner's answer exactly as typed; error spans point into it. */
  answer: string;
  /** The task the answer belongs to: decides the appeal, the rubric view and the report. */
  task?: GradeTask | undefined;
  /** Level of the exercise, for the report. */
  level?: Level | undefined;
  /** Language of `GradeError.helper` (the learner's helper language); sets `lang` and the text direction. */
  helperLang?: HelperLang | undefined;
  /** Link target of "Regel ansehen"; `null` hides the links (e.g. where no Grammatik page exists). */
  ruleHref?: ((refId: string) => string) | null | undefined;
  /** Marks findings as AI suggestions ("Vorschlag der KI"). Default: every finding of a result from the AI layer. */
  isAiFinding?: ((error: GradeError, index: number) => boolean) | undefined;
  /** Extension point for "Warum?": e.g. an AI `explain` answer, shown after the taxonomy explanations. */
  whyExtra?: ReactNode;
  /** "Meine Antwort stimmt auch": `auto` offers it for closed tasks the grader did not accept. */
  appeal?: "auto" | "never" | undefined;
  /** The learner marked the answer as right; record `event.outcome` as the answer's outcome. */
  onAppeal?: ((event: AppealEvent) => void) | undefined;
  /** Controlled appeal state (e.g. restored after a re-render); otherwise the component keeps it. */
  appealed?: boolean | undefined;
  /** Base URL of "Fehler melden" (a GitHub new-issue page); `null` hides the link. */
  reportBaseUrl?: string | null | undefined;
  /** The learner ticked a self-assessed rubric criterion. */
  onSelfAssess?: ((items: SelfAssessment[]) => void) | undefined;
  /** Heading level of the sub-sections (findings, checklist). Default 3, below an exercise's h2. */
  headingLevel?: 2 | 3 | 4 | undefined;
}

/**
 * A GradeResult as feedback: the answer with its findings highlighted (each opens a popover), the corrected version
 * as a word-level diff, "Warum?" with the taxonomy explanation, the rubric for open tasks and the no-AI appeal.
 * A drop-in for `FeedbackPanel`: the shell's props (`title`, `solution`, `explanation`, `actions`, `children`)
 * keep their meaning.
 */
export function GradeFeedback({
  result,
  answer,
  task,
  level,
  helperLang = "en",
  ruleHref = defaultRuleHref,
  isAiFinding,
  whyExtra,
  appeal = "auto",
  onAppeal,
  appealed: appealedProp,
  reportBaseUrl,
  onSelfAssess,
  headingLevel = 3,
  title,
  solution,
  explanation,
  actions,
  children,
  className,
}: GradeFeedbackProps) {
  const [appealEvent, setAppealEvent] = useState<AppealEvent | undefined>(undefined);
  const appealed = appealedProp ?? appealEvent !== undefined;
  const aiFinding = isAiFinding ?? (() => result.layer === "ai");
  const errors = result.errors;
  const highlights = useMemo(() => answerHighlights(answer, errors), [answer, errors]);
  const H = `h${headingLevel}` as const;
  const findingsId = useId();

  const isOpenTask = task?.type === "open" || task?.type === "chat-turn";
  const showAnswer = errors.length > 0 || !isOpenTask;
  const failed = result.verdict === "wrong" || result.verdict === "partial";
  const showDiff = failed && result.corrected !== undefined && result.corrected.trim() !== answer.trim();
  const offerAppeal = appeal === "auto" && canAppeal(result, task);

  const finding = (i: number, opts: { label: boolean }) => {
    const e = errors[i];
    if (!e) return null;
    return (
      <FindingDetails
        error={e}
        ai={aiFinding(e, i)}
        helperLang={helperLang}
        ruleHref={ruleHref}
        showLabel={opts.label}
      />
    );
  };

  const why = whyContent(explanation, errors, whyExtra);

  const appealActions = offerAppeal ? (
    appealed ? (
      reportBaseUrl !== null && (
        // A native link: the app's router would resolve an absolute URL as an app path.
        <a
          href={buildReportUrl({ task, answer, result, level, appeal: appealEvent }, reportBaseUrl ?? undefined)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-touch items-center gap-2 rounded-full bg-surface px-5 font-semibold text-ink transition-colors duration-fast hover:bg-surface-3"
        >
          {t.report}
          <ExternalLink aria-hidden="true" className="size-4" />
          <span className="sr-only"> {uiStrings.opensInNewTab}</span>
        </a>
      )
    ) : (
      <Button
        variant="raised"
        onPress={() => {
          const event = selfAppeal(result, answer, task);
          setAppealEvent(event);
          onAppeal?.(event);
        }}
      >
        {t.appeal}
      </Button>
    )
  ) : null;

  return (
    <FeedbackPanel
      verdict={result.verdict}
      title={
        appealed
          ? t.appealedTitle
          : (title ?? (isOpenTask && result.layer !== "ai" && result.verdict === "partial" ? t.openTitle : undefined))
      }
      explanation={why}
      actions={
        appealActions || actions ? (
          <>
            {appealActions}
            {actions}
          </>
        ) : undefined
      }
      {...(className ? { className } : {})}
    >
      {showAnswer && (
        <AnswerLine
          answer={answer}
          highlights={highlights}
          errors={errors}
          finding={(i) => finding(i, { label: false })}
        />
      )}

      {result.explanation && <p className="text-sm leading-relaxed">{result.explanation}</p>}

      {showDiff && result.corrected !== undefined ? (
        <CorrectedDiff answer={answer} corrected={result.corrected} ai={result.layer === "ai"} />
      ) : (
        solution !== undefined && (
          <p className="font-serif text-xl leading-snug" lang="de">
            <span className="sr-only">{t.corrected}: </span>
            {solution}
          </p>
        )
      )}

      {errors.length > 0 && (
        <div className="flex flex-col gap-2">
          <H id={findingsId} className="font-semibold text-sm">
            {t.findingsTitle(errors.length)}
          </H>
          <ol aria-labelledby={findingsId} className="flex flex-col gap-3">
            {highlights.order.map((i) => (
              <li key={i} className="flex gap-2.5 text-sm">
                <span aria-hidden="true" className="w-4 shrink-0 font-semibold text-ink-2 tabular-nums">
                  {highlights.numbers[i]}
                </span>
                <div className="min-w-0 flex-1">{finding(i, { label: true })}</div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {result.rubric && result.rubric.length > 0 && (
        <Rubric result={result} task={task} heading={H} {...(onSelfAssess ? { onSelfAssess } : {})} />
      )}

      {offerAppeal && (
        <p className="text-ink-2 text-sm" aria-live="polite">
          {appealed ? `${t.appealedNote}${reportBaseUrl !== null ? ` ${t.reportHint}` : ""}` : t.appealHint}
        </p>
      )}

      {children}
    </FeedbackPanel>
  );
}

// ---------------------------------------------------------------------------------------------------------------

function whyContent(explanation: ReactNode, errors: readonly GradeError[], extra: ReactNode): ReactNode {
  const tags = [...new Set(errors.map((e) => e.tag))] as ErrorTag[];
  const infos = tags.map(tagInfo).filter((i) => i.explanation);
  if (!explanation && infos.length === 0 && !extra) return undefined;
  return (
    <div className="flex flex-col gap-2">
      {explanation && <div>{explanation}</div>}
      {infos.length > 0 && (
        <ul className="flex flex-col gap-1">
          {infos.map((i) => (
            <li key={i.tag}>
              <span className="font-semibold">{i.label}:</span> {i.explanation}.
            </li>
          ))}
        </ul>
      )}
      {extra}
    </div>
  );
}

function AiLabel() {
  return (
    <span className="inline-flex items-center rounded-full bg-surface-2 px-2 py-0.5 font-semibold text-ink-2 text-xs">
      {t.aiSuggestion}
    </span>
  );
}

const RTL: ReadonlySet<HelperLang> = new Set<HelperLang>(["ar", "fa"]);

function FindingDetails({
  error,
  ai,
  helperLang,
  ruleHref,
  showLabel,
}: {
  error: GradeError;
  ai: boolean;
  helperLang: HelperLang;
  ruleHref: ((refId: string) => string) | null;
  showLabel: boolean;
}) {
  const info = tagInfo(error.tag);
  const suggestion = error.suggestion && !error.message.includes(error.suggestion) ? error.suggestion : undefined;
  return (
    <div className="flex flex-col gap-1">
      {(showLabel || ai) && (
        <p className="flex flex-wrap items-center gap-2">
          {showLabel && (
            <span className="font-semibold">
              {info.label}
              <span className="sr-only">, {t.severity[error.severity]}</span>
            </span>
          )}
          {ai && <AiLabel />}
        </p>
      )}
      <p>{error.message}</p>
      {suggestion && (
        <p>
          {t.suggestion}:{" "}
          <span className="font-serif" lang="de">
            „{suggestion}“
          </span>
        </p>
      )}
      {error.helper && (
        <p className="text-ink-2" lang={helperLang} dir={RTL.has(helperLang) ? "rtl" : "ltr"}>
          {error.helper}
        </p>
      )}
      {error.refId && ruleHref && (
        <p>
          <Link href={ruleHref(error.refId)} className="inline-flex min-h-touch items-center">
            {t.rule}
          </Link>
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------

const MARK_BASE =
  "inline cursor-pointer rounded-xs bg-surface px-0.5 text-ink underline decoration-2 underline-offset-[0.25em] " +
  "outline-none transition-colors duration-fast data-hovered:bg-surface-2 data-pressed:bg-surface-3 " +
  "data-focus-visible:focus-ring";
const MARK_SEVERITY = {
  major: "decoration-bad decoration-wavy",
  minor: "decoration-ink-2 decoration-dashed",
} as const;

function AnswerLine({
  answer,
  highlights,
  errors,
  finding,
}: {
  answer: string;
  highlights: ReturnType<typeof answerHighlights>;
  errors: readonly GradeError[];
  finding: (i: number) => ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <p className="text-ink-2 text-sm">{t.yourAnswer}</p>
      {answer.trim() === "" && errors.length === 0 ? (
        <p className="text-ink-2 italic">{t.emptyAnswer}</p>
      ) : (
        <p className="whitespace-pre-wrap break-words font-serif text-lg leading-relaxed" lang="de">
          {answer.trim() === "" && <span className="font-sans text-base text-ink-2 italic">{t.emptyAnswer} </span>}
          {highlights.segments.map((s) =>
            s.kind === "text" ? (
              <span key={`t${s.start}`}>{s.text}</span>
            ) : (
              <Mark
                key={`m${s.start}-${s.end}`}
                segment={s}
                numbers={s.errors.map((i) => highlights.numbers[i] ?? 0)}
                errors={errors}
                finding={finding}
              />
            ),
          )}
        </p>
      )}
    </div>
  );
}

function Mark({
  segment,
  numbers,
  errors,
  finding,
}: {
  segment: MarkSegment;
  numbers: number[];
  errors: readonly GradeError[];
  finding: (i: number) => ReactNode;
}) {
  const text = segment.text.trim() ? segment.text : t.missingHere;
  const label = t.markLabel(numbers, t.severity[segment.severity], text);
  const first = errors[segment.errors[0] ?? -1];
  const popoverTitle =
    segment.errors.length > 1 ? t.groupTitle(segment.errors.length) : first ? tagInfo(first.tag).label : undefined;
  return (
    <>
      <DialogTrigger>
        <AriaButton aria-label={label} className={cx(MARK_BASE, MARK_SEVERITY[segment.severity])}>
          {segment.text.trim() ? (
            segment.text
          ) : (
            <ChevronUp aria-hidden="true" className="inline size-[1em] align-[-0.1em]" />
          )}
        </AriaButton>
        <Popover title={popoverTitle} placement="bottom start" className="text-sm">
          <div className="flex flex-col gap-3">
            {segment.errors.map((i) => (
              <div key={i}>{finding(i)}</div>
            ))}
          </div>
        </Popover>
      </DialogTrigger>
      {/* The number links the mark to the list below; the button's label already says it. */}
      <span aria-hidden="true" className="ml-px align-super font-sans font-semibold text-ink-2 text-xs leading-none">
        {numbers.join(",")}
      </span>
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------------

function CorrectedDiff({ answer, corrected, ai }: { answer: string; corrected: string; ai: boolean }) {
  const tokens = useMemo(() => wordDiff(answer, corrected), [answer, corrected]);
  const removed = tokens.filter((x) => x.op === "delete").map((x) => x.text);
  const added = tokens.filter((x) => x.op === "insert").map((x) => x.text);
  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-surface p-4 shadow-card">
      <p className="flex flex-wrap items-center gap-2 text-ink-2 text-sm">
        {t.corrected}
        {ai && <AiLabel />}
      </p>
      <p aria-hidden="true" className="break-words font-serif text-xl leading-relaxed" lang="de">
        {tokens.map((x, k) => {
          const key = `${k}${x.op}`;
          if (x.op === "equal")
            return (
              <span key={key}>
                {x.space}
                {x.text}
              </span>
            );
          if (x.op === "delete")
            return (
              <span key={key}>
                {x.space}
                <del className="text-ink-2 decoration-2 decoration-bad">{x.text}</del>
              </span>
            );
          const [a, b] = x.changed ?? [0, x.text.length];
          return (
            <span key={key}>
              {x.space}
              <ins className="font-semibold underline decoration-2 decoration-ink underline-offset-[0.25em]">
                {x.text.slice(0, a)}
                <mark className="rounded-xs bg-hl px-px text-hl-ink">{x.text.slice(a, b)}</mark>
                {x.text.slice(b)}
              </ins>
            </span>
          );
        })}
      </p>
      <p className="sr-only" lang="de">
        {t.diffSrCorrect(corrected)} {removed.length > 0 && t.diffSrRemoved(removed.join(", "))}{" "}
        {added.length > 0 && t.diffSrAdded(added.join(", "))}
      </p>
      {removed.length > 0 && (
        <p aria-hidden="true" className="text-ink-2 text-xs">
          {t.diffLegend}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------

function Rubric({
  result,
  task,
  heading: H,
  onSelfAssess,
}: {
  result: GradeResult;
  task: GradeTask | undefined;
  heading: "h2" | "h3" | "h4";
  onSelfAssess?: (items: SelfAssessment[]) => void;
}) {
  const items = useMemo(() => rubricView(result, task), [result, task]);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const headingId = useId();
  const toggle = (criterion: string, on: boolean) => {
    const next = { ...ticked, [criterion]: on };
    setTicked(next);
    onSelfAssess?.(
      items
        .filter((r) => r.kind === "self")
        .map((r) => ({ criterion: r.criterion, max: r.max, score: next[r.criterion] ? r.max : 0 })),
    );
  };
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card">
      <H id={headingId} className="font-semibold text-sm">
        {t.rubricTitle}
      </H>
      <ul className="flex flex-col gap-4">
        {items.map((r) =>
          r.kind === "measured" ? (
            <li key={r.criterion} className="flex flex-col gap-1">
              <ProgressBar
                label={r.criterion}
                value={r.score}
                minValue={0}
                maxValue={r.max}
                valueLabel={t.rubricValue(r.score, r.max)}
              />
              <p className="text-ink-2 text-sm">{r.comment}</p>
            </li>
          ) : (
            <li key={r.criterion} className="flex flex-col gap-0.5">
              <p className="font-semibold text-sm">
                {r.criterion}
                {!r.comment.startsWith(t.rubricSelf) && (
                  <span className="font-normal text-ink-2"> · {t.rubricSelf}</span>
                )}
              </p>
              <p className="text-ink-2 text-sm">{r.comment}</p>
              <SelfCheck
                isSelected={ticked[r.criterion] ?? false}
                onChange={(on) => toggle(r.criterion, on)}
                label={`${t.rubricSelfCheck}: ${r.criterion}`}
              />
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

function SelfCheck({
  isSelected,
  onChange,
  label,
}: { isSelected: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <Checkbox
      isSelected={isSelected}
      onChange={onChange}
      aria-label={label}
      className="group flex min-h-touch w-max cursor-pointer items-center gap-2.5 text-sm outline-none"
    >
      <span
        aria-hidden="true"
        className={cx(
          "flex size-6 items-center justify-center rounded-sm border-2 border-line-strong bg-surface transition-colors duration-fast",
          "group-data-selected:border-brand group-data-selected:bg-brand group-data-focus-visible:focus-ring",
        )}
      >
        <Check className="size-4 text-on-brand opacity-0 group-data-selected:opacity-100" />
      </span>
      {t.rubricSelfCheck}
    </Checkbox>
  );
}
