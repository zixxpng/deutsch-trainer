// Lesen hub (WS-05): how the learner's reading goes (streak, texts this week, highlights), "Weiterlesen", "Heute für
// dich", the learner's own texts (with paste and import), every text filtered by source, level and topic, and real
// German sites to read on. Texts come from the device; the daily ones are fetched once a day.

import type { Article, Level } from "@dt/core";
import { filterArticles, pickForLearner, topicsOf } from "@dt/daily";
import {
  Button,
  Chip,
  ChipGroup,
  EmptyState,
  LevelBadge,
  List,
  ListItem,
  ListPage,
  ProgressBar,
  SkeletonText,
  cx,
} from "@dt/ui";
import { ArrowRight, Check, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link as AriaLink } from "react-aria-components";
import { useOnline } from "../../app/online.js";
import { DEFAULT_PROFILE, LearnerProfileSchema, PROFILE_KEY, useSetting } from "../../platform/index.js";
import { ImportTextButton, PasteTextButton } from "./AddText.js";
import { type LibraryState, allArticles, refreshLibrary, useLibrary } from "./data/library.js";
import { countMarks, readingStats, useAllMarks, useRecent } from "./data/marks.js";
import { OWN_SOURCE, type OwnText } from "./data/own.js";
import { lesenStore } from "./data/store.js";
import { WEB_SOURCES } from "./links.js";
import { t } from "./strings.js";
import { LesenEmoji, type LesenEmojiName } from "./ui/emoji.js";
import { sourceEmoji, topicEmoji } from "./ui/topics.js";

type Ready = Extract<LibraryState, { status: "ready" }>;
type LevelFilter = Level | "all";
const LEVEL_FILTERS: readonly { id: LevelFilter; label: string }[] = [
  { id: "all", label: t.all },
  { id: "A1", label: "A1" },
  { id: "A2", label: "A2" },
  { id: "B1", label: "B1" },
  { id: "B2", label: "B2" },
  { id: "C1", label: "C1" },
];

const sourceOf = (a: Article) => (a.license === "user-owned" ? OWN_SOURCE : a.source.name);
const meta = (a: Article) => `${sourceOf(a)} · ${t.minutes(a.readingMinutes)}`;

const card =
  "transition-[background-color,transform] duration-fast data-hovered:bg-surface-2 data-pressed:scale-[0.99] " +
  "data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2";

function ReadMark() {
  return (
    <span className="inline-flex items-center gap-1 text-ink-2 text-sm">
      <Check aria-hidden="true" className="size-4" />
      {t.read}
    </span>
  );
}

function Stat({ emoji, value, label }: { emoji: LesenEmojiName; value: number; label: string }) {
  return (
    <li className="flex min-w-0 flex-col items-center gap-1 text-center sm:flex-row sm:gap-3 sm:text-left">
      <LesenEmoji name={emoji} />
      <span className="flex min-w-0 flex-col">
        <span className="type-figure-sm tabular-nums">{value}</span>
        <span className="text-ink-2 text-sm leading-tight">{label}</span>
      </span>
    </li>
  );
}

function Stats({ library }: { library: Ready }) {
  const marks = useAllMarks();
  const [stats, setStats] = useState({ streak: 0, week: 0 });
  useEffect(() => {
    let alive = true;
    void lesenStore()
      .then((s) => s.events(Date.now() - 60 * 24 * 60 * 60 * 1000))
      .then((events) => alive && setStats(readingStats(events)));
    return () => {
      alive = false;
    };
  }, []);
  const marked = countMarks(
    marks,
    library.own.map((o) => ({ id: o.article.id, fileMarks: o.fileMarks })),
  );
  return (
    <ul
      aria-label={t.statsLabel}
      className="grid grid-cols-3 gap-2 rounded-lg bg-surface p-4 shadow-card sm:gap-4 sm:p-5"
    >
      <Stat emoji="fire" value={stats.streak} label={t.streakShort(stats.streak)} />
      <Stat emoji="openbook" value={stats.week} label={t.weekShort(stats.week)} />
      <Stat emoji="pencil" value={marked} label={t.markedShort(marked)} />
    </ul>
  );
}

