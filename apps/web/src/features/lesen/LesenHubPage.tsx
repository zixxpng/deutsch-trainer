// Lesen hub (WS-05 task 5.8): "Heute für dich" (unread texts around the learner's level), then every kept text,
// filtered by level and topic. Texts come from the device; today's are fetched once a day.

import type { Article, Level } from "@dt/core";
import { filterArticles, pickForLearner, topicsOf } from "@dt/daily";
import { Button, Chip, ChipGroup, EmptyState, LevelBadge, List, ListItem, ListPage, SkeletonText, cx } from "@dt/ui";
import { ArrowRight, Check, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Link as AriaLink } from "react-aria-components";
import { SectionIcon } from "../../app/SectionIcon.js";
import { useOnline } from "../../app/online.js";
import { DEFAULT_PROFILE, LearnerProfileSchema, PROFILE_KEY, useSetting } from "../../platform/index.js";
import { refreshLibrary, useLibrary } from "./data/library.js";
import { t } from "./strings.js";

type LevelFilter = Level | "all";
const LEVEL_FILTERS: readonly { id: LevelFilter; label: string }[] = [
  { id: "all", label: t.all },
  { id: "A1", label: "A1" },
  { id: "A2", label: "A2" },
  { id: "B1", label: "B1" },
  { id: "B2", label: "B2" },
  { id: "C1", label: "C1" },
];

const meta = (a: Article) => `${a.source.name} · ${t.minutes(a.readingMinutes)}`;

function ReadMark() {
  return (
    <span className="inline-flex items-center gap-1 text-ink-2 text-sm">
      <Check aria-hidden="true" className="size-4" />
      {t.read}
    </span>
  );
}

/**
 * A suggested text on the "Heute für dich" panel: a white card with its level, source and reading time, the opening
 * lines and the round arrow of the entry-card pattern.
 */
function ForYouCard({ article }: { article: Article }) {
  return (
    <li className="min-w-0">
      <AriaLink
        href={`/lesen/${article.id}`}
        className="flex h-full items-start gap-4 rounded-lg bg-surface px-4 py-4 shadow-card transition-colors duration-fast data-hovered:bg-surface-2 data-pressed:bg-surface-3 data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2"
      >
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

export function LesenHubPage() {
  const library = useLibrary();
  const online = useOnline();
  const profile = useSetting(PROFILE_KEY, LearnerProfileSchema, DEFAULT_PROFILE);
  const [level, setLevel] = useState<LevelFilter>("all");
  const [topic, setTopic] = useState<string | null>(null);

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

  if (library.status === "loading" || (library.articles.length === 0 && library.fetching)) {
    return (
      <ListPage title={t.title} lead={t.lead}>
        <div aria-busy="true" className="flex flex-col gap-3">
          <output className="sr-only">{t.loading}</output>
          <SkeletonText lines={6} />
        </div>
      </ListPage>
    );
  }

  const { articles, readIds, failed } = library;
  if (articles.length === 0) {
    return (
      <ListPage title={t.title} lead={t.lead}>
        <EmptyState
          title={t.emptyTitle}
          description={online && failed.length > 0 ? t.emptyFailed : t.emptyOffline}
          action={online ? refresh : undefined}
        />
      </ListPage>
    );
  }

  const learnerLevel = profile.value.level;
  const forYou = learnerLevel ? pickForLearner(articles, learnerLevel, readIds) : [];
  const topics = topicsOf(articles);
  const shown = filterArticles(articles, { level, topic });

  return (
    <ListPage title={t.title} lead={t.lead} actions={refresh}>
      {(!online || failed.length > 0 || !library.persistent) && (
        <output className="block rounded-lg bg-surface-2 px-5 py-3 text-ink-2 text-sm">
          {!online ? t.offline : !library.persistent ? t.storageBlocked : t.failed(failed)}
        </output>
      )}

      {/* The screen's one feature panel: the next thing to read. */}
      <section aria-labelledby="lesen-for-you" className="flex flex-col gap-4 rounded-xl bg-feature p-5 md:p-7">
        <h2 id="lesen-for-you" className="type-heading flex items-center gap-3">
          <SectionIcon section="medien" well="surface" />
          {t.forYou}
        </h2>
        {learnerLevel ? (
          forYou.length === 0 ? (
            <p className="text-ink-2">{t.forYouAllRead}</p>
          ) : (
            <>
              <p className="text-ink-2">{t.forYouLead(learnerLevel)}</p>
              <ul className="grid gap-3 md:grid-cols-2">
                {forYou.map((a) => (
                  <ForYouCard key={a.id} article={a} />
                ))}
              </ul>
            </>
          )
        ) : (
          <p className="text-ink-2">{t.forYouNoLevel}</p>
        )}
      </section>

      <section aria-labelledby="lesen-all" className="flex flex-col gap-3">
        <h2 id="lesen-all" className="type-heading">
          {t.allTexts}
        </h2>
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
      </section>
    </ListPage>
  );
}
