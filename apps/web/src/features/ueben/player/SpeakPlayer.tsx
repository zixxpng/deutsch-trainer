// Laut-Modus (legacy `renderSpeakItem`): say the whole sentence aloud, then compare with the solution and judge
// honestly. No answer text, so nothing to grade: the learner's own judgement is recorded.

import { sentenceParts, solutionSegments } from "@dt/engine/light";
import { Button, ExerciseFrame, ExerciseSentence } from "@dt/ui";
import { useRef, useState } from "react";
import { t } from "../strings.js";
import { AutoFocus, GapSentence, Hints, NeutralPanel, Segments, SessionFooter, useShortcuts } from "./common.js";
import type { PlayerProps } from "./types.js";

export function SpeakPlayer({ exercise: ex, meta, rng, onDone }: PlayerProps) {
  const [shown, setShown] = useState(false);
  const startedAt = useRef(Date.now()).current;
  const [hints] = useState(() => (ex.kind === "tiles" ? rng.shuffle([...ex.tiles]).map((text) => ({ text })) : []));
  const done = (ok: boolean) =>
    onDone({ verdict: ok ? "correct" : "wrong", score: ok ? 1 : 0, durationMs: Date.now() - startedAt });
  useShortcuts({ onEnter: () => !shown && setShown(true) });

  const sentence = ex.kind === "tiles" ? null : "sentence" in ex ? (ex.sentence ?? null) : null;
  return (
    <>
      <ExerciseFrame
        meta={meta}
        prompt={ex.prompt}
        feedback={
          shown && (
            <NeutralPanel title={t.solutionTitle}>
              <p className="font-serif text-xl leading-snug">
                <Segments parts={solutionSegments(ex)} />
              </p>
              <p className="whitespace-pre-line text-sm">{ex.explanation}</p>
            </NeutralPanel>
          )
        }
      >
        <ExerciseSentence>
          {ex.kind === "tiles" ? (
            <>
              {ex.pre} <GapSentence parts={[null]} />
              {ex.post}
            </>
          ) : (
            sentence && <GapSentence parts={sentenceParts(sentence)} />
          )}
        </ExerciseSentence>
        <Hints items={hints} />
        <p className="font-semibold">{t.speakPrompt}</p>
      </ExerciseFrame>
      <SessionFooter>
        {shown ? (
          <>
            <AutoFocus>
              <Button className="flex-1" size="lg" variant="secondary" onPress={() => done(false)}>
                {t.speakNo}
              </Button>
            </AutoFocus>
            <Button size="lg" onPress={() => done(true)}>
              {t.speakYes}
            </Button>
          </>
        ) : (
          <Button size="lg" onPress={() => setShown(true)}>
            {t.showSolution}
          </Button>
        )}
      </SessionFooter>
    </>
  );
}
