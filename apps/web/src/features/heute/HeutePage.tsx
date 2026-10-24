// Basic Heute for Gate 1 (WS-02, interim until WS-10 builds the learner model and the real plan): due reviews,
// "Weiter üben" (last topic), "Kurs fortsetzen" (last chapter) and today's progress. Ported pieces of legacy
// 52-heute-view.js; kept small on purpose.
//
// Design v2 (WS-01). The screen answers "What should I do now, and how is today going?":
// - one lead block, the next step: due reviews when there are any, else the last topic (or a mixed round), with
//   its figure and one primary action;
// - "Dein Tag" beside it: today's tasks, accuracy and streak as figures, the last seven days as columns
//   (the signature element: the streak is the unbroken run of columns, today under the highlighter);
// - the other entry points as compact rows below, on the same column lines (7 + 5 of a 12-column grid).

import type { LevelsChunk } from "@dt/content";
import type { Clock } from "@dt/engine/light";
import { chapterRefProgress, clockAt, continueChapter, masteryLabel, todayWork } from "@dt/engine/light";
import {
  Button,
  ButtonLink,
  EmptyState,
  Figure,
  Link,
  Meter,
  PageHeader,
  type SectionTone,
  SkeletonText,
  WeekStrip,
  cx,
  sectionScope,
} from "@dt/ui";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { SectionIcon } from "../../app/SectionIcon.js";
import { reportStreak } from "../../app/status.js";
import type { Practice } from "../ueben/data/practice.js";
import { useChunk } from "../ueben/data/useChunk.js";
import { usePractice } from "../ueben/data/usePractice.js";
import { recentDays, streakDays } from "./activity.js";
import { t } from "./strings.js";

const dateLine = (now: number) =>
  new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long" }).format(new Date(now));

/** A local day number as a UTC date, so formatting in UTC gives the learner's calendar day. */
const dayDate = (day: number) => new Date(day * 864e5);
const shortDay = (day: number) =>
  new Intl.DateTimeFormat("de-DE", { weekday: "short", timeZone: "UTC" }).format(dayDate(day)).replace(".", "");
const longDay = (day: number) =>
  new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    dayDate(day),
  );

export function HeutePage() {
  const p = usePractice();
  const levels = useChunk("levels");
  if (p.status !== "ready") {
    return (
      <Frame>
        <PageHeader title={t.title} lead={dateLine(Date.now())} />
        {p.status === "loading" ? (
          <div aria-busy="true">
            <output className="sr-only">{t.loading}</output>
            <SkeletonText lines={4} />
          </div>
        ) : (
          <EmptyState title={t.loadFailed} action={<Button onPress={p.retry}>{t.retry}</Button>} />
        )}
      </Frame>
    );
  }
  return <Heute practice={p.practice} levels={levels.status === "ready" ? levels.data : null} />;
}

function Frame({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-wide flex-col gap-6 px-gutter py-6 md:py-10">{children}</div>;
}

/** The lead block: the one next step, its figure and its action. */
function Lead({
  id,
  title,
  tone,
  children,
  action,
}: {
  id: string;
  title: string;
  /** The section the step leads into: its icon and hue mark the block, and its meter takes the hue. */
  tone: SectionTone;
  children: ReactNode;
  action: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      {...sectionScope(tone)}
      className="flex flex-col justify-between gap-6 rounded-xl bg-feature p-6 md:col-span-7 md:p-7"
    >
      <div className="flex flex-col gap-4">
        <h2 id={id} className="type-subheading flex items-center gap-3">
          <SectionIcon section={tone} well="surface" />
          {title}
        </h2>
        {children}
      </div>
      <div className="flex">{action}</div>
    </section>
  );
}

/** A compact entry point: what it is, where it leads, one link over the whole row. */
function Row({
  id,
  title,
  detail,
  href,
  action,
  tone,
  className,
}: {
  id: string;
  title: string;
  detail: string;
  /** Without a target the row only reports (nothing due). */
  href?: string;
  action?: string;
  /** The section the row leads into. */
  tone: SectionTone;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cx(
        "relative flex min-h-20 items-center gap-4 rounded-lg bg-surface px-4 py-3 shadow-card transition-colors duration-fast has-[a[data-hovered]]:bg-surface-2",
        className,
      )}
    >
      <SectionIcon section={tone} well="soft" />
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 id={id} className="type-label">
          {title}
        </h2>
        <p className="truncate text-ink-2 text-sm">{detail}</p>
      </div>
      {href && (
        <Link
          href={href}
          variant="quiet"
          className="flex min-h-touch shrink-0 items-center gap-2 font-semibold text-sm after:absolute after:inset-0 after:rounded-lg"
        >
          <span className="sr-only sm:not-sr-only">{action}</span>
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-surface-2 text-ink">
            <ArrowUpRight className="size-5" />
          </span>
        </Link>
      )}
    </section>
  );
}

