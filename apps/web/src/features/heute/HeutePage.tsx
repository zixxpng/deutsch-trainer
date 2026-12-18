import type { LevelsChunk } from "@dt/content";
import type { Clock } from "@dt/engine/light";
import { ROUND_SIZE, chapterRefProgress, continueChapter, masteryLabel, todayWork } from "@dt/engine/light";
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
  sectionScope,
} from "@dt/ui";
import { ChevronRight, Play } from "lucide-react";
import type { ReactNode } from "react";
import { SectionIcon } from "../../app/SectionIcon.js";
import { useToday } from "../../app/useToday.js";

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
    <section aria-labelledby={id} {...sectionScope(tone)} className="flex min-w-0 flex-col justify-center gap-5">
      <div className="flex justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-3 [overflow-wrap:anywhere]">
          <h2 id={id} className="flex items-center gap-2 font-semibold text-sm">
            {title}
          </h2>
          {children}
        </div>
      </div>
      <div className="flex [&_a]:w-full sm:[&_a]:w-auto">{action}</div>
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
}: {
  id: string;
  title: string;
  detail: string;
  /** Without a target the row only reports (nothing due). */
  href?: string;
  action?: string;
  /** The section the row leads into. */
  tone: SectionTone;
}) {
  return (
    <section
      aria-labelledby={id}
      className="relative flex min-h-20 items-center gap-4 px-4 py-3 sm:px-5 transition-colors duration-fast has-[a[data-hovered]]:bg-surface-2"
    >
      <SectionIcon section={tone} well="soft" />
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 id={id} className="type-label">
          {title}
        </h2>
        <p className="text-ink-2 text-sm [overflow-wrap:anywhere]">{detail}</p>
      </div>
      {href && (
        <Link
          href={href}
          variant="quiet"
          className="flex min-h-touch shrink-0 items-center gap-2 font-semibold text-sm after:absolute after:inset-0 after:rounded-lg"
        >
          <span className="sr-only">{action}</span>
          <span aria-hidden="true" className="grid size-11 place-items-center text-ink-3">
            <ChevronRight className="size-5" />
          </span>
        </Link>
      )}
    </section>
  );
}

function Day({ practice, clock }: { practice: Practice; clock: Clock }) {
  const events = practice.events();
  const work = todayWork(events, clock);
  const days = recentDays(events, clock);
  const activeDays = days.filter((d) => d.count > 0).length;
  const pct = work.answers ? Math.round((100 * work.correct) / work.answers) : null;

  const rings = [
    {
      label: t.tasks,
      value: `${work.answers}/${ROUND_SIZE}`,
      ratio: work.answers / ROUND_SIZE,
      color: "var(--activity-move)",
    },
    {
      label: t.correct,
      value: pct === null ? "–" : `${pct} %`,
      ratio: work.answers ? work.correct / work.answers : 0,
      color: "var(--activity-accuracy)",
    },
    { label: t.active, value: `${activeDays}/7`, ratio: activeDays / 7, color: "var(--activity-days)" },
  ];
  return (
    <section aria-label={t.today} className="flex min-w-0 items-center justify-center gap-5 md:gap-6">
      <svg
        viewBox="0 0 160 160"
        aria-hidden="true"
        className="w-[48%] max-w-52 shrink-0 -rotate-90"
        fill="none"
        strokeWidth="15"
      >
        {rings.map(({ label, color, ratio }, i) => {
          const r = 71 - i * 18;
          return (
            <g key={label} stroke={color}>
              <circle cx="80" cy="80" r={r} opacity="0.22" />
              {ratio > 0 && (
                <circle
                  cx="80"
                  cy="80"
                  r={r}
                  pathLength="100"
                  strokeDasharray={`${Math.min(1, ratio) * 100} 100`}
                  strokeLinecap="round"
                />
              )}
              <circle cx={80 + r} cy="80" r="7.5" stroke="none" fill={color} />
            </g>
          );
        })}
      </svg>
      <dl className="flex min-w-0 flex-col gap-3">
        {rings.map(({ label, value, color }) => (
          <div key={label}>
            <dt className="font-medium text-sm leading-tight">{label}</dt>
            <dd style={{ color }} className="font-bold text-2xl tabular-nums leading-tight [overflow-wrap:anywhere]">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Week({ practice, clock }: { practice: Practice; clock: Clock }) {
  const events = practice.events();
  const days = recentDays(events, clock);
  const streak = streakDays(events, clock);
  const work = todayWork(events, clock);
  return (
    <section aria-labelledby="h-week" className="flex flex-col gap-4 rounded-lg bg-surface p-5">
      <h2 id="h-week" className="type-heading">
        {t.weekEmpty}
      </h2>
      {!days.some((day) => day.count) && <p className="text-sm text-ink-2">{t.weekHint}</p>}
      <WeekStrip
        height={days.some((day) => day.count) ? 56 : 4}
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
      <p className="border-line border-t pt-3 font-medium text-ink-2 text-sm">
        {streak} {t.streak(streak)}
        {work.readings > 0 && ` · ${t.readings(work.readings)}`}
      </p>
    </section>
  );
}

function Heute({ practice, levels }: { practice: Practice; levels: LevelsChunk | null }) {
  const clock = useToday();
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

  const play = <Play aria-hidden="true" className="fill-current" />;
  const reviewLead = (
    <Lead
      id="h-review"
      title={t.review}
      tone="ueben"
      action={
        <ButtonLink size="lg" href="/ueben/review">
          {play}
          {t.reviewStart}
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
      title={last ? t.continuePractice : t.firstRound}
      tone="ueben"
      action={
        <ButtonLink size="lg" href={lastHref}>
          {play}
          {isMix ? t.mix : t.continueGo}
        </ButtonLink>
      }
    >
      <p className="font-bold text-3xl tracking-tight">
        {isMix ? (last ? t.mix : t.firstTasks(ROUND_SIZE)) : lastTopic?.title}
      </p>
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
    />
  );

  return (
    <Frame>
      <PageHeader title={t.title} lead={dateLine(clock.now)} />
      <div className="activity-session grid items-center gap-6 rounded-xl p-5 sm:grid-cols-2 sm:p-8 lg:p-9">
        <Day practice={practice} clock={clock} />
        {due > 0 ? reviewLead : continueLead}
      </div>
      <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
        <div className="divide-y divide-line rounded-lg bg-surface">
          {courseRow}
          {due > 0 ? (
            <Row
              id="h-continue"
              title={last ? t.continuePractice : t.firstRound}
              detail={isMix ? (last ? t.mix : t.firstTasks(ROUND_SIZE)) : (lastTopic?.title ?? "")}
              href={lastHref}
              action={isMix ? t.mix : t.continueGo}
              tone="ueben"
            />
          ) : (
            <Row id="h-review" title={t.review} detail={t.reviewNone} tone="ueben" />
          )}
          <Row id="h-read" title={t.read} detail={t.readDetail} href="/lesen" action={t.readGo} tone="medien" />
          <Row
            id="h-speak"
            title={t.speak}
            detail={t.speakDetail}
            href="/sprechen"
            action={t.speakGo}
            tone="sprechen"
          />
        </div>
        <Week practice={practice} clock={clock} />
      </div>
      {!practice.storage.persistent && <p className="text-sm">{t.notKept}</p>}
    </Frame>
  );
}
