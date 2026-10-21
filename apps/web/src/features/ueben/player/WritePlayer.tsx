// Write presentation (legacy `renderAdaptive`, mode "write"): the learner writes the whole sentence. A match with the
// model answer is right; otherwise there are often several right formulations, so the learner compares with the
// model answer and judges honestly (legacy behaviour, until WS-03's AI judge exists). The grader's notes help.

import type { GradeResult } from "@dt/core";
import { gradeTaskFor, sentenceParts, solutionSegments, wordDiff, writeTask } from "@dt/engine/light";
import { Button, ExerciseFrame, ExerciseSentence, TextArea, UmlautBar } from "@dt/ui";
import { useEffect, useRef, useState } from "react";
import { t } from "../strings.js";
import { AutoFocus, Feedback, GapSentence, SessionFooter, useShortcuts } from "./common.js";
import type { PlayerProps } from "./types.js";

type Phase = "ask" | "compare" | "shown";

export function WritePlayer({
  exercise: ex,
  meta,
  grade,
  onDone,
  onSwitch,
}: PlayerProps & { onSwitch?: (() => void) | undefined }) {
  const task = writeTask(ex);
  const [value, setValue] = useState("");
  const [phase, setPhase] = useState<Phase>("ask");
  const [result, setResult] = useState<GradeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(Date.now()).current;
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) areaRef.current?.focus({ preventScroll: true });
  }, []);

  const check = async () => {
    if (phase !== "ask" || busy || !value.trim()) return;
    const gradeTask = gradeTaskFor(ex, "write");
    if (!gradeTask) return;
    setBusy(true);
    const r = await grade(gradeTask, value, { mode: "write", startedAt });
    setBusy(false);
    setResult(r);
    setPhase(r.verdict === "correct" || r.verdict === "acceptable" ? "shown" : "compare");
  };
  const finish = (verdict: GradeResult["verdict"]) => {
    if (!result) return;
    onDone({
      verdict,
      score: verdict === "wrong" ? Math.min(result.score, 0.45) : verdict === result.verdict ? result.score : 0.9,
      errors: verdict === "wrong" ? result.errors.map((e) => e.tag) : [],
      durationMs: Date.now() - startedAt,
    });
  };

  useShortcuts({ onEnter: () => phase === "shown" && result && finish(result.verdict) });

  const model = task?.models[0] ?? "";
  const solution = solutionSegments(ex);
  return (
    <>
      <ExerciseFrame
        meta={meta}
        prompt={
          <>
            {task?.instruction ?? ex.prompt} <strong className="text-ink">{t.writeWhole}</strong>
          </>
        }
        feedback={
          result &&
          (phase === "compare" ? (
            <Feedback
              verdict="partial"
              title={t.compareTitle}
              solution={solution}
              explanation={ex.explanation}
              errors={result.errors}
            >
              <p className="text-sm">
                <span className="text-ink-2">{t.yourSentence}: </span>
                {wordDiff(value, model).map((w, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: words of one answer
                  <span key={i}>
                    {i > 0 && " "}
                    {w.inModel ? w.word : <s className="decoration-2 decoration-bad">{w.word}</s>}
                  </span>
                ))}
              </p>
              <p className="text-ink-2 text-sm">{t.compareNote}</p>
            </Feedback>
          ) : (
            <Feedback verdict={result.verdict} solution={solution} explanation={ex.explanation} />
          ))
        }
      >
        {task?.original && (
          <ExerciseSentence>
            {task.original.includes("___") ? <GapSentence parts={sentenceParts(task.original)} /> : task.original}
          </ExerciseSentence>
        )}
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            void check();
          }}
          className="flex flex-col gap-3"
        >
          <TextArea
            aria-label={t.yourSentence}
            variant="answer"
            rows={3}
            value={value}
            onChange={setValue}
            isReadOnly={phase !== "ask"}
            textAreaRef={areaRef}
            showWordCount={false}
            description={t.writeHint}
            spellCheck="false"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                void check();
              }
            }}
          />
          <UmlautBar targetRef={areaRef} isDisabled={phase !== "ask"} />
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
        {phase === "compare" && (
          <>
            <AutoFocus>
              <Button className="flex-1" size="lg" variant="secondary" onPress={() => finish("wrong")}>
                {t.writeNo}
              </Button>
            </AutoFocus>
            <Button size="lg" onPress={() => finish("acceptable")}>
              {t.writeYes}
            </Button>
          </>
        )}
        {phase === "shown" && result && (
          <AutoFocus>
            <Button className="flex-1" size="lg" onPress={() => finish(result.verdict)}>
              {t.next}
            </Button>
          </AutoFocus>
        )}
      </SessionFooter>
    </>
  );
}
