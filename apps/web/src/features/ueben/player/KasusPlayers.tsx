// The Kasus trainer modes (legacy 30-kasus-engine.js): Endungen (tap), Schreiben (type), Kasus? (case),
// Fehler finden (spot) and Sprechen (speak). The phrase data comes from @dt/content (KasusPhraseData, CCR-021);
// the mode is chosen by the engine ("Automatisch") or set by the learner.

import type { KasusPhraseData, KasusRole } from "@dt/content";
import type { ErrorTag, GradeResult } from "@dt/core";
import {
  type AnswerInput,
  KASUS_CASES,
  gradeTaskFor,
  kasusSolution,
  kasusSpotWords,
  kasusTapAnswer,
  kasusTapWords,
  kasusTapWrong,
  kasusTypedOk,
  kasusTypedWrong,
  sentenceParts,
  spotAnswer,
} from "@dt/engine/light";
import {
  Button,
  Chip,
  ChipGroup,
  ChoiceGroup,
  ChoiceOption,
  ExerciseFrame,
  ExerciseSentence,
  TextField,
  UmlautBar,
  cx,
} from "@dt/ui";
import { Check, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { PracticeSettings } from "../data/practice.js";
import { t } from "../strings.js";
import {
  AutoFocus,
  Feedback,
  GapSentence,
  Hints,
  NeutralPanel,
  Segments,
  SessionFooter,
  focusOption,
  useShortcuts,
} from "./common.js";
import type { PlayerProps } from "./types.js";

const phraseOf = (p: PlayerProps): KasusPhraseData | null =>
  p.exercise.kind === "kasus" ? (p.exercise.phrase as unknown as KasusPhraseData) : null;

/** Meta line: context, and the case with its trigger unless the learner recognises it (legacy `metaHTML`). */
export function kasusMeta(p: KasusPhraseData, settings: PracticeSettings, hideCase = false): ReactNode {
  return (
    <>
      <span>{p.contextLabel}</span>
      <span>{!hideCase && settings.showCase ? `${p.caseName} · ${p.trigger}` : t.kasusSelf}</span>
    </>
  );
}

/** Legacy `hintsHTML`: determiner, adjective, noun; plural; the noun with its article. */
function kasusHints(p: KasusPhraseData, settings: PracticeSettings, words = true) {
  const h: { text: string; soft?: boolean }[] = [];
  if (words) {
    h.push(p.hints.determiner ? { text: p.hints.determiner } : { text: t.noArticle, soft: true });
    if (p.hints.adjective) h.push({ text: p.hints.adjective });
    h.push({ text: p.hints.noun });
  }
  if (p.hints.plural) h.push({ text: t.plural, soft: true });
  if (settings.showGender && p.hints.gender) h.push({ text: p.hints.gender, soft: true });
  return h;
}

/** The five-step explanation; steps that explain a mistake are marked (legacy `chainHTML`). */
function Chain({ p, wrong }: { p: KasusPhraseData; wrong: readonly string[] }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold">{t.chainTitle}</p>
      <ol className="flex flex-col gap-1">
        {p.chain.map((s) => {
          const err = !!s.r && wrong.includes(s.r);
          return (
            <li
              key={s.k}
              className={cx("grid grid-cols-[6.5rem_1fr] gap-2 rounded-sm px-2 py-1", err && "bg-bad-soft")}
            >
              <span className="font-semibold text-ink-2">
                {s.k}
                {err && <span className="sr-only"> (hier lag der Fehler)</span>}
              </span>
              <span>{s.v}</span>
            </li>
          );
        })}
      </ol>
      {p.spoken && <p className="text-ink-2">{t.spoken(p.spoken)}</p>}
    </div>
  );
}