function Continue({ library }: { library: Ready }) {
  const recent = useRecent();
  const all = useMemo(() => new Map(allArticles(library).map((a) => [a.id, a])), [library]);
  const last = recent.value.find((r) => r.progress < 0.95 && all.has(r.id));
  const article = last ? all.get(last.id) : undefined;
  if (!last || !article) return null;
  const own = library.own.find((o) => o.article.id === article.id);
  return (
    <AriaLink
      href={`/lesen/${article.id}`}
      aria-label={`${t.continue}: ${article.title}`}
      className={cx("flex items-center gap-4 rounded-lg bg-surface p-4 shadow-card", card)}
    >
      <LesenEmoji name={topicEmoji(article, own)} size="lg" />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-ink-2 text-sm">{t.continue}</span>
        <strong className="type-subheading line-clamp-2">{article.title}</strong>
        <ProgressBar value={Math.round(last.progress * 100)} aria-label={t.continueAt(last.progress)} />
      </span>
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
        <ArrowRight className="size-5" />
      </span>
    </AriaLink>
  );
}

/** A suggested text on "Heute für dich": its picture, level, source and reading time, the opening lines, the arrow. */
function ForYouCard({ article, own }: { article: Article; own?: OwnText | undefined }) {
  return (
    <li className="min-w-0">
      <AriaLink
        href={`/lesen/${article.id}`}
        className={cx("flex h-full items-start gap-4 rounded-lg bg-surface p-4 shadow-card", card)}
      >
        <LesenEmoji name={topicEmoji(article, own)} />
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="flex flex-wrap items-center gap-2 text-ink-2 text-sm">
            <LevelBadge level={article.level} />
            {meta(article)}
          </span>
          <strong className="type-subheading">{article.title}</strong>
          <span lang="de" className="line-clamp-3 text-ink-2">
            {article.teaser}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center self-center rounded-full bg-brand text-on-brand shadow-xs"
        >
          <ArrowRight className="size-5" />
        </span>
      </AriaLink>
    </li>
  );
}

function OwnCard({
  own,
  marks,
  progress,
  wideHidden,
}: { own: OwnText; marks: number; progress: number | undefined; wideHidden: boolean }) {
  const a = own.article;
  return (
    // relative: the level badge's screen-reader text is positioned, and must stay inside the shelf's scroll box.
    <li className={cx("relative w-[15.5rem] shrink-0 snap-start md:w-auto", wideHidden && "md:hidden")}>
      <AriaLink
        href={`/lesen/${a.id}`}
        className={cx("flex h-full flex-col gap-3 rounded-lg bg-surface p-4 shadow-card", card)}
      >
        <span className="flex items-center justify-between gap-2">
          <LesenEmoji name={own.emoji} size="lg" />
          <LevelBadge level={a.level} />
        </span>
        <strong lang="de" className="type-subheading line-clamp-3 flex-1">
          {a.title}
        </strong>
        <span className="flex flex-wrap items-center gap-x-2 text-ink-2 text-sm">
          <span>{t.minutes(a.readingMinutes)}</span>
          {marks > 0 && <span>· {t.marks(marks)}</span>}
        </span>
        {progress !== undefined && progress > 0 && (
          <ProgressBar value={Math.round(progress * 100)} aria-label={t.continueAt(progress)} />
        )}
      </AriaLink>
    </li>
  );
}

/** Own texts shown on wide screens before "Alle zeigen"; phones get the whole shelf to swipe through. */
const WIDE_SHOWN = 6;

