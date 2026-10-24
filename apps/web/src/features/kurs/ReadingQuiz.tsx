// A module's reading text (design v5): the text in Literata with the module's words marked, a word panel beside it
// (below on phones) that explains the tapped word, read-aloud on the device, and the quiz under the text. Options
// are shuffled, each answer is marked at once; when every question is answered the result is stored as a `lesen`
// learning event.

import type { Level, Rng } from "@dt/core";
import { clockAt, readingEvent } from "@dt/engine/light";
import { ArticleTag, Emoji, cx } from "@dt/ui";
import { Check, Pause, Volume2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Practice } from "../ueben/data/practice.js";
import { type VocabRef, markVocabulary } from "./highlight.js";
import { t } from "./strings.js";

export interface Reading {
  title: string;
  text: string;
  questions: { q: string; answer: string; distractors: string[] }[];
}

export interface Word extends VocabRef {
  definition: string;
  article?: "der" | "die" | "das" | undefined;
  kind: string;
  plural?: string | null | undefined;
}

const restOf = (w: Word) => (w.article ? w.lemma.replace(/^(der|die|das) /, "") : w.lemma);

/** Reads German text aloud with the device's own voice; one utterance at a time. */
function useSpeech() {
  const [speaking, setSpeaking] = useState<string | null>(null);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const toggle = (key: string, text: string) => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    if (speaking === key) {
      setSpeaking(null);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    u.rate = 0.92;
    u.onend = () => setSpeaking((s) => (s === key ? null : s));
    setSpeaking(key);
    synth.speak(u);
  };
  return { supported, speaking, toggle };
}