function PhraseSentence({ p, fill }: { p: KasusPhraseData; fill?: ReactNode }) {
  const parts = sentenceParts(p.sentence);
  if (fill === undefined) return <GapSentence parts={parts} />;
  return (
    <>
      {parts.map((part, i) =>
        // biome-ignore lint/suspicious/noArrayIndexKey: parts of one sentence
        part === null ? <span key={i}>{fill}</span> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

const ROLE_TAG: Readonly<Record<string, ErrorTag>> = {
  Artikel: "ENDUNG.ARTIKEL",
  Adjektiv: "ENDUNG.ADJEKTIV",
  Nomen: "ENDUNG.NOMEN",
};

/** The engine input of a Kasus answer; wrong words become error tags as in the legacy statistics (`kt3-stats`). */
function kasusInput(ok: boolean, score: number, roles: readonly string[], startedAt: number): AnswerInput {
  return {
    verdict: ok ? "correct" : "wrong",
    score: ok ? 1 : Math.min(score, 0.45),
    errors: ok ? [] : roles.map((r) => ROLE_TAG[r] ?? "REKTION"),
    durationMs: Date.now() - startedAt,
  };
}

// ---------- Endungen (tap) ----------

export function KasusTapPlayer(props: PlayerProps) {
  const p = phraseOf(props) as KasusPhraseData;
  const { meta, settings, grade, onDone } = props;
  const [choices, setChoices] = useState<(string | null)[]>(() => p.slots.map(() => null));
  const [result, setResult] = useState<{ r: GradeResult; wrong: KasusRole[] } | null>(null);
  const startedAt = useRef(Date.now()).current;
  const answer = kasusTapAnswer(p, choices);

  const check = async () => {
    if (result || answer === null) return;
    const wrong = kasusTapWrong(p, choices);
    const task = gradeTaskFor(props.exercise, "type");
    if (!task) return;
    const r = await grade(task, answer, { mode: "tiles", startedAt });
    setResult({ r: wrong.length ? { ...r, verdict: "wrong" } : r, wrong });
  };
  const next = () => result && onDone(kasusInput(result.wrong.length === 0, result.r.score, result.wrong, startedAt));
  useShortcuts({ onEnter: () => (result ? next() : void check()) });

  const words = kasusTapWords(p, choices);
  const ok = result && result.wrong.length === 0;
  return (
    <>
      <ExerciseFrame
        meta={meta ?? kasusMeta(p, settings)}
        prompt={t.kmodes.tap.d}
        feedback={
          result && (
            <Feedback
              verdict={ok ? "correct" : "wrong"}
              title={ok ? undefined : t.errorsAt(result.wrong)}
              solution={kasusSolution(p)}
              explanation={<Chain p={p} wrong={result.wrong} />}
            >
              {!ok && <p className="text-sm">{t.comesBack}</p>}
            </Feedback>
          )
        }
      >
        <ExerciseSentence>
          <PhraseSentence
            p={p}
            fill={words.map((w, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: words of one phrase
              <span key={i}>
                {i > 0 && " "}
                <Segments parts={w} />
              </span>
            ))}
          />
        </ExerciseSentence>
        <Hints items={kasusHints(p, settings, false)} />
        <div className="flex flex-col gap-4">
          {p.slots.map((s, i) =>
            s.fixed || !s.role ? null : (
              // biome-ignore lint/suspicious/noArrayIndexKey: slots of one phrase
              <div key={i} className="flex flex-col gap-2">
                <p className="text-ink-2 text-sm" id={`slot-${props.exercise.id}-${i}`}>
                  {s.role} ·{" "}
                  <span className="font-serif text-base text-ink">
                    {i === 0 && p.leading ? cap(s.stem ?? "") : s.stem}…
                  </span>
                </p>
                <ChipGroup
                  selectionMode="single"
                  aria-label={t.tapGroup(s.role)}
                  isDisabled={!!result}
                  selectedKeys={choices[i] ? [choices[i] as string] : []}
                  onSelectionChange={(keys) => {
                    const [k] = keys;
                    setChoices((c) => c.map((x, j) => (j === i ? (k === undefined ? null : String(k)) : x)));
                  }}
                >
                  {(s.opts ?? []).map((o) => (
                    <Chip key={o} id={o} {...(o === "–" ? { "aria-label": t.noEnding } : {})} className="font-serif">
                      {o}
                    </Chip>
                  ))}
                </ChipGroup>
                {result && (
                  <p className="flex items-center gap-1.5 text-sm">
                    {(s.ans ?? []).includes(choices[i] ?? "") ? (
                      <>
                        <Check aria-hidden="true" className="size-4 text-ok" /> richtig
                      </>
                    ) : (
                      <>
                        <X aria-hidden="true" className="size-4 text-bad" /> richtig wäre{" "}
                        <mark className="rounded-xs bg-hl px-0.5 text-hl-ink">{(s.ans ?? []).join(" / ")}</mark>
                      </>
                    )}
                  </p>
                )}
              </div>
            ),
          )}
        </div>
      </ExerciseFrame>
      <SessionFooter>
        {result ? (
          <AutoFocus>
            <Button className="flex-1" size="lg" onPress={next}>
              {t.next}
            </Button>
          </AutoFocus>
        ) : (
          <Button size="lg" isDisabled={answer === null} onPress={() => void check()}>
            {t.check}
          </Button>
        )}
      </SessionFooter>
    </>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Schreiben (type) ----------

export function KasusTypePlayer(props: PlayerProps) {
  const p = phraseOf(props) as KasusPhraseData;
  const { meta, settings, grade, onDone } = props;
  const [value, setValue] = useState("");
  const [result, setResult] = useState<{ r: GradeResult; ok: boolean; wrong: KasusRole[] } | null>(null);
  const startedAt = useRef(Date.now()).current;
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true });
  }, []);

  const check = async () => {
    if (result || !value.trim()) return;
    const task = gradeTaskFor(props.exercise, "type");
    if (!task) return;
    const r = await grade(task, value, { mode: "type", startedAt });
    const ok = kasusTypedOk(p, value);
    setResult({ r, ok, wrong: ok ? [] : kasusTypedWrong(p, value) });
  };
  const next = () => result && onDone(kasusInput(result.ok, result.r.score, result.wrong, startedAt));
  useShortcuts({ onEnter: () => result && next() });

  return (
    <>
      <ExerciseFrame
        meta={meta ?? kasusMeta(p, settings)}
        prompt={t.kmodes.type.d}
        feedback={
          result && (
            <Feedback
              verdict={result.ok ? "correct" : "wrong"}
              {...(result.ok
                ? {}
                : {
                    yourAnswer: (
                      <>
                        {value}
                        {result.wrong.length > 0 && (
                          <span className="no-underline"> · Fehler bei: {result.wrong.join(", ")}</span>
                        )}
                      </>
                    ),
                  })}
              solution={kasusSolution(p)}
              explanation={<Chain p={p} wrong={result.wrong} />}
              errors={result.ok ? [] : result.r.errors}
            />
          )
        }
      >
        <ExerciseSentence>
          <PhraseSentence p={p} />
        </ExerciseSentence>
        <Hints items={kasusHints(p, settings)} />
        <form
          autoComplete="off"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (result) next();
            else void check();
          }}
        >
          <TextField
            aria-label={t.yourAnswer}
            placeholder={t.phrasePlaceholder}
            variant="answer"
            value={value}
            onChange={setValue}
            isReadOnly={!!result}
            inputRef={inputRef}
            autoComplete="off"
            spellCheck="false"
            autoCorrect="off"
            enterKeyHint="go"
          />
          <UmlautBar targetRef={inputRef} isDisabled={!!result} />
        </form>
      </ExerciseFrame>
      <SessionFooter>
        {result ? (
          <AutoFocus>
            <Button className="flex-1" size="lg" onPress={next}>
              {t.next}
            </Button>
          </AutoFocus>
        ) : (
          <Button size="lg" isDisabled={!value.trim()} onPress={() => void check()}>
            {t.check}
          </Button>
        )}
      </SessionFooter>
    </>
  );
}

