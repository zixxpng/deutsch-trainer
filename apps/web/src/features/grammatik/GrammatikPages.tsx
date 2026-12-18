// Grammatik (WS-02 task 2.6, legacy 65-grammatik-view.js): the reference list with search and level filter, and one
// page per rule at /grammatik/<refId> in the ReaderLayout, with examples, the full rule, course links and practice.

import { htmlToText } from "@dt/content/html";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  LevelBadge,
  Link,
  List,
  ListItem,
  ListPage,
  ReaderLayout,
  SearchField,
  SegmentedControl,
  SkeletonText,
} from "@dt/ui";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { SectionIcon } from "../../app/SectionIcon.js";
import { useChunk } from "../ueben/data/useChunk.js";
import { GrammarHtml } from "./GrammarHtml.js";
import { type GrammarFilter, type GrammarPage, courseChapters, filterPages, findPage, tierOfPage } from "./grammar.js";
import { selfChecks } from "./selfChecks.js";
import { t } from "./strings.js";

const FILTERS: readonly { id: GrammarFilter; label: string }[] = [
  { id: "all", label: t.all },
  { id: "G", label: t.basis },
  { id: "B2", label: "B2" },
  { id: "C1", label: "C1" },
];

function PageLevel({ page }: { page: Pick<GrammarPage, "level" | "basis"> }) {
  if (tierOfPage(page) === "G")
    return (
      <span className="inline-flex items-center rounded-full bg-surface-2 px-2 py-0.5 font-bold text-ink-2 text-xs leading-none">
        <span className="sr-only">Niveau </span>
        {t.basis}
      </span>
    );
  return <LevelBadge level={page.level} />;
}

function Loading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <output className="sr-only">{t.loading}</output>
      <SkeletonText lines={6} />
    </div>
  );
}

export function GrammarListPage() {
  const chunk = useChunk("grammar");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<GrammarFilter>("all");
  const groups = chunk.status === "ready" ? filterPages(chunk.data, query, filter) : [];

  return (
    <ListPage
      title={t.title}
      lead={t.lead}
      toolbar={
        <>
          <SearchField
            aria-label={t.search}
            placeholder={t.searchPlaceholder}
            value={query}
            onChange={setQuery}
            className="min-w-0 flex-1 basis-60"
          />
          <SegmentedControl aria-label={t.filter} options={FILTERS} value={filter} onChange={setFilter} />
        </>
      }
    >
      {chunk.status === "loading" && <Loading />}
      {chunk.status === "error" && (
        <EmptyState title={t.loadFailed} action={<Button onPress={chunk.retry}>{t.retry}</Button>} />
      )}
      {chunk.status === "ready" && groups.length === 0 && (
        <EmptyState title={t.nothingFound(query)} description={t.nothingFoundHint} />
      )}
      {groups.map(({ group, pages }) => (
        <section key={group.id} aria-labelledby={`gr-${group.id}`} className="flex flex-col gap-3">
          <h2 id={`gr-${group.id}`} className="type-heading flex items-center gap-2">
            <SectionIcon section="ueben" />
            {group.title}
          </h2>
          <List>
            {pages.map((p) => (
              <ListItem
                key={p.id}
                href={`/grammatik/${p.id}`}
                title={p.title}
                subtitle={htmlToText(p.short)}
                trailing={<PageLevel page={p} />}
              />
            ))}
          </List>
        </section>
      ))}
    </ListPage>
  );
}

export function GrammarRefPage() {
  const { refId = "" } = useParams({ strict: false }) as { refId?: string };
  const chunk = useChunk("grammar");
  const topics = useChunk("topics");
  if (chunk.status !== "ready") {
    return (
      <ListPage title={t.title} back={{ href: "/grammatik", label: t.allRules }}>
        {chunk.status === "loading" ? (
          <Loading />
        ) : (
          <EmptyState title={t.loadFailed} action={<Button onPress={chunk.retry}>{t.retry}</Button>} />
        )}
      </ListPage>
    );
  }
  const found = findPage(chunk.data, refId);
  if (!found) {
    return (
      <ListPage title={t.notFound} back={{ href: "/grammatik", label: t.allRules }}>
        <EmptyState title={t.notFound} action={<Link href="/grammatik">{t.allRules}</Link>} />
      </ListPage>
    );
  }
  const { page, groupTitle } = found;
  const titleOf = (id: string) =>
    topics.status === "ready" ? topics.data.topics.find((x) => x.id === id)?.title : undefined;
  const practice = (page.topicIds ?? []).filter((id) => topics.status !== "ready" || !!titleOf(id));
  const chapters = courseChapters(page.bookChapter);
  const check = selfChecks[page.id];

  return (
    <ReaderLayout
      title={page.title}
      back={{ href: "/grammatik", label: t.allRules }}
      meta={
        <>
          <PageLevel page={page} />
          <span>{groupTitle}</span>
        </>
      }
      lead={<GrammarHtml inline html={page.short} />}
      footer={
        chapters.length > 0 && (
          <p>
            {t.inCourse}:{" "}
            {chapters.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ", "}
                <Link href={`/kurs/${c.id}`}>{c.label}</Link>
              </span>
            ))}
          </p>
        )
      }
      asideLabel={t.practice}
      aside={
        practice.length > 0 && (
          <Card tone="inset">
            <h2 className="type-subheading">{t.practice}</h2>
            <div className="flex flex-wrap gap-2">
              {practice.map((id, i) => (
                <ButtonLink key={id} href={`/ueben/${id}`} variant={i === 0 ? "primary" : "raised"}>
                  {practice.length > 1 ? t.practiceTopic(titleOf(id) ?? id) : t.practiceOne}
                </ButtonLink>
              ))}
            </div>
          </Card>
        )
      }
    >
      {page.examples && page.examples.length > 0 && (
        <ul aria-label={t.examples} className="flex flex-col gap-1 rounded-lg bg-ueben-soft p-5">
          {page.examples.map((x) => (
            <li key={x}>
              <GrammarHtml inline html={x} />
            </li>
          ))}
        </ul>
      )}
      {check && (
        <section key={page.id} className="flex flex-col gap-2 rounded-lg bg-ueben-soft p-5">
          <h2 className="type-subheading">{t.selfCheck}</h2>
          <p>{check.prompt}</p>
          <details>
            <summary className="min-h-touch cursor-pointer rounded-sm py-3 font-semibold text-sm">{t.solution}</summary>
            <p className="font-semibold">{check.solution}</p>
            <p className="mt-2">{check.explanation}</p>
          </details>
        </section>
      )}
      <GrammarHtml html={page.bodyHtml} />
    </ReaderLayout>
  );
}
