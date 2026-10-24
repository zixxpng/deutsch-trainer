// Kurs (WS-02 task 2.6, legacy 55-kurs-view.js): level switcher, chapter list with progress and "Weiter mit",
// and the chapter page (Auftakt, modules with reading quiz, vocabulary and tasks, grammar points with practice,
// vocabulary, portrait and film, Redemittel, exam and strategy). Design v5: the course is a grid of chapter cards
// with a cover each; a chapter has its own wide page with a strip of the other chapters on top and tabs for
// reading, words, grammar and the rest. The chapter is in the URL (/kurs/<chapter id>).

import type { CompiledChapterChunk, LevelsChunk } from "@dt/content";
import { type Level, createRng } from "@dt/core";
import { chapterRefProgress, continueChapter, masteryLabel, readingKey, readingResults } from "@dt/engine/light";
import {
  ArticleTag,
  Button,
  ButtonLink,
  Card,
  Emoji,
  EmojiWell,
  EmptyState,
  LevelBadge,
  Link,
  Meter,
  PageHeader,
  Section,
  SegmentedControl,
  SkeletonText,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  cx,
} from "@dt/ui";
import { useParams } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { Link as AriaLink } from "react-aria-components";
import { GrammarHtml } from "../grammatik/GrammarHtml.js";
import type { CourseSettings, Practice } from "../ueben/data/practice.js";
import { useChunk } from "../ueben/data/useChunk.js";
import { usePractice } from "../ueben/data/usePractice.js";
import { ReadingQuiz } from "./ReadingQuiz.js";
import { ChapterCover } from "./covers.js";
import { t } from "./strings.js";

type CourseLevel = CourseSettings["level"];
type LevelEntry = LevelsChunk["levels"][number];
type Summary = LevelEntry["chapters"][number];
type VocabEntry = CompiledChapterChunk["vocabulary"][number];

const LEVELS: readonly { id: CourseLevel; label: string }[] = (["A1", "A2", "B1", "B2", "C1"] as const).map((id) => ({
  id,
  label: id,
}));

const levelOfChapter = (id: string): CourseLevel | null => {
  const lv = /^(A1|A2|B1|B2|C1)-/.exec(id)?.[1];
  return (lv as CourseLevel | undefined) ?? null;
};

function Busy({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <output className="sr-only">{label}</output>
      <SkeletonText lines={5} />
    </div>
  );
}

export function KursPage() {
  const { chapterId } = useParams({ strict: false }) as { chapterId?: string };
  const levels = useChunk("levels");
  const p = usePractice();
  const practice = p.status === "ready" ? p.practice : null;
  const course = practice?.course();
  const fromUrl = chapterId ? levelOfChapter(chapterId) : null;
  const level: CourseLevel = fromUrl ?? course?.level ?? "B2";

  useEffect(() => {
    if (!practice || !chapterId || !fromUrl) return;
    const c = practice.course();
    if (c.lastChapter !== chapterId || c.level !== fromUrl)
      void practice.setCourse({ level: fromUrl, lastChapter: chapterId });
  }, [practice, chapterId, fromUrl]);

  const entry = levels.status === "ready" ? levels.data.levels.find((l) => l.level === level) : undefined;
  if (chapterId) {
    return (
      <Frame>
        <ChapterView key={chapterId} chapterId={chapterId} entry={entry} practice={practice} />
      </Frame>
    );
  }
  return (
    <Frame>
      <ChapterList
        level={level}
        entry={entry}
        loading={levels.status === "loading"}
        practice={practice}
        onLevel={(lv) => void practice?.setCourse({ level: lv })}
      />
    </Frame>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-gutter py-6 md:py-10">{children}</div>;
}

function progressOf(practice: Practice | null, c: Summary): number {
  if (!practice) return 0;
  return chapterRefProgress(practice.state(), practice.engine().topics, c);
}

function ChapterList({
  level,
  entry,
  loading,
  practice,
  onLevel,
}: {
  level: CourseLevel;
  entry: LevelEntry | undefined;
  loading: boolean;
  practice: Practice | null;
  onLevel: (lv: CourseLevel) => void;
}) {
  const last = practice?.course().lastChapter ?? null;
  const chapters = entry?.chapters ?? [];
  const next = practice ? continueChapter(chapters, (c) => progressOf(practice, c), last) : chapters[0];
  return (
    <>
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <PageHeader title={t.title} lead={t.lead} emoji={<EmojiWell name="books" tone="kurs" size="lg" />} />
        <SegmentedControl
          aria-label={t.level}
          options={LEVELS}
          value={level}
          onChange={(lv) => onLevel(lv)}
          className="shrink-0"
        />
      </div>
      {loading && <Busy label={t.loading} />}
      {!loading && !entry && (
        <EmptyState
          emoji="construction"
          title={t.emptyLevel(level)}
          description={t.emptyLevelText}
          action={<Link href="/ueben">{t.toBasis}</Link>}
        />
      )}
      {entry && next && <ContinueCard chapter={next} practice={practice} isLast={next.id === last} />}
      {entry && (
        <ul aria-label={t.chapters} className="stagger grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {chapters.map((c) => (
            <ChapterCard
              key={c.id}
              chapter={c}
              percent={Math.round(100 * progressOf(practice, c))}
              current={c.id === last}
            />
          ))}
        </ul>
      )}
    </>
  );
}

