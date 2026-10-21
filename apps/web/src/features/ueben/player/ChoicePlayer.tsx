// Choose presentation (legacy `renderItem` with t:"mc"): options shuffled for display, 1–4 select, Enter checks.

import type { GradeResult } from "@dt/core";
import {
  displayOptions,
  expectedAnswer,
  finalVerdict,
  gradeTaskFor,
  sentenceParts,
  solutionSegments,
} from "@dt/engine/light";
import { Button, ChoiceGroup, ChoiceOption, ExerciseFrame, ExerciseSentence } from "@dt/ui";
import { useMemo, useRef, useState } from "react";
import { t } from "../strings.js";
import { AutoFocus, Feedback, GapSentence, SessionFooter, focusOption, useShortcuts } from "./common.js";
import type { PlayerProps } from "./types.js";

export function ChoicePlayer({
  exercise: ex,
  meta,
  rng,
  grade,
  onDone,
  switched,
}: PlayerProps & { switched?: boolean }) {
  const options = useMemo(() => displayOptions(ex, rng), [ex, rng]);
  const answer = expectedAnswer(ex);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<GradeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(Date.now()).current;

  const check = async () => {
    if (!value || result || busy) return;
    const task = gradeTaskFor(ex, "choose");
    if (!task) return;
    setBusy(true);
    const graded = await grade(task, value, { mode: "choose", startedAt });
    setResult(finalVerdict("choose", graded, value === answer));
    setBusy(false);
  };
  const next = () => {
    if (!result) return;
    onDone({
      verdict: result.verdict,
      score: result.score,
      errors: result.errors.map((e) => e.tag),
      durationMs: Date.now() - startedAt,
      ...(switched ? { mode: "mc" as const } : {}),
    });
  };

  useShortcuts({
    onEnter: () => (result ? next() : void check()),
    onNumber: (i) => {
      const o = options[i];
      if (o === undefined || result) return;
      setValue(o);
      focusOption(o);
    },
  });

  const sentence = "sentence" in ex && ex.sentence ? ex.sentence : null;
  return (
    <>
      <ExerciseFrame
        meta={meta}
        prompt={ex.prompt}
        feedback={
          result && (
            <Feedback
              verdict={result.verdict}
              solution={solutionSegments(ex)}
              explanation={ex.explanation}
              errors={result.errors}
            />
          )
        }
      >
        {sentence && (
          <ExerciseSentence>
            <GapSentence parts={sentenceParts(sentence)} />
          </ExerciseSentence>
        )}
        <ChoiceGroup label={t.chooseLabel} value={value} onChange={setValue} isDisabled={!!result}>
          {options.map((o, i) => (
            <ChoiceOption
              key={o}
              value={o}
              {...(i < 4 ? { shortcut: String(i + 1) } : {})}
              {...(result && o === answer ? { status: "correct" as const } : {})}
              {...(result && o === value && o !== answer ? { status: "wrong" as const } : {})}
            >
              {o}
            </ChoiceOption>
          ))}
        </ChoiceGroup>
      </ExerciseFrame>
      <SessionFooter>
        {result ? (
          <AutoFocus>
            <Button className="flex-1" size="lg" onPress={next}>
              {t.next}
            </Button>
          </AutoFocus>
        ) : (
          <Button size="lg" isDisabled={!value} onPress={() => void check()}>
            {t.check}
          </Button>
        )}
      </SessionFooter>
    </>
  );
}