// ---------- Kasus? (case) ----------

export function KasusCasePlayer(props: PlayerProps) {
  const p = phraseOf(props) as KasusPhraseData;
  const { meta, settings, grade, onDone } = props;
  const [value, setValue] = useState("");
  const [result, setResult] = useState<GradeResult | null>(null);
  const startedAt = useRef(Date.now()).current;

  const check = async () => {
    if (result || !value) return;
    const task = gradeTaskFor(props.exercise, "choose");
    if (!task) return;
    const r = await grade(task, value, { mode: "choose", startedAt });
    setResult(value === p.caseName ? { ...r, verdict: "correct" } : { ...r, verdict: "wrong" });
  };
  const ok = result?.verdict === "correct";
  const next = () => result && onDone(kasusInput(ok, 0, ["Kasus"], startedAt));
  useShortcuts({
    onEnter: () => (result ? next() : void check()),
    onNumber: (i) => {
      const c = KASUS_CASES[i];
      if (!c || result) return;
      setValue(c.name);
      focusOption(c.name);
    },
  });

  return (
    <>
      <ExerciseFrame
        meta={
          meta ?? (
            <>
              <span>{p.contextLabel}</span>
              <span>{t.whichCase}</span>
            </>
          )
        }
        prompt={t.kmodes.case.d}
        feedback={
          result && (
            <Feedback
              verdict={ok ? "correct" : "wrong"}
              title={ok ? t.caseRight(p.caseName) : t.caseWrong(p.caseName)}
              solution={kasusSolution(p)}
              explanation={<Chain p={p} wrong={[]} />}
            >
              <p>
                {t.trigger}: <strong>{p.trigger}</strong>
              </p>
            </Feedback>
          )
        }
      >
        <ExerciseSentence>
          <PhraseSentence p={p} />
        </ExerciseSentence>
        <Hints items={kasusHints(p, settings)} />
        <ChoiceGroup label={t.whichCase} columns={2} value={value} onChange={setValue} isDisabled={!!result}>
          {KASUS_CASES.map((c, i) => (
            <ChoiceOption
              key={c.id}
              value={c.name}
              shortcut={String(i + 1)}
              {...(result
                ? c.name === p.caseName
                  ? { status: "correct" as const }
                  : c.name === value
                    ? { status: "wrong" as const }
                    : {}
                : {})}
            >
              {c.name}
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

// ---------- Fehler finden (spot) ----------

export function KasusSpotPlayer(props: PlayerProps & { spot: { alt: number; word: string | null } }) {
  const p = phraseOf(props) as KasusPhraseData;
  const { meta, settings, grade, onDone, spot } = props;
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<GradeResult | null>(null);
  const startedAt = useRef(Date.now()).current;
  const words = kasusSpotWords(p, spot);

  const check = async (i: number) => {
    if (result) return;
    setPicked(i);
    const r = await grade(
      { type: "exact", exerciseId: props.exercise.id, accepted: [spotAnswer(spot.alt)] },
      spotAnswer(i),
      { mode: "choose", startedAt },
    );
    setResult(i === spot.alt ? { ...r, verdict: "correct" } : { ...r, verdict: "wrong" });
  };
  const ok = result?.verdict === "correct";
  const wrongRole = !ok && spot.alt >= 0 ? (p.tokens[spot.alt]?.role ?? "Nomen") : null;
  const next = () => result && onDone(kasusInput(ok, 0, wrongRole ? [wrongRole] : [], startedAt));
  useShortcuts({ onEnter: () => result && next() });

  const mark = (i: number): "correct" | "wrong" | undefined => {
    if (!result) return undefined;
    if (i === spot.alt) return ok ? "correct" : "wrong";
    if (i === picked) return "wrong";
    return undefined;
  };
  const allMark = !result ? undefined : spot.alt < 0 ? (ok ? "correct" : "wrong") : picked === -1 ? "wrong" : undefined;
  const altToken = spot.alt >= 0 ? p.tokens[spot.alt] : undefined;

  return (
    <>
      <ExerciseFrame
        meta={meta ?? kasusMeta(p, settings)}
        prompt={t.spotPrompt}
        feedback={
          result && (
            <Feedback
              verdict={ok ? "correct" : "wrong"}
              title={ok ? t.spotGood : t.spotBad}
              solution={kasusSolution(p)}
              explanation={<Chain p={p} wrong={wrongRole ? [wrongRole] : []} />}
            >
              <p>
                {altToken && spot.word !== null ? (
                  <>
                    Falsch war <s className="decoration-2 decoration-bad">{spot.word}</s>, richtig ist{" "}
                    <mark className="rounded-xs bg-hl px-0.5 text-hl-ink">{altToken.w}</mark> ({altToken.role}).
                  </>
                ) : (
                  t.spotAllRight
                )}
              </p>
            </Feedback>
          )
        }
      >
        <ExerciseSentence>
          <PhraseSentence
            p={p}
            fill={
              // biome-ignore lint/a11y/useSemanticElements: an inline group inside a sentence; a fieldset would break the line
              <span role="group" aria-label={t.spotWords} className="inline">
                {words.map((w, i) => {
                  const m = mark(i);
                  return (
                    // biome-ignore lint/suspicious/noArrayIndexKey: words of one phrase
                    <span key={i}>
                      {i > 0 && " "}
                      <button
                        type="button"
                        disabled={!!result}
                        onClick={() => void check(i)}
                        className={cx(
                          "inline-flex min-h-touch items-center gap-1 rounded-sm px-1.5 align-baseline transition-colors duration-fast",
                          m === "correct"
                            ? "bg-ok-soft ring-2 ring-ok ring-inset"
                            : m === "wrong"
                              ? "bg-bad-soft ring-2 ring-bad ring-inset"
                              : "bg-hl-soft hover:bg-surface-3",
                        )}
                      >
                        {w}
                        {m && <span className="sr-only">, {m === "correct" ? "richtig" : "falsch"}</span>}
                      </button>
                    </span>
                  );
                })}
              </span>
            }
          />
        </ExerciseSentence>
        <div>
          <Button
            variant="secondary"
            isDisabled={!!result}
            onPress={() => void check(-1)}
            className={cx(
              allMark === "correct" && "bg-ok-soft ring-2 ring-ok ring-inset",
              allMark === "wrong" && "bg-bad-soft ring-2 ring-bad ring-inset",
            )}
          >
            {t.allRight}
            {allMark && <span className="sr-only">, {allMark === "correct" ? "richtig" : "falsch"}</span>}
          </Button>
        </div>
      </ExerciseFrame>
      <SessionFooter>
        {result && (
          <AutoFocus>
            <Button className="flex-1" size="lg" onPress={next}>
              {t.next}
            </Button>
          </AutoFocus>
        )}
      </SessionFooter>
    </>
  );
}

// ---------- Sprechen (speak) ----------

export function KasusSpeakPlayer(props: PlayerProps) {
  const p = phraseOf(props) as KasusPhraseData;
  const { meta, settings, onDone } = props;
  const [shown, setShown] = useState(false);
  const startedAt = useRef(Date.now()).current;
  useShortcuts({ onEnter: () => !shown && setShown(true) });
  const finish = (ok: boolean) =>
    onDone({ verdict: ok ? "correct" : "wrong", score: ok ? 1 : 0, durationMs: Date.now() - startedAt });

  return (
    <>
      <ExerciseFrame
        meta={meta ?? kasusMeta(p, settings)}
        prompt={t.kasusSpeak}
        feedback={
          shown && (
            <NeutralPanel title={t.solutionTitle}>
              <p className="font-serif text-xl leading-snug">
                <Segments parts={kasusSolution(p)} />
              </p>
              <Chain p={p} wrong={[]} />
            </NeutralPanel>
          )
        }
      >
        <ExerciseSentence>
          <PhraseSentence p={p} />
        </ExerciseSentence>
        <Hints items={kasusHints(p, settings)} />
      </ExerciseFrame>
      <SessionFooter>
        {shown ? (
          <>
            <AutoFocus>
              <Button className="flex-1" size="lg" variant="secondary" onPress={() => finish(false)}>
                {t.speakNo}
              </Button>
            </AutoFocus>
            <Button size="lg" onPress={() => finish(true)}>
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