/** The one feature of the course page: the chapter to continue, large, with its cover. */
function ContinueCard({ chapter, practice, isLast }: { chapter: Summary; practice: Practice | null; isLast: boolean }) {
  const pc = Math.round(100 * progressOf(practice, chapter));
  return (
    <section
      aria-labelledby="kurs-next"
      className="group lift relative grid overflow-hidden rounded-xl bg-surface shadow-card md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      <div className="h-48 md:h-full md:min-h-64">
        <ChapterCover id={chapter.id} number={chapter.number} size="banner" />
      </div>
      <div className="flex flex-col gap-4 p-6 md:p-8">
        <span className="flex items-center gap-2 text-ink-2 text-sm">
          <Emoji name="bookmark" size="xs" />
          {isLast ? t.heroContinue : t.heroStart} · {t.chapterN(chapter.number)}
        </span>
        <h2 id="kurs-next" className="type-title">
          {chapter.title}
        </h2>
        <p className="text-ink-2">{chapter.themes}</p>
        <span className="flex items-center gap-3 text-ink-2 text-sm">
          <Meter value={pc} weight="regular" className="w-32" />
          {t.practised(pc)}
        </span>
        <ButtonLink
          href={`/kurs/${chapter.id}`}
          size="lg"
          className="self-start after:absolute after:inset-0 after:rounded-xl"
        >
          {t.open}
          <ArrowRight aria-hidden="true" />
        </ButtonLink>
      </div>
    </section>
  );
}

