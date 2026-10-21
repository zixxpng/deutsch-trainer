// Basic Heute for Gate 1 (WS-02, interim until WS-10 builds the learner model and the real plan): due reviews,
// "Weiter üben" (last topic), "Kurs fortsetzen" (last chapter) and today's progress. Ported pieces of legacy
// 52-heute-view.js; kept small on purpose.

import type { LevelsChunk } from "@dt/content";
import { chapterRefProgress, clockAt, continueChapter, todayWork } from "@dt/engine/light";
import {
  Button,
  Card,
  DashboardCell,
  DashboardGrid,
  EmptyState,
  Link,
  PageHeader,
  SkeletonText,
  StatTile,
} from "@dt/ui";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import type { Practice } from "../ueben/data/practice.js";
import { useChunk } from "../ueben/data/useChunk.js";
import { usePractice } from "../ueben/data/usePractice.js";
import { t } from "./strings.js";

function greeting(hour: number): string {
  return hour < 11 ? t.morning : hour < 18 ? t.day : t.evening;
}

function Action({ href, children, primary }: { href: string; children: ReactNode; primary?: boolean }) {
  return (
    <Link
      href={href}
      variant="quiet"
      className={`inline-flex min-h-touch items-center gap-2 self-start rounded-md px-4 font-semibold no-underline ${
        primary ? "bg-ink text-on-ink" : "bg-surface-2 text-ink"
      }`}
    >
      {children}
      <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );
}

export function HeutePage() {
  const p = usePractice();
  const levels = useChunk("levels");
  const title = greeting(new Date().getHours());
  if (p.status !== "ready") {
    return (
      <div className="mx-auto flex w-full max-w-wide flex-col gap-6 px-gutter py-6 md:py-10">
        <PageHeader title={t.title} meta={title} lead={t.lead} />
        {p.status === "loading" ? (
          <div aria-busy="true">
            <output className="sr-only">{t.loading}</output>
            <SkeletonText lines={4} />
          </div>
        ) : (
          <EmptyState title={t.loadFailed} action={<Button onPress={p.retry}>{t.retry}</Button>} />
        )}
      </div>
    );
  }
  return <Heute practice={p.practice} title={title} levels={levels.status === "ready" ? levels.data : null} />;
}

function Heute({
  practice,
  title,
  levels,
}: {
  practice: Practice;
  title: string;
  levels: LevelsChunk | null;
}) {
  const clock = clockAt(Date.now());
  const engine = practice.engine();
  const state = practice.state();
  const due = engine.dueCount(state, clock);
  const work = todayWork(practice.events(), clock);
  const last = practice.last();
  const lastTopic = last ? practice.topic(last.topicId) : undefined;
  const course = practice.course();
  const chapters = levels?.levels.find((l) => l.level === course.level)?.chapters ?? [];
  const chapter = continueChapter(chapters, (c) => chapterRefProgress(state, engine.topics, c), course.lastChapter);
  const lastHref = last
    ? `/ueben/${last.topicId}${last.from ? `?von=${encodeURIComponent(last.from)}` : ""}`
    : "/ueben/mix";

  return (
    <div className="mx-auto flex w-full max-w-wide flex-col gap-6 px-gutter py-6 md:py-10">
      <PageHeader title={t.title} meta={title} lead={work.answers ? t.leadBack : t.lead} />
      <DashboardGrid>
        <DashboardCell as="section" aria-labelledby="h-review">
          <Card className="h-full">
            <h2 id="h-review" className="type-subheading">
              {t.review}
            </h2>
            <p className="text-ink-2">{due ? t.reviewDue(due) : t.reviewNone}</p>
            {due > 0 && (
              <Action primary href="/ueben/review">
                {t.reviewStart}
              </Action>
            )}
          </Card>
        </DashboardCell>
        <DashboardCell as="section" aria-labelledby="h-continue">
          <Card className="h-full">
            <h2 id="h-continue" className="type-subheading">
              {t.continuePractice}
            </h2>
            <p className="text-ink-2">{last?.topicId === "mix" ? t.mix : lastTopic ? lastTopic.title : t.noLast}</p>
            <Action primary={!due} href={lastHref}>
              {lastTopic || last?.topicId === "mix" ? t.continueGo : t.mix}
            </Action>
          </Card>
        </DashboardCell>
        <DashboardCell as="section" aria-labelledby="h-course">
          <Card className="h-full">
            <h2 id="h-course" className="type-subheading">
              {t.course}
            </h2>
            <p className="text-ink-2">
              {chapter ? t.chapter(course.level, chapter.number, chapter.title) : t.courseEmpty(course.level)}
            </p>
            <Action href={chapter ? `/kurs/${chapter.id}` : "/kurs"}>{chapter ? t.courseGo : t.courseOpen}</Action>
          </Card>
        </DashboardCell>
        <DashboardCell span="full" as="section" aria-labelledby="h-today">
          <h2 id="h-today" className="type-heading mb-3">
            {t.today}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatTile label={t.answersToday} value={String(work.answers)} />
            <StatTile
              label={t.correctToday}
              value={work.answers ? `${Math.round((100 * work.correct) / work.answers)} %` : "–"}
            />
            <StatTile label={t.readingsToday} value={String(work.readings)} />
          </div>
          {!practice.storage.persistent && <p className="mt-3 text-sm">{t.notKept}</p>}
        </DashboardCell>
      </DashboardGrid>
    </div>
  );
}
