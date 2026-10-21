// Kurs (WS-02 task 2.6, legacy 55-kurs-view.js): level switcher, chapter list with progress and "Weiter mit",
// and the chapter page (Auftakt, modules with reading quiz, vocabulary and tasks, grammar points with practice,
// vocabulary, portrait and film, Redemittel, exam and strategy). MasterDetail: list and chapter side by side from
// 768 px, one at a time on phones; the chapter is in the URL (/kurs/<chapter id>).

import type { CompiledChapterChunk, LevelsChunk } from "@dt/content";
import { type Level, createRng } from "@dt/core";
import { chapterRefProgress, continueChapter, masteryLabel, readingKey, readingResults } from "@dt/engine/light";
import {
  ArticleTag,
  Button,
  Card,
  EmptyState,
  LevelBadge,
  Link,
  List,
  ListItem,
  MasterDetail,
  PageHeader,
  Section,
  SegmentedControl,
  SkeletonText,
} from "@dt/ui";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { type ReactNode, useEffect, useMemo } from "react";
import { GrammarHtml } from "../grammatik/GrammarHtml.js";
import type { CourseSettings, Practice } from "../ueben/data/practice.js";
import { useChunk } from "../ueben/data/useChunk.js";
import { usePractice } from "../ueben/data/usePractice.js";
import { ReadingQuiz } from "./ReadingQuiz.js";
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
  const master = (
    <ChapterList
      level={level}
      entry={entry}
      loading={levels.status === "loading"}
      practice={practice}
      current={chapterId ?? null}
      onLevel={(lv) => void practice?.setCourse({ level: lv })}
    />
  );
  return (
    <MasterDetail
      masterLabel={t.chapterList}
      detailLabel={t.chapterDetail}
      master={master}
      detail={
        chapterId ? <ChapterView key={chapterId} chapterId={chapterId} entry={entry} practice={practice} /> : null
      }
      placeholder={
        <div className="grid min-h-64 place-items-center rounded-lg bg-surface p-6 text-ink-2">{t.pick}</div>
      }
    />
  );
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
  current,
  onLevel,
}: {
  level: CourseLevel;
  entry: LevelEntry | undefined;
  loading: boolean;
  practice: Practice | null;
  current: string | null;
  onLevel: (lv: CourseLevel) => void;
}) {
  const navigate = useNavigate();
  const last = practice?.course().lastChapter ?? null;
  const chapters = entry?.chapters ?? [];
  const next = practice ? continueChapter(chapters, (c) => progressOf(practice, c), last) : chapters[0];
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t.title} lead={t.lead} level={current ? 2 : 1} />
      <SegmentedControl
        aria-label={t.level}
        options={LEVELS}
        value={level}
        fullWidth
        onChange={(lv) => {
          onLevel(lv);
          if (current) void navigate({ to: "/kurs" });
        }}
      />
      {loading && <Busy label={t.loading} />}
      {!loading && !entry && (
        <EmptyState
          title={t.emptyLevel(level)}
          description={t.emptyLevelText}
          action={<Link href="/ueben">{t.toBasis}</Link>}
        />
      )}
      {entry && next && (
        <Card tone="highlight">
          <p className="font-semibold">
            {next.id === last ? t.continueWith(next.number, next.title) : t.startWith(next.number, next.title)}
          </p>
          <p className="text-ink-2 text-sm">{next.grammar.join(" · ")}</p>
          <Link
            href={`/kurs/${next.id}`}
            variant="quiet"
            className="inline-flex min-h-touch items-center gap-1 self-start rounded-md bg-ink px-4 font-semibold text-on-ink no-underline"
          >
            {t.open}
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </Card>
      )}
      {entry && (
        <List aria-label={t.chapters}>
          {chapters.map((c) => {
            const pc = Math.round(100 * progressOf(practice, c));
            return (
              <ListItem
                key={c.id}
                href={`/kurs/${c.id}`}
                {...(c.id === current ? { className: "rounded-md bg-surface-2" } : {})}
                leading={
                  <span aria-hidden="true" className="font-bold text-ink text-lg">
                    {c.number}
                  </span>
                }
                title={
                  <>
                    <span className="sr-only">{t.chapterN(c.number)}: </span>
                    {c.title}
                  </>
                }
                subtitle={
                  <span className="flex flex-col gap-1">
                    <span>{c.themes}</span>
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className="block h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
                        <span className="block h-full rounded-full bg-ink" style={{ width: `${pc}%` }} />
                      </span>
                      {t.practised(pc)}
                    </span>
                  </span>
                }
              />
            );
          })}
        </List>
      )}
    </div>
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