/** A chapter as a card: cover with its number and progress, title, themes and a thin progress bar. */
function ChapterCard({ chapter: c, percent, current }: { chapter: Summary; percent: number; current: boolean }) {
  return (
    <li className="flex">
      <AriaLink
        href={`/kurs/${c.id}`}
        className={cx(
          "group lift flex w-full flex-col overflow-hidden rounded-lg bg-surface shadow-card outline-none",
          "data-focus-visible:focus-ring",
          current && "ring-2 ring-brand",
        )}
      >
        <span className="relative block h-40">
          <ChapterCover id={c.id} number={c.number} />
          <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-3 py-1 font-semibold text-ink text-sm shadow-xs">
            {t.chapterN(c.number)}
            {current && <span className="font-normal text-ink-2"> · {t.current}</span>}
          </span>
          {percent > 0 && (
            <span className="absolute right-3 bottom-3 rounded-full bg-ink px-2.5 py-1 font-semibold text-on-ink text-xs tabular-nums">
              {percent} %
            </span>
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1.5 p-5">
          <span className="type-subheading">{c.title}</span>
          <span className="line-clamp-2 text-ink-2 text-sm">{c.themes}</span>
          <span className="mt-auto flex items-center gap-3 pt-3 text-ink-2 text-xs">
            <Meter value={percent} weight="regular" className="flex-1" />
            {t.practised(percent)}
          </span>
        </span>
      </AriaLink>
    </li>
  );
}

/** The other chapters of the level as a scrolling strip at the top of a chapter, the open one in ink. */
function ChapterStrip({ chapters, current }: { chapters: readonly Summary[]; current: string }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-current="page"]');
    el?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);
  return (
    <nav aria-label={t.otherChapters}>
      <ul
        ref={ref}
        className="-mx-gutter flex gap-2.5 overflow-x-auto px-gutter pb-2 [scrollbar-width:thin] md:mx-0 md:px-0"
      >
        {chapters.map((c) => {
          const here = c.id === current;
          return (
            <li key={c.id} className="shrink-0">
              <AriaLink
                href={`/kurs/${c.id}`}
                {...(here ? { "aria-current": "page" as const } : {})}
                className={cx(
                  "flex min-h-14 w-56 items-center gap-3 rounded-full p-1.5 pr-4 outline-none transition-[background-color,transform] duration-fast",
                  "data-pressed:scale-[0.98] data-focus-visible:focus-ring",
                  here ? "bg-ink text-on-ink" : "bg-surface text-ink shadow-xs data-hovered:bg-surface-2",
                )}
              >
                <span className="size-11 shrink-0 overflow-hidden rounded-full">
                  <ChapterCover id={c.id} number={c.number} size="thumb" />
                </span>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className={cx("text-xs", here ? "text-on-ink/75" : "text-ink-2")}>{t.chapterN(c.number)}</span>
                  <span className="truncate font-semibold text-sm">{c.title}</span>
                </span>
              </AriaLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Vocab({ words, compact }: { words: readonly VocabEntry[]; compact?: boolean }) {
  return (
    <ul className="flex flex-col gap-1">
      {words.map((w) => {
        const rest = w.article ? w.lemma.replace(/^(der|die|das) /, "") : w.lemma;
        const small = w.pluralOnly
          ? t.pluralOnly
          : w.kind === "N" && w.plural
            ? t.plural(w.plural)
            : w.kind === "N"
              ? ""
              : (t.kind[w.kind] ?? "");
        return (
          <li
            key={`${w.lemma}|${w.definition}`}
            className={`grid gap-x-4 gap-y-0.5 rounded-sm px-2 py-1.5 ${compact ? "" : "sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"}`}
          >
            <span className="font-serif">
              {w.article && <ArticleTag article={w.article} className="mr-1.5" />}
              <span lang="de">{rest}</span>
              {small && <small className="ml-2 font-sans text-ink-2 text-xs">{small}</small>}
            </span>
            <span className="text-ink-2 text-sm">{w.definition}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Disclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="-mx-1 flex min-h-touch cursor-pointer list-none items-center gap-1.5 rounded-sm px-1 font-semibold text-sm [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden="true" className="size-4 transition-transform duration-fast group-open:rotate-90" />
        {summary}
      </summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}

function practiceHref(topicId: string, chapterId: string, sub?: number[], title?: string): string {
  const q = new URLSearchParams({ von: chapterId });
  if (sub?.length) {
    q.set("sub", sub.join(","));
    if (title) q.set("titel", title);
  }
  return `/ueben/${topicId}?${q.toString()}`;
}

function ChapterView({
  chapterId,
  entry,
  practice,
}: {
  chapterId: string;
  entry: LevelEntry | undefined;
  practice: Practice | null;
}) {
  const level = (levelOfChapter(chapterId) ?? "B2") as Level;
  const chapter = useChunk(entry?.chapters.some((c) => c.id === chapterId) ? (`chapter/${chapterId}` as const) : null);
  const scenarios = useChunk(entry ? (`scenarios/${level}` as const) : null);
  const redemittel = useChunk("redemittel");
  const grammar = useChunk("grammar");
  const topics = useChunk("topics");
  const rng = useMemo(() => createRng(`${chapterId}-${Date.now()}`), [chapterId]);

  if (!entry || !entry.chapters.some((c) => c.id === chapterId)) {
    if (!entry && levelOfChapter(chapterId) && chapter.status === "loading") return <Busy label={t.loading} />;
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={t.notFound} back={{ href: "/kurs", label: t.allChapters }} />
      </div>
    );
  }
  if (chapter.status !== "ready") {
    return chapter.status === "loading" ? (
      <Busy label={t.loading} />
    ) : (
      <EmptyState title={t.loadFailed} action={<Button onPress={chapter.retry}>{t.retry}</Button>} />
    );
  }

  const c = chapter.data;
  const list = entry.chapters;
  const idx = list.findIndex((x) => x.id === chapterId);
  const prev = list[idx - 1];
  const next = list[idx + 1];
  const summary = list[idx] as Summary;
  const progress = Math.round(100 * progressOf(practice, summary));
  const reads = practice ? readingResults(practice.events()) : new Map();
  const nReadAll = c.modules.filter((m) => m.reading).length;
  const nRead = c.modules.filter((_m, i) => reads.has(readingKey(c.id, i))).length;
  const scenarioById = new Map(scenarios.status === "ready" ? scenarios.data.scenarios.map((s) => [s.id, s]) : []);
  const chapterScenarios =
    scenarios.status === "ready" ? scenarios.data.scenarios.filter((s) => s.chapterId === c.id) : [];
  const categoryTitle = (id: string) =>
    redemittel.status === "ready" ? redemittel.data.categories.find((x) => x.id === id)?.title : undefined;
  const pageOf = (refId: string | undefined) =>
    refId && grammar.status === "ready"
      ? grammar.data.groups.flatMap((g) => g.pages).find((p) => p.id === refId)
      : undefined;
  const topicTitle = (id: string) =>
    topics.status === "ready" ? (topics.data.topics.find((x) => x.id === id)?.title ?? id) : id;
  const levelWord = (topicId: string) => {
    if (!practice) return null;
    const m = masteryLabel(practice.state(), practice.engine().topics, topicId);
    return m.isNew ? "noch neu für dich" : `Sicherheit ${m.percent} %`;
  };
  const wsTopic = `ws-${c.id}`;
  const hasWsTopic = topics.status === "ready" && topics.data.topics.some((x) => x.id === wsTopic);

  const moduleCards = c.modules.map((m, i) => {
    const skills = m.skills.map((s) => t.skills[s]).filter(Boolean);
    const tasks = m.scenarioIds.map((id) => scenarioById.get(id)).filter((s) => s !== undefined);
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: modules have a fixed order (reading keys use it)
      <Card as="section" key={i} aria-labelledby={`mod-${i}`} padding="lg" className="gap-6">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-kurs-soft font-bold text-ink"
          >
            {i + 1}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={`mod-${i}`} className="type-heading">
              {t.module(i + 1)}
            </h2>
            <ul className="flex flex-wrap gap-1.5">
              {skills.map((sk) => (
                <li key={sk} className="rounded-full bg-surface-2 px-2.5 py-0.5 text-ink-2 text-xs">
                  {sk}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="max-w-reader text-ink-2">{m.summary}</p>
        {m.reading ? (
          <ReadingQuiz
            reading={m.reading}
            words={m.words}
            chapterId={c.id}
            moduleIndex={i}
            level={c.level}
            practice={practice}
            result={reads.get(readingKey(c.id, i))}
            rng={rng}
          />
        ) : (
          m.words.length > 0 && (
            <Disclosure
              summary={
                <>
                  {t.moduleWords} <small className="font-normal text-ink-2">{m.words.length}</small>
                </>
              }
            >
              <Vocab words={m.words} />
            </Disclosure>
          )
        )}
        {m.everyday && (
          <p className="max-w-reader text-sm">
            <b>{t.everyday}:</b> {m.everyday}
          </p>
        )}
        {(tasks.length > 0 || m.redemittel.length > 0) && (
          <div className="flex flex-col gap-2 border-line border-t pt-4">
            {tasks.length > 0 && (
              <ul aria-label={t.scenarios} className="flex flex-col gap-1">
                {tasks.map((sc) => (
                  <li key={sc.id}>
                    <Link href={`/sprechen?szenario=${encodeURIComponent(sc.id)}`}>
                      {t.scenarioKind[sc.type] ?? t.scenarioKind.monolog}: {sc.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {m.redemittel.length > 0 && (
              <p className="flex flex-wrap gap-2 text-sm">
                <span className="text-ink-2">{t.redemittel}:</span>
                {m.redemittel.map((k) => (
                  <span key={k} className="rounded-full bg-surface-2 px-2.5 py-0.5">
                    {categoryTitle(k) ?? k}
                  </span>
                ))}
              </p>
            )}
          </div>
        )}
      </Card>
    );
  });

  const grammarCards = c.grammar.map((g) => {
    const page = pageOf(g.refId);
    const first = g.practice[0];
    const lw = first ? levelWord(first.topicId) : null;
    return (
      <Card key={g.title} className="lift">
        <div className="flex items-start gap-3">
          <EmojiWell name="puzzle" tone="ueben" size="sm" />
          <h3 className="type-subheading pt-1.5">
            {g.title} {lw && <small className="font-normal text-ink-2 text-sm">· {lw}</small>}
          </h3>
        </div>
        {page && (
          <>
            <p className="max-w-reader">
              <GrammarHtml inline html={page.short} />
            </p>
            {page.examples && page.examples.length > 0 && (
              <ul className="flex flex-col gap-1 rounded-md bg-surface-2 p-3 font-serif">
                {page.examples.map((x) => (
                  <li key={x}>
                    <GrammarHtml inline html={x} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <div className="flex flex-wrap gap-2">
          {g.practice.map((pr, pi) => (
            <ButtonLink
              key={`${pr.topicId}-${pi}`}
              href={practiceHref(pr.topicId, c.id, pr.generatorIdx, g.title)}
              variant={pi ? "secondary" : "primary"}
            >
              {pi
                ? t.practiceMore(topicTitle(pr.topicId))
                : g.practice.length > 1
                  ? t.practiceFirst(topicTitle(pr.topicId))
                  : t.practiceOne}
            </ButtonLink>
          ))}
          {g.refId && (
            <ButtonLink href={`/grammatik/${g.refId}`} variant="ghost">
              {t.rulePage}
            </ButtonLink>
          )}
        </div>
        {page?.bodyHtml && (
          <Disclosure summary={t.fullRule}>
            <GrammarHtml html={page.bodyHtml} />
          </Disclosure>
        )}
      </Card>
    );
  });

  const tabLabel = (emoji: Parameters<typeof Emoji>[0]["name"], label: string, n?: number) => (
    <span className="flex items-center gap-2">
      <Emoji name={emoji} size="xs" />
      {label}
      {n !== undefined && <span className="rounded-full bg-surface px-1.5 text-ink-2 text-xs tabular-nums">{n}</span>}
    </span>
  );

  return (
    <article className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link href="/kurs" variant="quiet" className="flex min-h-touch items-center gap-1 self-start text-sm">
          <ChevronLeft aria-hidden="true" className="size-4" />
          {t.allChapters}
        </Link>
        <ChapterStrip chapters={list} current={c.id} />
      </div>

      <header className="grid overflow-hidden rounded-xl bg-surface shadow-card md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="group h-44 md:h-full md:min-h-60">
          <ChapterCover id={c.id} number={c.number} size="banner" />
        </div>
        <div className="flex flex-col gap-3 p-6 md:p-8">
          <p className="flex flex-wrap items-center gap-2 text-ink-2 text-sm">
            <LevelBadge level={c.level} />
            <span>{t.chapterOf(c.number, list.length)}</span>
          </p>
          <h1 className="type-display" tabIndex={-1}>
            {c.title}
          </h1>
          <p className="text-ink-2">{c.themes}</p>
          <dl className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <div className="flex items-center gap-2">
              <dt className="sr-only">{t.statsProgress}</dt>
              <dd className="flex items-center gap-2">
                <Meter value={progress} weight="regular" className="w-24" />
                <span>
                  <b className="tabular-nums">{progress} %</b> {t.statsProgress}
                </span>
              </dd>
            </div>
            {nReadAll > 0 && (
              <div className="flex gap-1.5">
                <dt className="sr-only">{t.statsRead}</dt>
                <dd>
                  <b>
                    {nRead}/{nReadAll}
                  </b>{" "}
                  {t.statsRead}
                </dd>
              </div>
            )}
            {chapterScenarios.length > 0 && (
              <div className="flex gap-1.5">
                <dt className="sr-only">{t.statsScenarios}</dt>
                <dd>
                  <b>{chapterScenarios.length}</b> {t.statsScenarios}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </header>

      <Tabs defaultSelectedKey="read" className="gap-6">
        <TabList
          aria-label={t.chapterTabs}
          className="sticky top-[var(--app-top-inset,0px)] z-10 -mx-1 rounded-full bg-surface p-1.5 shadow-card"
        >
          <Tab id="read">{tabLabel("openbook", t.tabRead, nReadAll || undefined)}</Tab>
          <Tab id="words">{tabLabel("cardindex", t.tabWords, c.vocabulary.length || undefined)}</Tab>
          <Tab id="grammar">{tabLabel("puzzle", t.tabGrammar, c.grammar.length || undefined)}</Tab>
          <Tab id="more">{tabLabel("sparkles", t.tabMore)}</Tab>
        </TabList>

        <TabPanel id="read" className="flex flex-col gap-6 motion-safe:animate-rise-in">
          <Card tone="feature" padding="lg">
            <h2 className="type-heading flex items-center gap-2">
              <Emoji name="seedling" size="sm" />
              {t.intro}
            </h2>
            <p className="max-w-reader">{c.intro.summary}</p>
            {c.intro.words.length > 0 && <Vocab words={c.intro.words} />}
          </Card>
          {moduleCards}
        </TabPanel>

        <TabPanel id="words" className="flex flex-col gap-4 motion-safe:animate-rise-in">
          <Section
            title={t.vocabulary}
            description={[t.vocabCount(c.vocabulary.length), hasWsTopic ? levelWord(wsTopic) : null]
              .filter(Boolean)
              .join(" · ")}
            actions={hasWsTopic && <ButtonLink href={practiceHref(wsTopic, c.id)}>{t.practiseWords}</ButtonLink>}
          >
            <Card>
              <Vocab words={c.vocabulary} />
            </Card>
          </Section>
        </TabPanel>

        <TabPanel id="grammar" className="grid gap-4 motion-safe:animate-rise-in lg:grid-cols-2 lg:items-start">
          {grammarCards}
        </TabPanel>

        <TabPanel id="more" className="flex flex-col gap-8 motion-safe:animate-rise-in">
          {(c.portrait || c.film) && (
            <Section title={t.more}>
              <div className="grid gap-4 md:grid-cols-2 md:items-start">
                {c.portrait && (
                  <Card tone="inset">
                    <p className="flex items-center gap-2 text-ink-2 text-sm">
                      <Emoji name="woman" size="xs" />
                      {t.portrait}
                    </p>
                    <h3 className="type-subheading">{c.portrait.title}</h3>
                    <p>{c.portrait.summary}</p>
                  </Card>
                )}
                {c.film && (
                  <Card tone="inset">
                    <p className="flex items-center gap-2 text-ink-2 text-sm">
                      <Emoji name="film" size="xs" />
                      {t.film}
                    </p>
                    <h3 className="type-subheading">{c.film.title}</h3>
                    <p>{c.film.summary}</p>
                    {c.film.words.length > 0 && <Vocab compact words={c.film.words} />}
                  </Card>
                )}
              </div>
            </Section>
          )}
          {c.redemittel.length > 0 && (
            <Section title={t.redemittelTitle} description={t.redemittelNote}>
              <ul className="flex flex-wrap gap-2">
                {c.redemittel.map((k) => (
                  <li key={k} className="rounded-full bg-surface px-3.5 py-1.5 text-sm shadow-xs">
                    {categoryTitle(k) ?? k}
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {(c.exam || c.strategy) && (
            <Section title={t.exam}>
              <Card tone="highlight">
                {c.exam && (
                  <p>
                    <b>{t.examFits}:</b> {c.exam}
                  </p>
                )}
                {c.strategy && (
                  <p>
                    <b>{c.strategy.title}:</b> {c.strategy.tip}
                  </p>
                )}
              </Card>
            </Section>
          )}
        </TabPanel>
      </Tabs>

      <nav aria-label={t.prevNext} className="flex flex-wrap justify-between gap-2">
        {prev ? (
          <ButtonLink href={`/kurs/${prev.id}`} variant="raised">
            <ChevronLeft aria-hidden="true" />
            {t.chapterN(prev.number)}: {prev.title}
          </ButtonLink>
        ) : (
          <span />
        )}
        {next && (
          <ButtonLink href={`/kurs/${next.id}`} variant="raised" className="ml-auto">
            {t.chapterN(next.number)}: {next.title}
            <ChevronRight aria-hidden="true" />
          </ButtonLink>
        )}
      </nav>
    </article>
  );
}
