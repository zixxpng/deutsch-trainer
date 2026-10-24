// telc Deutsch B2, Leseverstehen Teil 1 with a text that has headings: the sections without their headings, the
// headings shuffled with some from other texts (more headings than sections, as in the exam), one choice per
// section, checked together. Each answer is stored as a `lesen` event.

import { type LearningEvent, createUuid } from "@dt/core";
import { type TelcTask, sectionsOf, telcTeil1 } from "@dt/daily";
import { Button, ButtonLink, Card, EmptyState, Link, SessionLayout, SkeletonText, cx, fieldClass } from "@dt/ui";
import { useParams } from "@tanstack/react-router";
import { Check, RotateCcw, X } from "lucide-react";
import { useMemo, useState } from "react";
import { allArticles, findText, useLibrary } from "./data/library.js";
import { lesenStore } from "./data/store.js";
import { t } from "./strings.js";
import { LesenEmoji } from "./ui/emoji.js";

export function TelcPage() {
  const { articleId = "" } = useParams({ strict: false }) as { articleId?: string };
  const library = useLibrary();
  const [round, setRound] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const found = findText(library, articleId);
  const article = found?.article;
  const exitHref = `/lesen/${articleId}`;

  const task: TelcTask | undefined = useMemo(() => {
    if (!article || library.status !== "ready") return undefined;
    const others = allArticles(library)
      .filter((a) => a.id !== article.id)
      .flatMap((a) => sectionsOf(a.text ?? "").map((s) => s.heading));
    return telcTeil1(article.id, article.text ?? "", others, round);
  }, [article, library, round]);

  if (library.status === "loading") {
    return (
      <SessionLayout title={t.title} exitHref={exitHref} exitLabel={t.exit}>
        <div aria-busy="true" className="rounded-lg bg-surface p-5 shadow-card">
          <SkeletonText lines={6} />
        </div>
      </SessionLayout>
    );
  }
  if (!article || !task) {
    return (
      <SessionLayout title={t.telc} exitHref={article ? exitHref : "/lesen"} exitLabel={article ? t.exit : t.back}>
        <EmptyState
          title={article ? t.telcNone : t.notFound}
          action={<Link href={article ? exitHref : "/lesen"}>{article ? t.backToText : t.toList}</Link>}
        />
      </SessionLayout>
    );
  }

  const byId = new Map(task.headings.map((h) => [h.id, h]));
  const ok = task.sections.filter((s) => answers[s.id] === s.answer).length;
  const complete = task.sections.every((s) => answers[s.id]);

  const check = () => {
    setChecked(true);
    const events: LearningEvent[] = task.sections.map((s) => ({
      id: createUuid(),
      ts: Date.now(),
      feature: "lesen",
      skill: "lesen",
      itemKey: `lesen.${article.id}.telc.${s.id}`,
      topicId: "lesen",
      level: "B2",
      mode: "choose",
      outcome: { verdict: answers[s.id] === s.answer ? "correct" : "wrong", score: answers[s.id] === s.answer ? 1 : 0 },
      meta: { article: article.id, telc: 1 },
    }));
    void lesenStore().then((st) => st.append(events));
    window.scrollTo({ top: 0 });
  };

  return (
    <SessionLayout
      title={t.telcTitle(article.title)}
      exitHref={exitHref}
      exitLabel={t.exit}
      progress={{
        value: checked ? task.sections.length : Object.keys(answers).length,
        max: task.sections.length,
        ...(checked
          ? { steps: task.sections.map((s) => (answers[s.id] === s.answer ? ("ok" as const) : ("wrong" as const))) }
          : {}),
      }}
      footer={
        checked ? (
          <div className="flex flex-1 gap-2 *:flex-1">
            <ButtonLink href={exitHref} variant="secondary" size="lg">
              {t.backToText}
            </ButtonLink>
            <Button
              size="lg"
              onPress={() => {
                setAnswers({});
                setChecked(false);
                setRound((r) => r + 1);
              }}
            >
              <RotateCcw aria-hidden="true" />
              {t.telcAgain}
            </Button>
          </div>
        ) : (
          <Button size="lg" className="flex-1" isDisabled={!complete} onPress={check}>
            {t.telcCheck}
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4">
        {checked ? (
          <Card tone="feature" className="flex-row items-center gap-4">
            <LesenEmoji name={ok === task.sections.length ? "trophy" : "target"} size="lg" surface />
            <div className="flex flex-col gap-1">
              <h2 className="type-title">{t.telcResult(ok, task.sections.length)}</h2>
              <p className="text-ink-2">{t.telcTip}</p>
            </div>
          </Card>
        ) : (
          <Card tone="inset" className="gap-2">
            <p>{t.telcIntro}</p>
            <p className="text-ink-2 text-sm">{t.telcTip}</p>
          </Card>
        )}

        <Card as="section" aria-labelledby="telc-headings" className="gap-2">
          <h2 id="telc-headings" className="type-subheading">
            {t.telcHeadings}
          </h2>
          <ol className="flex flex-col gap-1.5">
            {task.headings.map((h) => (
              <li key={h.id} lang="de" className="flex gap-2">
                <span className="w-5 shrink-0 font-semibold">{h.letter}</span>
                <span>{h.text}</span>
              </li>
            ))}
          </ol>
        </Card>

        {task.sections.map((s, i) => {
          const chosen = answers[s.id];
          const right = chosen === s.answer;
          const id = `telc-${s.id}`;
          return (
            <Card key={s.id} as="section" aria-labelledby={`${id}-h`} className="gap-3">
              <h2 id={`${id}-h`} className="type-subheading">
                {t.telcSection(i + 1)}
              </h2>
              <p lang="de" className="type-reading">
                {s.text}
              </p>
              <label htmlFor={id} className="type-label">
                {t.telcChoose}
              </label>
              <select
                id={id}
                value={chosen ?? ""}
                disabled={checked}
                onChange={(e) => setAnswers((a) => ({ ...a, [s.id]: e.target.value }))}
                className={cx(
                  fieldClass,
                  "min-h-touch w-full truncate rounded-full pr-8 focus:border-focus focus:ring-1 focus:ring-focus",
                )}
              >
                <option value="" disabled>
                  {t.telcChoose}
                </option>
                {task.headings.map((h) => (
                  <option key={h.id} value={h.id}>
                    {`${h.letter}) ${h.text}`}
                  </option>
                ))}
              </select>
              {checked && (
                <p
                  className={cx(
                    "flex items-start gap-2 rounded-md px-3 py-2 font-semibold",
                    right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad",
                  )}
                >
                  {right ? (
                    <Check aria-hidden="true" className="size-5 shrink-0" />
                  ) : (
                    <X aria-hidden="true" className="size-5 shrink-0" />
                  )}
                  <span>{right ? t.telcRight : t.telcWrong(byId.get(s.answer)?.text ?? "")}</span>
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </SessionLayout>
  );
}