function Day({ practice, clock }: { practice: Practice; clock: Clock }) {
  const events = practice.events();
  const work = todayWork(events, clock);
  const streak = streakDays(events, clock);
  const days = recentDays(events, clock);
  const pct = work.answers ? Math.round((100 * work.correct) / work.answers) : null;
  useEffect(() => reportStreak(streak), [streak]);
  return (
    <section
      aria-labelledby="h-today"
      className="flex flex-col gap-5 rounded-xl bg-surface p-6 shadow-card md:col-span-5 md:p-7"
    >
      <h2 id="h-today" className="type-subheading flex items-center gap-3">
        <SectionIcon section="heute" well="soft" />
        {t.today}
      </h2>
      <div className="grid grid-cols-3 gap-4">
        <Figure value={work.answers} label={t.tasks} muted={work.answers === 0} />
        <Figure
          value={pct === null ? "–" : `${pct} %`}
          label={pct === null ? t.correct : t.correctOf(work.correct, work.answers)}
          missing={pct === null}
        />
        <Figure value={streak} label={t.streak(streak)} muted={streak === 0} />
      </div>
      <WeekStrip
        title={t.week}
        todayLabel={t.weekToday}
        formatValue={t.tasksN}
        days={days.map((d, i) => ({
          short: shortDay(d.day),
          name: i === days.length - 1 ? `${t.weekToday}, ${longDay(d.day)}` : longDay(d.day),
          value: d.count,
          isToday: i === days.length - 1,
        }))}
      />
      {work.readings > 0 && <p className="type-meta -mt-2 text-ink-2">{t.readings(work.readings)}</p>}
    </section>
  );
}

function Heute({ practice, levels }: { practice: Practice; levels: LevelsChunk | null }) {
  const clock = clockAt(Date.now());
  const engine = practice.engine();
  const state = practice.state();
  const due = engine.dueCount(state, clock);
  const last = practice.last();
  const lastTopic = last ? practice.topic(last.topicId) : undefined;
  const isMix = last?.topicId === "mix" || !lastTopic;
  const course = practice.course();
  const chapters = levels?.levels.find((l) => l.level === course.level)?.chapters ?? [];
  const chapter = continueChapter(chapters, (c) => chapterRefProgress(state, engine.topics, c), course.lastChapter);
  const lastHref = last
    ? `/ueben/${last.topicId}${last.from ? `?von=${encodeURIComponent(last.from)}` : ""}`
    : "/ueben/mix";
  const mastery = lastTopic ? masteryLabel(state, engine.topics, lastTopic.id) : null;

  const arrow = <ArrowRight aria-hidden="true" />;
  const reviewLead = (
    <Lead
      id="h-review"
      title={t.review}
      tone="ueben"
      action={
        <ButtonLink size="lg" href="/ueben/review">
          {t.reviewStart}
          {arrow}
        </ButtonLink>
      }
    >
      <Figure size="lead" value={due} unit={t.reviewUnit(due)} />
      <p className="max-w-sm text-ink-2">{t.reviewWhy}</p>
    </Lead>
  );
  const continueLead = (
    <Lead
      id="h-continue"
      title={t.continuePractice}
      tone="ueben"
      action={
        <ButtonLink size="lg" href={lastHref}>
          {isMix ? t.mix : t.continueGo}
          {arrow}
        </ButtonLink>
      }
    >
      <p className="type-heading">{isMix ? (last ? t.mix : t.noLast) : lastTopic?.title}</p>
      {mastery && !isMix ? (
        <div className="flex max-w-sm flex-col gap-2">
          <Meter value={mastery.isNew ? null : mastery.percent} weight="regular" />
          <span className="text-ink-2 text-sm">{mastery.isNew ? t.masteryNew : t.mastery(mastery.percent)}</span>
        </div>
      ) : (
        <p className="max-w-sm text-ink-2">{t.mixWhy}</p>
      )}
    </Lead>
  );
  const courseRow = (
    <Row
      id="h-course"
      title={t.course}
      detail={chapter ? t.chapter(course.level, chapter.number, chapter.title) : t.courseEmpty(course.level)}
      href={chapter ? `/kurs/${chapter.id}` : "/kurs"}
      action={chapter ? t.courseGo : t.courseOpen}
      tone="kurs"
      className="md:col-span-5"
    />
  );

  return (
    <Frame>
      <PageHeader title={t.title} lead={dateLine(clock.now)} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {due > 0 ? reviewLead : continueLead}
        <Day practice={practice} clock={clock} />
        {due > 0 ? (
          <Row
            id="h-continue"
            title={t.continuePractice}
            detail={isMix ? (last ? t.mix : t.noLast) : (lastTopic?.title ?? "")}
            href={lastHref}
            action={isMix ? t.mix : t.continueGo}
            tone="ueben"
            className="md:col-span-7"
          />
        ) : (
          <Row id="h-review" title={t.review} detail={t.reviewNone} tone="ueben" className="md:col-span-7" />
        )}
        {courseRow}
      </div>
      {!practice.storage.persistent && <p className="text-sm">{t.notKept}</p>}
    </Frame>
  );
}
