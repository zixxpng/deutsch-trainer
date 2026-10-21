// Type presentation (legacy `renderAdaptive`, mode "type"; also "Meine Fehler"): the learner types the gap.
// Exact or accepted variant → right; one-letter slip → "Fast. Nur vertippt?" with an honest choice (legacy typo
// check, here the grader's "partial"); otherwise wrong, with "Meine Antwort stimmt auch" for a variant the
// accepted answers do not list (an honest self-assessment until WS-03's AI judge exists).

import type { GradeResult, GradeTask } from "@dt/core";
import { gradeTaskFor, hasTwoParts, sentenceParts, solutionSegments, typeHint } from "@dt/engine/light";
import { Button, ExerciseFrame, ExerciseSentence, TextField, UmlautBar } from "@dt/ui";
import { useEffect, useRef, useState } from "react";
import { GradeFeedback } from "../../feedback/GradeFeedback.js";
import { t } from "../strings.js";
import { AutoFocus, Feedback, GapSentence, Hints, Segments, SessionFooter, useShortcuts } from "./common.js";
import type { PlayerProps } from "./types.js";

type Phase = "ask" | "confirm" | "shown";

export function TypePlayer({
  exercise: ex,
  meta,
  grade,
  onDone,
  onSwitch,
}: PlayerProps & { onSwitch?: (() => void) | undefined }) {
  const [value, setValue] = useState("");
  const [phase, setPhase] = useState<Phase>("ask");
  const [result, setResult] = useState<GradeResult | null>(null);
  const [task, setTask] = useState<GradeTask | null>(null);
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(Date.now()).current;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Focus the field on devices with a keyboard; on phones the learner taps it (the keyboard would cover the task).
    if (window.matchMedia?.("(pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true });
  }, []);

  const check = async () => {
    if (phase !== "ask" || busy || !value.trim()) return;
    const task = gradeTaskFor(ex, "type");
    if (!task) return;
    setBusy(true);
    const r = await grade(task, value, { mode: "type", startedAt });
    setBusy(false);
    setTask(task);
    setResult(r);
    setPhase(r.verdict === "partial" ? "confirm" : "shown");
  };
  const finish = (verdict: GradeResult["verdict"]) => {
    if (!result) return;
    onDone({
      verdict,
      score: verdict === "wrong" ? Math.min(result.score, 0.45) : verdict === result.verdict ? result.score : 0.9,
      errors: verdict === "wrong" || verdict === "partial" ? result.errors.map((e) => e.tag) : [],
      durationMs: Date.now() - startedAt,
    });
  };

  useShortcuts({
    onEnter: () => {
      if (phase === "shown" && result) finish(result.verdict);
      else if (phase === "confirm") finish("partial");
    },
  });

  const sentence = "sentence" in ex && ex.sentence ? ex.sentence : null;
  const hint = typeHint(ex);
  const solution = solutionSegments(ex);
  const right = result && (result.verdict === "correct" || result.verdict === "acceptable");
  const articleNote =
    right &&
    result.verdict === "acceptable" &&
    ex.tags?.includes("voc") &&
    /^(der|die|das) /.test(solution[0]?.text ?? "");

  return (
    <>
      <ExerciseFrame
        meta={meta}
        prompt={ex.prompt}
        feedback={
          result &&
          (phase === "confirm" ? (
            <Feedback
              verdict="partial"
              title={t.typoTitle}
              yourAnswer={value}
              solution={solution}
              errors={result.errors}
            >
              <p className="text-sm">{t.typoNote}</p>
            </Feedback>
          ) : (
            // WS-03's feedback: error marks in the answer, the corrected version and "Warum?". The appeal stays
            // the footer's "Meine Antwort stimmt auch"; "Fehler melden" waits for the public repository.
            <GradeFeedback
              result={result}
              answer={value}
              {...(task ? { task } : {})}
              solution={<Segments parts={solution} />}
              {...(ex.explanation ? { explanation: <p className="whitespace-pre-line">{ex.explanation}</p> } : {})}
              appeal="never"
              reportBaseUrl={null}
            >
              {articleNote && <p className="text-sm">{t.articleNote}</p>}
            </GradeFeedback>
          ))
        }
      >
        {sentence && (
          <ExerciseSentence>
            {sentence.includes("___") ? <GapSentence parts={sentenceParts(sentence)} /> : sentence}
          </ExerciseSentence>
        )}
        <Hints items={[hint]} />
        {hasTwoParts(ex) && <p className="text-ink-2 text-sm">{t.twoGaps}</p>}
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            if (phase === "ask") void check();
            else if (phase === "shown" && result) finish(result.verdict);
          }}
          className="flex flex-col gap-3"
        >
          <TextField
            aria-label={t.yourAnswer}
            variant="answer"
            value={value}
            onChange={setValue}
            isReadOnly={phase !== "ask"}
            inputRef={inputRef}
            autoComplete="off"
            spellCheck="false"
            autoCorrect="off"
            enterKeyHint="go"
          />
          <UmlautBar targetRef={inputRef} isDisabled={phase !== "ask"} />
        </form>
        {onSwitch && phase === "ask" && (
          <button
            type="button"
            onClick={onSwitch}
            className="min-h-touch self-start rounded-xs font-medium text-ink-2 text-sm underline decoration-line-strong underline-offset-3 hover:text-ink"
          >
            {t.showChoices}
          </button>
        )}
      </ExerciseFrame>
      <SessionFooter>
        {phase === "ask" && (
          <Button size="lg" isDisabled={!value.trim()} onPress={() => void check()}>
            {t.check}
          </Button>
        )}
        {phase === "confirm" && (
          <>
            <Button size="lg" variant="secondary" onPress={() => finish("wrong")}>
              {t.typoNo}
            </Button>
            <AutoFocus>
              <Button className="flex-1" size="lg" onPress={() => finish("partial")}>
                {t.typoYes}
              </Button>
            </AutoFocus>
          </>
        )}
        {phase === "shown" && result && (
          <>
            {!right && (
              <Button size="lg" variant="secondary" onPress={() => finish("acceptable")}>
                {t.alsoRight}
              </Button>
            )}
            <AutoFocus>
              <Button className="flex-1" size="lg" onPress={() => finish(result.verdict)}>
                {t.next}
              </Button>
            </AutoFocus>
          </>
        )}
      </SessionFooter>
    </>
  );
}