function MyTexts({ library }: { library: Ready }) {
  const marks = useAllMarks();
  const recent = useRecent();
  const [expanded, setExpanded] = useState(false);
  const progress = new Map(recent.value.map((r) => [r.id, r.progress]));
  const more = library.own.length - WIDE_SHOWN;
  return (
    <section aria-labelledby="lesen-mine" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="lesen-mine" className="type-heading flex items-center gap-3">
            <LesenEmoji name="writing" />
            {t.mine}
          </h2>
          <p className="text-ink-2">{t.mineLead}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PasteTextButton />
          <ImportTextButton />
        </div>
      </div>
      {library.own.length > 0 && (
        // Phones: a shelf that scrolls sideways inside itself (the page never does). Wider: a grid.
        <ul
          aria-label={t.mineCount(library.own.length)}
          className="-mx-gutter flex snap-x gap-3 overflow-x-auto px-gutter pt-1 pb-3 [scrollbar-width:thin] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0"
        >
          {library.own.map((o, i) => (
            <OwnCard
              key={o.article.id}
              own={o}
              marks={(marks[o.article.id] ?? o.fileMarks).length}
              progress={progress.get(o.article.id)}
              wideHidden={!expanded && i >= WIDE_SHOWN}
            />
          ))}
        </ul>
      )}
      {more > 0 && (
        <div className="hidden md:block">
          <Button variant="secondary" onPress={() => setExpanded((e) => !e)}>
            {expanded ? t.mineLess : t.mineMore(more)}
          </Button>
        </div>
      )}
    </section>
  );
}

