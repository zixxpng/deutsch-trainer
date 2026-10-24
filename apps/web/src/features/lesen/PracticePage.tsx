// Exercises after reading (WS-05 task 5.8): the article's items, or the Selbsttest built from the learner's
// highlights, one at a time in the SessionLayout, on the Üben players and graded by @dt/grader, each answer stored as
// a `lesen` LearningEvent; then a short summary.

import { type Article, type Exercise, type LearningEvent, createRng, createUuid } from "@dt/core";
import { selfTest, tokenize } from "@dt/daily";
import type { AnswerInput } from "@dt/engine";
import { solutionSegments } from "@dt/engine/light";
import { createGrader } from "@dt/grader";
import { Button, ButtonLink, EmptyState, Link, ProgressRing, SessionLayout, SkeletonText } from "@dt/ui";
import { useParams } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { DEFAULT_SETTINGS } from "../ueben/data/practice.js";
import { ChoicePlayer } from "../ueben/player/ChoicePlayer.js";
import { TilesPlayer } from "../ueben/player/TilesPlayer.js";
import { TypePlayer } from "../ueben/player/TypePlayer.js";
import { AutoFocus, FooterSlotContext, Segments, SessionFooter } from "../ueben/player/common.js";
import type { GradeFn, PlayerProps } from "../ueben/player/types.js";
import { findText, useLibrary } from "./data/library.js";
import { useMarks } from "./data/marks.js";
import { lesenStore } from "./data/store.js";
import { t } from "./strings.js";

type Step = { ok: boolean };

function Player({ exercise, ...props }: Omit<PlayerProps, "exercise" | "settings"> & { exercise: Exercise }) {
  const common = { ...props, exercise, settings: DEFAULT_SETTINGS };
  if (exercise.kind === "tiles") return <TilesPlayer {...common} />;
  if (exercise.kind === "gap" && !exercise.options?.length) return <TypePlayer {...common} />;
  return <ChoicePlayer {...common} />;
}

function eventFor(article: Article, ex: Exercise, input: AnswerInput): LearningEvent {
  const verdict = input.verdict ?? (input.ok === false ? "wrong" : "correct");
  return {
    id: createUuid(),
    ts: Date.now(),
    feature: "lesen",
    skill: ex.skill,
    itemKey: ex.key,
    topicId: ex.topicId,
    level: ex.level,
    mode: ex.kind === "tiles" ? "tiles" : ex.kind === "gap" && !ex.options?.length ? "type" : "choose",
    outcome: {
      verdict,
      score: input.score ?? (verdict === "wrong" ? 0 : 1),
      ...(input.errors ? { errors: input.errors } : {}),
    },
    ...(input.durationMs !== undefined ? { durationMs: input.durationMs } : {}),
    meta: { article: article.id },
  };
}