export function ReadingQuiz({
  reading,
  words,
  chapterId,
  moduleIndex,
  level,
  practice,
  result,
  rng,
}: {
  reading: Reading;
  words: readonly Word[];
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
  const paragraphs = useMemo(
    () => reading.text.split(/\n+/).map((p) => markVocabulary(p, words)),
    [reading.text, words],
  );
  const [picked, setPicked] = useState<(string | null)[]>(() => reading.questions.map(() => null));
  const [focus, setFocus] = useState<number | null>(null);
  const speech = useSpeech();
  const done = picked.every((p) => p !== null);
  const correct = picked.filter((p, j) => p === reading.questions[j]?.answer).length;
  const minutes = Math.max(1, Math.round(reading.text.split(/\s+/).length / 130));
  const key = `${chapterId}-${moduleIndex}`;

  const pick = (j: number, o: string) => {
    if (picked[j] !== null) return;
    const next = picked.map((p, i) => (i === j ? o : p));
    setPicked(next);
    if (next.every((p) => p !== null) && practice) {
      const ok = next.filter((p, i) => p === reading.questions[i]?.answer).length;
      void practice.appendEvents([readingEvent(chapterId, moduleIndex, ok, next.length, clockAt(Date.now()), level)]);
    }
  };

  const status = done
    ? t.readResult(correct, picked.length)
    : result
      ? t.readResult(result.correct, result.total)
      : t.questions(reading.questions.length);
  const word = focus === null ? undefined : words[focus];

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <article aria-labelledby={`read-${key}`} className="flex min-w-0 flex-col gap-5">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-ink-2 text-sm">
              {t.readingText} · {t.minutes(minutes)} · {status}
            </span>
            <h3 id={`read-${key}`} className="font-serif text-2xl leading-snug">
              {reading.title}
            </h3>
          </div>
          {speech.supported && (
            <button
              type="button"
              onClick={() => speech.toggle(key, `${reading.title}. ${reading.text}`)}
              aria-pressed={speech.speaking === key}
              className="flex min-h-touch items-center gap-2 rounded-full bg-surface-2 px-4 font-semibold text-sm transition-[background-color,transform] duration-fast hover:bg-surface-3 active:scale-[0.97] focus-visible:focus-ring"
            >
              {speech.speaking === key ? (
                <Pause aria-hidden="true" className="size-4" />
              ) : (
                <Volume2 aria-hidden="true" className="size-4" />
              )}
              {speech.speaking === key ? t.stopReading : t.readAloud}
            </button>
          )}
        </header>
        {words.length > 0 && (
          <p className="flex items-center gap-2 text-ink-2 text-sm">
            <Emoji name="bulb" size="xs" />
            {t.tapHint}
          </p>
        )}
        <div lang="de" className="type-reading flex max-w-reader flex-col gap-4">
          {paragraphs.map((segs) => (
            <p key={segs.map((s) => s.text).join("")}>
              {segs.map((s, i) =>
                "word" in s ? (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: segments of one paragraph keep their order
                    key={i}
                    type="button"
                    onClick={() => setFocus(s.word)}
                    aria-pressed={focus === s.word}
                    className={cx(
                      "-mx-0.5 rounded-xs px-0.5 decoration-2 underline-offset-4 transition-colors duration-fast focus-visible:focus-ring",
                      focus === s.word
                        ? "bg-hl text-hl-ink"
                        : "bg-brand-soft underline decoration-brand/40 hover:bg-hl-soft",
                    )}
                  >
                    {s.text}
                  </button>
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: segments of one paragraph keep their order
                  <span key={i}>{s.text}</span>
                ),
              )}
            </p>
          ))}
        </div>

        <section aria-labelledby={`quiz-${key}`} className="flex flex-col gap-4 rounded-lg bg-surface-2 p-5">
          <h4 id={`quiz-${key}`} className="type-subheading flex items-center gap-2">
            <Emoji name="sparkles" size="xs" />
            {t.quizTitle}
          </h4>
          <ol aria-label={t.questionsLabel} className="flex flex-col gap-5">
            {reading.questions.map((q, j) => (
              <li key={q.q} className="flex flex-col gap-2">
                <p className="font-semibold">
                  {j + 1}. {q.q}
                </p>
                <div className="grid gap-2 md:grid-cols-2">
                  {(options[j] ?? []).map((o) => {
                    const p = picked[j];
                    const st = p === null ? undefined : o === q.answer ? "correct" : o === p ? "wrong" : undefined;
                    return (
                      <button
                        key={o}
                        type="button"
                        disabled={p !== null}
                        onClick={() => pick(j, o)}
                        className={cx(
                          "flex min-h-touch items-center gap-2 rounded-md px-4 py-2.5 text-left font-serif transition-[background-color,transform] duration-fast",
                          "focus-visible:focus-ring enabled:active:scale-[0.98]",
                          st === "correct"
                            ? "bg-ok-soft ring-2 ring-ok ring-inset motion-safe:animate-pop"
                            : st === "wrong"
                              ? "bg-bad-soft ring-2 ring-bad ring-inset motion-safe:animate-nudge"
                              : "bg-surface hover:bg-surface-3 disabled:opacity-70 disabled:hover:bg-surface",
                        )}
                      >
                        <span className="min-w-0 flex-1">{o}</span>
                        {st === "correct" && <Check aria-hidden="true" className="size-5 shrink-0 text-ok" />}
                        {st === "wrong" && <X aria-hidden="true" className="size-5 shrink-0 text-bad" />}
                        {st && <span className="sr-only">, {st === "correct" ? "richtig" : "falsch"}</span>}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>
          <output className="block font-semibold empty:hidden">
            {done && `${t.readResult(correct, picked.length)}. ${correct === picked.length ? t.readAll : t.readAgain}`}
          </output>
        </section>
      </article>

      <aside aria-label={t.wordPanel} className="flex flex-col gap-3 xl:sticky xl:top-6 xl:self-start">
        <div className="flex flex-col gap-3 rounded-lg bg-surface-2 p-5" aria-live="polite">
          {word ? (
            <div key={focus} className="flex flex-col gap-3 motion-safe:animate-rise-in">
              <span className="text-ink-2 text-sm">{t.kind[word.kind] ?? (word.article ? t.noun : t.word)}</span>
              <p className="flex flex-wrap items-center gap-2 font-serif text-2xl leading-tight" lang="de">
                {word.article && <ArticleTag article={word.article} />}
                {restOf(word)}
              </p>
              {word.plural && <p className="text-ink-2 text-sm">{t.plural(word.plural)}</p>}
              <p>{word.definition}</p>
              {speech.supported && (
                <button
                  type="button"
                  onClick={() => speech.toggle(`w-${key}-${focus}`, word.lemma)}
                  className="flex min-h-touch items-center gap-2 self-start rounded-full bg-surface px-4 font-semibold text-sm shadow-xs transition-transform duration-fast active:scale-[0.97] focus-visible:focus-ring"
                >
                  <Volume2 aria-hidden="true" className="size-4" />
                  {t.listen}
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Emoji name="magnifier" size="md" />
              <p className="font-semibold">{t.wordPanelEmpty}</p>
              <p className="text-ink-2 text-sm">{t.wordPanelHint}</p>
            </div>
          )}
        </div>
        {words.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-sm">{t.moduleWords}</span>
            <ul className="flex flex-wrap gap-1.5">
              {words.map((w, i) => (
                <li key={w.lemma}>
                  <button
                    type="button"
                    onClick={() => setFocus(i)}
                    aria-pressed={focus === i}
                    className={cx(
                      "min-h-9 rounded-full px-3 text-sm transition-colors duration-fast focus-visible:focus-ring",
                      focus === i ? "bg-ink text-on-ink" : "bg-surface shadow-xs hover:bg-surface-2",
                    )}
                  >
                    {w.lemma}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}