function WebLinks() {
  return (
    <section aria-labelledby="lesen-web" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="lesen-web" className="type-heading flex items-center gap-3">
          <LesenEmoji name="globe" />
          {t.web}
        </h2>
        <p className="text-ink-2">{t.webLead}</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {WEB_SOURCES.map((s) => (
          <li key={s.url} className="min-w-0">
            <AriaLink
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cx("flex h-full items-start gap-3 rounded-lg bg-surface p-4 shadow-card", card)}
            >
              <LesenEmoji name={s.emoji} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <strong className="type-subheading">{s.name}</strong>
                  <span className="text-ink-2 text-sm">{s.levels}</span>
                </span>
                <span className="text-ink-2 text-sm">{s.lead}</span>
                <span className="sr-only">(öffnet in neuem Tab)</span>
              </span>
            </AriaLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LesenHubPage() {
  const library = useLibrary();
  const online = useOnline();
  const profile = useSetting(PROFILE_KEY, LearnerProfileSchema, DEFAULT_PROFILE);
  const [level, setLevel] = useState<LevelFilter>("all");
  const [topic, setTopic] = useState<string | null>(null);
  const [source, setSource] = useState<string>("all");

  const refresh = (
    <Button
      variant="secondary"
      onPress={() => void refreshLibrary()}
      isDisabled={!online || (library.status === "ready" && library.fetching)}
    >
      <RefreshCw
        aria-hidden="true"
        className={cx(library.status === "ready" && library.fetching && "motion-safe:animate-spin")}
      />
      {library.status === "ready" && library.fetching ? t.refreshing : t.refresh}
    </Button>
  );

  if (library.status === "loading") {
    return (
      <ListPage title={t.title} lead={t.lead} width="wide">
        <div aria-busy="true" className="flex flex-col gap-3">
          <output className="sr-only">{t.loading}</output>
          <SkeletonText lines={6} />
        </div>
      </ListPage>
    );
  }

  const { readIds, failed } = library;
  const articles = allArticles(library);
  const learnerLevel = profile.value.level;
  // Without a level in the profile, the learner's own unread texts come first (they chose them).
  const forYou = learnerLevel
    ? pickForLearner(articles, learnerLevel, readIds)
    : articles.filter((a) => !readIds.has(a.id)).slice(0, 2);
  const sources = [...new Set(articles.map(sourceOf))];
  const bySource = source === "all" ? articles : articles.filter((a) => sourceOf(a) === source);
  const topics = topicsOf(bySource);
  const shown = filterArticles(bySource, { level, topic });
  const ownById = new Map(library.own.map((o) => [o.article.id, o]));

  return (
    // min-w-0: the shelf of own texts scrolls inside itself and must not widen the page.
    <ListPage title={t.title} lead={t.lead} actions={refresh} width="wide" className="min-w-0">
      {(!online || failed.length > 0 || !library.persistent) && (
        <output className="block rounded-lg bg-surface-2 px-5 py-3 text-ink-2 text-sm">
          {!online ? t.offline : !library.persistent ? t.storageBlocked : t.failed(failed)}
        </output>
      )}

      <Stats library={library} />
      <Continue library={library} />

      {/* The screen's one feature panel: the next thing to read. */}
      <section aria-labelledby="lesen-for-you" className="flex flex-col gap-4 rounded-xl bg-feature p-5 md:p-7">
        <h2 id="lesen-for-you" className="type-heading flex items-center gap-3">
          <LesenEmoji name="sparkles" surface />
          {t.forYou}
        </h2>
        {forYou.length === 0 ? (
          <p className="text-ink-2">{t.forYouAllRead}</p>
        ) : (
          <>
            <p className="text-ink-2">{learnerLevel ? t.forYouLead(learnerLevel) : t.forYouNoLevel}</p>
            <ul className="grid gap-3 md:grid-cols-2">
              {forYou.map((a) => (
                <ForYouCard key={a.id} article={a} own={ownById.get(a.id)} />
              ))}
            </ul>
          </>
        )}
      </section>

      <MyTexts library={library} />

      <section aria-labelledby="lesen-all" className="flex flex-col gap-3">
        <h2 id="lesen-all" className="type-heading flex items-center gap-3">
          <LesenEmoji name="books" />
          {t.allTexts}
        </h2>
        {articles.length === 0 ? (
          <EmptyState
            level={3}
            title={t.emptyTitle}
            description={online && failed.length > 0 ? t.emptyFailed : t.emptyOffline}
            action={online ? refresh : undefined}
          />
        ) : (
          <>
            <ChipGroup
              aria-label={t.filterSource}
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[source]}
              onSelectionChange={(keys) => {
                setSource(([...keys][0] as string | undefined) ?? "all");
                setTopic(null);
              }}
            >
              <Chip id="all">{t.all}</Chip>
              {sources.map((s) => (
                <Chip key={s} id={s}>
                  <LesenEmoji name={sourceEmoji(s)} size="sm" className="-ml-2 size-7 [&_svg]:size-3.5" />
                  {t.sources[s] ?? s}
                </Chip>
              ))}
            </ChipGroup>
            <ChipGroup
              aria-label={t.filterLevel}
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[level]}
              onSelectionChange={(keys) => setLevel(([...keys][0] as LevelFilter | undefined) ?? "all")}
            >
              {LEVEL_FILTERS.map((f) => (
                <Chip key={f.id} id={f.id}>
                  {f.label}
                </Chip>
              ))}
            </ChipGroup>
            {topics.length > 0 && (
              <ChipGroup
                aria-label={t.filterTopic}
                selectionMode="single"
                selectedKeys={topic ? [topic] : []}
                onSelectionChange={(keys) => setTopic(([...keys][0] as string | undefined) ?? null)}
              >
                {topics.map((x) => (
                  <Chip key={x} id={x}>
                    {x}
                  </Chip>
                ))}
              </ChipGroup>
            )}
            {shown.length === 0 ? (
              <EmptyState
                level={3}
                title={t.nothingFiltered}
                action={
                  <Button
                    variant="secondary"
                    onPress={() => {
                      setLevel("all");
                      setTopic(null);
                      setSource("all");
                    }}
                  >
                    {t.showAll}
                  </Button>
                }
              />
            ) : (
              <List aria-label={t.count(shown.length)}>
                {shown.map((a) => (
                  <ListItem
                    key={a.id}
                    href={`/lesen/${a.id}`}
                    leading={<LesenEmoji name={topicEmoji(a, ownById.get(a.id))} />}
                    title={a.title}
                    subtitle={meta(a)}
                    trailing={
                      <>
                        {readIds.has(a.id) && <ReadMark />}
                        <LevelBadge level={a.level} />
                      </>
                    }
                  />
                ))}
              </List>
            )}
          </>
        )}
      </section>

      <WebLinks />
    </ListPage>
  );
}