const buttonLink =
  "inline-flex min-h-touch items-center rounded-md px-4 font-semibold no-underline transition-colors duration-fast";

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

  return (
    <article className="flex flex-col gap-8">
      <PageHeader
        back={{ href: "/kurs", label: t.allChapters }}
        meta={
          <>
            <LevelBadge level={c.level} />
            <span>{t.chapterOf(c.number, list.length)}</span>
          </>
        }
        title={c.title}
        lead={c.themes}
      />
      <dl className="-mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-1.5">
          <dt className="sr-only">{t.statsProgress}</dt>
          <dd>
            <b>{progress} %</b> {t.statsProgress}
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

      <Section title={t.intro}>
        <p className="max-w-reader">{c.intro.summary}</p>
        {c.intro.words.length > 0 && <Vocab words={c.intro.words} />}
      </Section>

      {c.modules.map((m, i) => {
        const skills = m.skills.map((s) => t.skills[s]).filter(Boolean);
        const tasks = m.scenarioIds.map((id) => scenarioById.get(id)).filter((s) => s !== undefined);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: modules have a fixed order (reading keys use it)
          <Card as="section" key={i} aria-labelledby={`mod-${i}`} padding="lg">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-hl font-bold text-hl-ink"
              >
                {i + 1}
              </span>
              <div className="flex flex-col">
                <h2 id={`mod-${i}`} className="type-subheading">
                  {t.module(i + 1)}
                </h2>
                <span className="text-ink-2 text-sm">{skills.join(" · ")}</span>
              </div>
            </div>
            <p className="max-w-reader">{m.summary}</p>
            {m.reading && (
              <ReadingQuiz
                reading={m.reading}
                chapterId={c.id}
                moduleIndex={i}
                level={c.level}
                practice={practice}
                result={reads.get(readingKey(c.id, i))}
                rng={rng}
              />
            )}
            {m.words.length > 0 && (
              <Disclosure
                summary={
                  <>
                    {t.moduleWords} <small className="font-normal text-ink-2">{m.words.length}</small>
                  </>
                }
              >
                <Vocab words={m.words} />
              </Disclosure>
            )}
            {m.everyday && (
              <p className="max-w-reader text-sm">
                <b>{t.everyday}:</b> {m.everyday}
              </p>
            )}
            {(tasks.length > 0 || m.redemittel.length > 0) && (
              <div className="flex flex-col gap-2">
                {tasks.length > 0 && (
                  <ul aria-label={t.scenarios} className="flex flex-col gap-1">
                    {tasks.map((s) => (
                      <li key={s.id}>
                        <Link href={`/sprechen?szenario=${encodeURIComponent(s.id)}`}>
                          {t.scenarioKind[s.type] ?? t.scenarioKind.monolog}: {s.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {m.redemittel.length > 0 && (
                  <p className="flex flex-wrap gap-2 text-sm">
                    <span className="text-ink-2">{t.redemittel}:</span>
                    {m.redemittel.map((k) => (
                      <span key={k} className="rounded-sm bg-surface-2 px-2 py-0.5">
                        {categoryTitle(k) ?? k}
                      </span>
                    ))}
                  </p>
                )}
              </div>
            )}
          </Card>
        );
      })}

      <Section title={t.grammar}>
        {c.grammar.map((g) => {
          const page = pageOf(g.refId);
          const first = g.practice[0];
          const lw = first ? levelWord(first.topicId) : null;
          return (
            <Card key={g.title}>
              <h3 className="type-subheading">
                {g.title} {lw && <small className="font-normal text-ink-2 text-sm">· {lw}</small>}
              </h3>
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
                  <Link
                    key={`${pr.topicId}-${pi}`}
                    href={practiceHref(pr.topicId, c.id, pr.generatorIdx, g.title)}
                    variant="quiet"
                    className={`${buttonLink} ${pi ? "bg-surface-2 text-ink" : "bg-ink text-on-ink"}`}
                  >
                    {pi
                      ? t.practiceMore(topicTitle(pr.topicId))
                      : g.practice.length > 1
                        ? t.practiceFirst(topicTitle(pr.topicId))
                        : t.practiceOne}
                  </Link>
                ))}
                {g.refId && (
                  <Link href={`/grammatik/${g.refId}`} variant="quiet" className={`${buttonLink} text-ink`}>
                    {t.rulePage}
                  </Link>
                )}
              </div>
              {page?.bodyHtml && (
                <Disclosure summary={t.fullRule}>
                  <GrammarHtml html={page.bodyHtml} />
                </Disclosure>
              )}
            </Card>
          );
        })}
      </Section>

      {c.vocabulary.length > 0 && (
        <Section
          title={t.vocabulary}
          description={[t.vocabCount(c.vocabulary.length), hasWsTopic ? levelWord(wsTopic) : null]
            .filter(Boolean)
            .join(" · ")}
          actions={
            hasWsTopic && (
              <Link href={practiceHref(wsTopic, c.id)} variant="quiet" className={`${buttonLink} bg-ink text-on-ink`}>
                {t.practiseWords}
              </Link>
            )
          }
        >
          <Disclosure summary={t.allWords}>
            <Vocab words={c.vocabulary} />
          </Disclosure>
        </Section>
      )}

      {(c.portrait || c.film) && (
        <Section title={t.more}>
          <div className="grid gap-4 md:grid-cols-2">
            {c.portrait && (
              <Card tone="inset">
                <p className="text-ink-2 text-sm">{t.portrait}</p>
                <h3 className="type-subheading">{c.portrait.title}</h3>
                <p>{c.portrait.summary}</p>
              </Card>
            )}
            {c.film && (
              <Card tone="inset">
                <p className="text-ink-2 text-sm">{t.film}</p>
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
              <li key={k} className="rounded-sm bg-surface px-3 py-1.5 text-sm">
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

      <nav aria-label={t.prevNext} className="flex flex-wrap justify-between gap-2">
        {prev ? (
          <Link href={`/kurs/${prev.id}`} variant="quiet" className={`${buttonLink} bg-surface text-ink`}>
            {t.chapterN(prev.number)}: {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/kurs/${next.id}`} variant="quiet" className={`${buttonLink} bg-surface text-ink`}>
            {t.chapterN(next.number)}: {next.title}
          </Link>
        )}
      </nav>
    </article>
  );
}