function Summary({
  article,
  exercises,
  steps,
  onAgain,
}: { article: Article; exercises: readonly Exercise[]; steps: Step[]; onAgain: () => void }) {
  const ok = steps.filter((s) => s.ok).length;
  const missed = exercises.filter((_, i) => steps[i] && !steps[i]?.ok);
  return (
    <>
      <section aria-labelledby="lesen-done" className="flex flex-col overflow-hidden rounded-lg bg-surface shadow-card">
        <div className="flex items-center gap-4 bg-medien-soft p-4 md:gap-6 md:p-6">
          <ProgressRing
            aria-label={t.doneScore(ok, steps.length)}
            value={Math.round((100 * ok) / Math.max(1, steps.length))}
            size="lg"
            className="rounded-full bg-surface"
          >
            <span className="font-bold text-xl tabular-nums">
              {ok}/{steps.length}
            </span>
          </ProgressRing>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="lesen-done" className="type-title">
              {t.doneTitle}
            </h2>
            <p className="text-ink-2">{missed.length === 0 ? t.doneAll : t.doneSome}</p>
          </div>
        </div>
        {missed.length > 0 && (
          <div className="flex flex-col gap-2 p-4 md:p-6">
            <h3 className="type-subheading">{t.missed}</h3>
            <ul className="flex flex-col gap-2">
              {missed.map((ex) => (
                <li key={ex.key} lang="de" className="rounded-md bg-surface-2 px-3 py-2">
                  <Segments parts={solutionSegments(ex)} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <SessionFooter>
        <AutoFocus>
          <ButtonLink href={`/lesen/${article.id}`} variant="secondary">
            {t.backToText}
          </ButtonLink>
        </AutoFocus>
        <Button onPress={onAgain}>
          <RotateCcw aria-hidden="true" />
          {t.again}
        </Button>
      </SessionFooter>
    </>
  );
}

export function PracticePage({ mode = "ueben" }: { mode?: "ueben" | "selbsttest" }) {
  const { articleId = "" } = useParams({ strict: false }) as { articleId?: string };
  const library = useLibrary();
  const grader = useMemo(() => createGrader(), []);
  const [steps, setSteps] = useState<Step[]>([]);
  const [round, setRound] = useState(0);
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  const rng = useMemo(() => createRng(`lesen:${articleId}:${round}`), [articleId, round]);
  const found = findText(library, articleId);
  const article = found?.article;
  const marks = useMarks(articleId, found?.own?.fileMarks);
  const exitHref = `/lesen/${articleId}`;
  const ownEntries = found?.own?.entries;

  // The Selbsttest is fixed for a round: highlights changed meanwhile count from the next round on.
  // biome-ignore lint/correctness/useExhaustiveDependencies: marks are read once per round, when they have loaded
  const exercises = useMemo(() => {
    if (!article) return [];
    if (mode === "ueben") return article.exercises;
    return selfTest({
      articleId: article.id,
      doc: tokenize(article.text ?? ""),
      marks: marks.marks,
      level: article.level,
      entries: ownEntries ?? [],
      source: { kind: "user", license: "user-owned" },
      round,
    });
  }, [article, mode, round, marks.loaded, ownEntries]);

  const title = article
    ? mode === "ueben"
      ? t.practiceTitle(article.title)
      : t.selfTestTitle(article.title)
    : t.title;

  if (library.status === "loading" || (mode === "selbsttest" && !marks.loaded && !!article)) {
    return (
      <SessionLayout title={t.title} exitHref={exitHref} exitLabel={t.exit}>
        <div aria-busy="true" className="rounded-lg bg-surface p-5 shadow-card">
          <SkeletonText lines={4} />
        </div>
      </SessionLayout>
    );
  }
  if (!article || exercises.length === 0) {
    return (
      <SessionLayout title={title} exitHref={article ? exitHref : "/lesen"} exitLabel={article ? t.exit : t.back}>
        <EmptyState
          title={!article ? t.notFound : mode === "ueben" ? t.noPractice : t.noSelfTest}
          action={<Link href={article ? exitHref : "/lesen"}>{article ? t.backToText : t.toList}</Link>}
        />
      </SessionLayout>
    );
  }

  const total = exercises.length;
  const current = exercises[steps.length];
  const grade: GradeFn = (task, answer, { mode: m, startedAt }) =>
    grader.grade(task, answer, { level: article.level, mode: m, durationMs: Date.now() - startedAt });
  const onDone = (ex: Exercise) => (input: AnswerInput) => {
    const ok = input.ok ?? input.verdict !== "wrong";
    setSteps((s) => [...s, { ok }]);
    void lesenStore().then((s) => s.append([eventFor(article, ex, input)]));
    window.scrollTo({ top: 0 });
  };

  return (
    <FooterSlotContext.Provider value={footer}>
      <SessionLayout
        title={title}
        exitHref={exitHref}
        exitLabel={t.exit}
        progress={{
          value: steps.length,
          max: total,
          steps: steps.map((s) => (s.ok ? "ok" : "wrong")),
          srLabel: t.step(Math.min(steps.length + 1, total), total),
        }}
        footer={<div ref={setFooter} className="flex flex-1 gap-2 *:flex-1 empty:hidden" />}
      >
        {current ? (
          <Player
            key={`${round}-${current.key}`}
            exercise={current}
            meta={<span>{t.kind[current.tags?.[0] ?? ""] ?? t.title}</span>}
            rng={rng}
            grade={grade}
            onDone={onDone(current)}
          />
        ) : (
          <Summary
            article={article}
            exercises={exercises}
            steps={steps}
            onAgain={() => {
              setSteps([]);
              setRound((r) => r + 1);
            }}
          />
        )}
      </SessionLayout>
    </FooterSlotContext.Provider>
  );
}

export function SelfTestPage() {
  return <PracticePage mode="selbsttest" />;
}
