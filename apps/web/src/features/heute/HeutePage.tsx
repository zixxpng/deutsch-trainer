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
  Avatar,
  Button,
  ButtonLink,
  Emoji,
  type EmojiName,
  EmojiWell,
  EmptyState,
  Figure,
  Link,
  Meter,
  PageHeader,
  type SectionTone,
  SkeletonText,
  cx,
  sectionScope,
} from "@dt/ui";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { PAGE_EMOJI, SectionIcon } from "../../app/SectionIcon.js";
import { useAvatar } from "../../app/avatar.js";
import { reportStreak, useDailyStatus } from "../../app/status.js";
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
  emoji,
  children,
  action,
}: {
  id: string;
  title: string;
  /** The big 3D emoji floating at the top right of the panel. */
  emoji: EmojiName;
  /** The section the step leads into: its icon and hue mark the block, and its meter takes the hue. */
  tone: SectionTone;
  children: ReactNode;
  action: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      {...sectionScope(tone)}
      className="lift relative flex flex-col justify-between gap-6 overflow-hidden rounded-xl bg-surface p-6 shadow-card md:col-span-7 md:p-7"
    >
      <Emoji
        name={emoji}
        size="hero"
        className="pointer-events-none absolute -top-2 -right-3 rotate-12 opacity-95 motion-safe:animate-pop max-sm:size-20"
      />
      <div className="flex flex-col gap-4 pr-20 sm:pr-28">
        <h2 id={id} className="type-subheading flex items-center gap-3">
          <SectionIcon section={tone} well="soft" />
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
        "lift relative flex min-h-20 items-center gap-4 rounded-lg bg-surface px-4 py-3 shadow-card",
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

/** The dark hero: avatar, greeting, date and streak, the day's question and the last seven days as chips. */
function Hero({ practice, clock, goal }: { practice: Practice; clock: Clock; goal: number }) {
  const avatar = useAvatar();
  const events = practice.events();
  const work = todayWork(events, clock);
  const streak = streakDays(events, clock);
  const days = recentDays(events, clock);
  const due = practice.engine().dueCount(practice.state(), clock);
  const pct = work.answers ? Math.round((100 * work.correct) / work.answers) : null;
  useEffect(() => reportStreak(streak), [streak]);
  const line = due > 0 ? t.heroDue(due) : work.answers > 0 ? t.heroDone(work.answers, pct) : t.heroStart;
  return (
    <section
      aria-labelledby="h-title"
      className="bg-hero relative flex flex-col gap-6 overflow-hidden rounded-xl p-6 shadow-card md:gap-8 md:p-10"
    >
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="flex flex-wrap items-center gap-3 motion-safe:animate-rise-in">
          <span className="grid size-16 place-items-center rounded-lg bg-on-hero/10">
            <Avatar name={avatar} size="lg" className="ring-0" />
          </span>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-on-hero/10 px-4 py-2 text-on-hero text-sm">
            <span className="flex items-center gap-1.5">
              <Emoji name="wave" size="xs" className="origin-[70%_80%] motion-safe:animate-wave" />
              {greetingFor(clock.now)}
            </span>
            <span>{dateLine(clock.now)}</span>
            <span className="flex items-center gap-1">
              <Emoji name="fire" size="xs" className={cx(streak === 0 && "opacity-50 grayscale")} />
              {t.streakChip(streak)}
            </span>
          </p>
        </div>
        <ol
          aria-label={t.weekShort}
          className="grid w-full grid-cols-7 gap-1.5 rounded-lg bg-on-hero/8 p-2 sm:w-auto sm:gap-2"
        >
          {days.map((d, i) => {
            const today = i === days.length - 1;
            return (
              <li
                key={d.day}
                style={{ animationDelay: `${i * 40}ms` }}
                className={cx(
                  "flex min-w-11 flex-col items-center gap-1.5 rounded-md px-1 py-2.5 motion-safe:animate-rise-in sm:min-w-13",
                  today ? "bg-surface text-ink" : "bg-on-hero/8 text-on-hero",
                )}
              >
                <span className="text-xs">{today ? t.weekToday : shortDay(d.day)}</span>
                <span
                  aria-hidden="true"
                  className={cx(
                    "grid size-6 place-items-center rounded-full text-xs tabular-nums",
                    d.count > 0
                      ? today
                        ? "bg-brand font-semibold text-on-brand"
                        : "bg-ok text-on-ok"
                      : today
                        ? "border-2 border-line-strong"
                        : "border border-on-hero/30",
                  )}
                >
                  {d.count > 0 ? today ? d.count : <Check className="size-3.5" /> : null}
                </span>
                <span className="sr-only">
                  {longDay(d.day)}: {d.count > 0 ? t.tasksN(d.count) : t.dayOpen}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="flex flex-col gap-4 motion-safe:animate-rise-in">
        <h1
          id="h-title"
          tabIndex={-1}
          className="max-w-[24ch] text-balance font-serif text-4xl leading-tight md:text-[3.25rem]"
        >
          <span className="sr-only">{t.title}: </span>
          {t.heroAsk(goal)}
        </h1>
        <p className="max-w-[60ch] text-lg text-on-hero-2">{line}</p>
      </div>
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
      emoji="hourglass"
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
      emoji={isMix ? "die" : "target"}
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
      <Hero practice={practice} clock={clock} goal={useDailyStatus().goal.target} />
      <h2 className="type-heading -mb-2 flex items-center gap-2">
        <Emoji name="sparkles" size="sm" />
        {t.plan}
      </h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {due > 0 ? reviewLead : continueLead}
        <TodayCard practice={practice} clock={clock} />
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
      <Explore />
      {!practice.storage.persistent && <p className="text-sm">{t.notKept}</p>}
    </Frame>
  );
}

/** Today in figures beside the next step: tasks, accuracy and readings. */
function TodayCard({ practice, clock }: { practice: Practice; clock: Clock }) {
  const work = todayWork(practice.events(), clock);
  const pct = work.answers ? Math.round((100 * work.correct) / work.answers) : null;
  return (
    <section
      aria-labelledby="h-today"
      className="flex flex-col gap-5 rounded-xl bg-surface p-6 shadow-card md:col-span-5 md:p-7"
    >
      <h2 id="h-today" className="type-subheading flex items-center gap-3">
        <SectionIcon section="heute" well="soft" />
        {t.today}
      </h2>
      <div className="grid grid-cols-2 gap-4">
        <Figure value={work.answers} label={t.tasks} muted={work.answers === 0} />
        <Figure
          value={pct === null ? "–" : `${pct} %`}
          label={pct === null ? t.correct : t.correctOf(work.correct, work.answers)}
          missing={pct === null}
        />
      </div>
      <p className="text-ink-2 text-sm">{work.readings > 0 ? t.readings(work.readings) : t.mixWhy}</p>
    </section>
  );
}

function greetingFor(now: number): string {
  const hour = new Date(now).getHours();
  if (hour < 11) return t.morning;
  if (hour < 18) return t.day;
  return t.evening;
}

const EXPLORE = [
  { id: "lesen", href: "/lesen", tone: "medien" },
  { id: "hoeren", href: "/hoeren", tone: "medien" },
  { id: "grammatik", href: "/grammatik", tone: "ueben" },
  { id: "sprechen", href: "/sprechen", tone: "sprechen" },
] as const;

/** Four tiles into the other parts of the app, each with its 3D emoji and a round arrow (as in a launcher). */
function Explore() {
  return (
    <section aria-labelledby="h-explore" className="flex flex-col gap-3">
      <h2 id="h-explore" className="type-heading flex items-center gap-2">
        <Emoji name="compass" size="sm" />
        {t.explore}
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {EXPLORE.map((e) => (
          <li key={e.id}>
            <Link
              href={e.href}
              variant="quiet"
              className="lift group flex h-full min-h-44 flex-col justify-between gap-6 rounded-lg bg-surface p-5 no-underline shadow-card"
            >
              <span className="flex items-start justify-between">
                <EmojiWell
                  name={PAGE_EMOJI[e.id]}
                  tone={e.tone}
                  size="lg"
                  className="transition-transform duration-base group-hover:scale-110 group-hover:-rotate-6"
                />
                <span
                  aria-hidden="true"
                  className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink transition-colors duration-fast group-hover:bg-ink group-hover:text-on-ink"
                >
                  <ArrowUpRight className="size-4" />
                </span>
              </span>
              <span className="flex flex-col">
                <span className="font-semibold text-ink">{t.exploreItems[e.id].title}</span>
                <span className="text-ink-2 text-sm">{t.exploreItems[e.id].sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
