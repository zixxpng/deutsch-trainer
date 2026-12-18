// A module's reading text with its quiz (legacy `readHTML`, `answerRead`): options shuffled, each answer marked at
// once; when every question is answered the result is stored as a `lesen` learning event.

import type { Level, Rng } from "@dt/core";
import { clockAt, readingEvent } from "@dt/engine/light";
import { cx } from "@dt/ui";
import { Check, ChevronRight, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { Practice } from "../ueben/data/practice.js";
import { t } from "./strings.js";

export interface Reading {
  title: string;
  text: string;
  questions: { q: string; answer: string; distractors: string[] }[];
}

export function ReadingQuiz({
  reading,
  chapterId,
  moduleIndex,
  level,
  practice,
  result,
  rng,
}: {
  reading: Reading;
  chapterId: string;
  moduleIndex: number;
  level: Level;
  practice: Practice | null;
  result: { correct: number; total: number } | undefined;
  rng: Rng;
}) {
  const options = useMemo(
    () => reading.questions.map((q) => rng.shuffle([q.answer, ...q.distractors])),
    [reading, rng],
  );
  const [picked, setPicked] = useState<(string | null)[]>(() => reading.questions.map(() => null));
  const done = picked.every((p) => p !== null);
  const correct = picked.filter((p, j) => p === reading.questions[j]?.answer).length;

  const pick = (j: number, o: string) => {
    if (picked[j] !== null) return;
    const next = picked.map((p, i) => (i === j ? o : p));
    setPicked(next);
    if (next.every((p) => p !== null) && practice) {
      const ok = next.filter((p, i) => p === reading.questions[i]?.answer).length;
      void practice.appendEvents([readingEvent(chapterId, moduleIndex, ok, next.length, clockAt(Date.now()), level)]);
    }
  };

  const summary = done
    ? t.readResult(correct, picked.length)
    : result
      ? t.readResult(result.correct, result.total)
      : t.questions(reading.questions.length);

  return (
    <details className="group rounded-lg bg-surface-2">
      <summary className="flex min-h-touch cursor-pointer list-none items-center gap-3 rounded-lg px-5 py-3 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 transition-transform duration-fast group-open:rotate-90"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-ink-2 text-sm">{t.readingText}</span>
          <b className="font-semibold">{reading.title}</b>
        </span>
        <span className="shrink-0 text-ink-2 text-sm">{summary}</span>
      </summary>
      <div className="flex flex-col gap-5 px-4 pb-4">
        <div lang="de" className="type-reading flex max-w-reader flex-col gap-3">
          {reading.text.split(/\n+/).map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
        <ol aria-label={t.questionsLabel} className="flex flex-col gap-4">
          {reading.questions.map((q, j) => (
            <li key={q.q} className="flex flex-col gap-2">
              <p className="font-semibold">
                {j + 1}. {q.q}
              </p>
              <div className="flex flex-col gap-2">
                {(options[j] ?? []).map((o) => {
                  const p = picked[j];
                  const status = p === null ? undefined : o === q.answer ? "correct" : o === p ? "wrong" : undefined;
                  return (
                    <button
                      key={o}
                      type="button"
                      disabled={p !== null}
                      onClick={() => pick(j, o)}
                      className={cx(
                        "flex min-h-touch items-center gap-2 rounded-lg px-4 py-2 text-left font-serif transition-colors duration-fast",
                        status === "correct"
                          ? "bg-ok-soft ring-2 ring-ok ring-inset"
                          : status === "wrong"
                            ? "bg-bad-soft ring-2 ring-bad ring-inset"
                            : "bg-surface hover:bg-surface-3 disabled:hover:bg-surface",
                      )}
                    >
                      <span className="min-w-0 flex-1">{o}</span>
                      {status === "correct" && <Check aria-hidden="true" className="size-5 shrink-0 text-ok" />}
                      {status === "wrong" && <X aria-hidden="true" className="size-5 shrink-0 text-bad" />}
                      {status && <span className="sr-only">, {status === "correct" ? "richtig" : "falsch"}</span>}
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
        </ol>
        <output className="block text-sm empty:hidden">
          {done && `${t.readResult(correct, picked.length)}. ${correct === picked.length ? t.readAll : t.readAgain}`}
        </output>
        {done && (
          <div className="flex max-w-reader flex-col gap-2 rounded-md bg-surface p-4">
            <h3 className="font-semibold">{t.retell}</h3>
            <p>{t.retellTask(level === "C1")}</p>
          </div>
        )}
      </div>
    </details>
  );
}
