// Üben hub (legacy `renderHub`): Gemischt, Wiederholen (due items), Prüfung, the weakest topics, a level filter and
// every topic by category with its mastery.

import { clockAt, masteryLabel, weakTopics } from "@dt/engine/light";
import { Button, EmptyState, ListPage, Meter, SearchField, SegmentedControl, SkeletonText, cx } from "@dt/ui";
import { ChevronRight, GraduationCap, RotateCcw, Shuffle } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link as AriaLink } from "react-aria-components";
import type { HubTier, Practice, TopicEntry } from "./data/practice.js";
import { usePractice } from "./data/usePractice.js";
import { tierName } from "./labels.js";
import { t } from "./strings.js";

type Filter = "all" | HubTier;
const FILTERS: readonly { id: Filter; label: string }[] = [
  { id: "all", label: t.levels.all },
  { id: "G", label: t.levels.G },
  { id: "B2", label: t.levels.B2 },
  { id: "C1", label: t.levels.C1 },
];

export function HubPage() {
  const p = usePractice();
  if (p.status === "ready") return <Hub practice={p.practice} />;
  return (
    <ListPage title={t.hubTitle}>
      {p.status === "loading" ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <output className="sr-only">{t.loading}</output>
          <SkeletonText lines={5} />
        </div>
      ) : (
        <EmptyState title={t.loadFailed} action={<Button onPress={p.retry}>{t.retry}</Button>} />
      )}
    </ListPage>
  );
}

/**
 * A start block: the primary one in the brand hue (Gemischt), the others on the surface with their icon in the Üben
 * hue; a figure when there is one.
 */
function ActionLink({
  href,
  title,
  sub,
  figure,
  icon,
  primary,
  className,
}: {
  href: string;
  title: string;
  sub: string;
  figure?: ReactNode;
  /** A lucide icon element, drawn in the Üben hue (white on the primary block); a figure takes its place. */
  icon?: ReactNode;
  primary?: boolean;
  className?: string;
}) {
  return (
    <AriaLink
      href={href}
      className={cx(
        "flex min-h-touch items-center gap-4 px-4 py-4 text-ink transition-[filter,background-color] duration-fast data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2",
        primary
          ? "rounded-lg bg-ink text-on-ink data-hovered:opacity-90"
          : "rounded-lg bg-surface data-hovered:bg-surface-2",
        className,
      )}
    >
      {icon && !figure && (
        <span
          aria-hidden="true"
          className={cx(
            "grid size-11 shrink-0 place-items-center rounded-md [&_svg]:size-6",
            primary ? "bg-on-ink/10" : "bg-surface-2",
          )}
        >
          {icon}
        </span>
      )}
      {figure}
      <span className="flex min-w-0 flex-1 flex-col">
        <strong className="font-semibold">{title}</strong>
        <span className={primary ? "text-sm" : "text-ink-2 text-sm"}>{sub}</span>
      </span>
      <span
        aria-hidden="true"
        className={cx("grid size-6 shrink-0 place-items-center [&_svg]:size-5", !primary && "text-ink-3")}
      >
        <ChevronRight />
      </span>
    </AriaLink>
  );
}

/** Mastery as data: a thin meter in the Üben hue at its true ratio and the percent in tabular figures; "neu" before 5 answers. */
function Mastery({ practice, topicId }: { practice: Practice; topicId: string }) {
  const engine = practice.engine();
  const m = masteryLabel(practice.state(), engine.topics, topicId);
  const n = practice.state().ratings[topicId]?.n ?? 0;
  return (
    <span
      className="flex w-20 shrink-0 flex-col items-end gap-1.5"
      title={m.isNew ? undefined : t.masteryLong(m.percent, n)}
    >
      <span className={cx("text-sm tabular-nums", m.isNew ? "text-ink-2" : "font-semibold text-ink")}>
        {!m.isNew && <span className="sr-only">Sicherheit </span>}
        {m.isNew ? t.isNew : t.masteryShort(m.percent)}
      </span>
      {!m.isNew && <Meter value={m.percent} className="w-full" />}
    </span>
  );
}

function TopicRow({ topic, practice }: { topic: TopicEntry; practice: Practice }) {
  return (
    <li className="min-w-0">
      <AriaLink
        href={`/ueben/${topic.id}`}
        className="flex min-h-16 items-center gap-4 rounded-md px-3 py-2.5 transition-colors duration-fast data-hovered:bg-surface-2 data-pressed:bg-surface-3 data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-semibold leading-snug">{topic.title}</span>
          <span className="line-clamp-2 text-ink-2 text-sm">
            <span className="sr-only">Niveau </span>
            {topic.basis ? tierName("G") : topic.level} · {topic.subtitle}
          </span>
        </span>
        <Mastery practice={practice} topicId={topic.id} />
      </AriaLink>
    </li>
  );
}

/** Topic rows on one panel; two columns from 1024 px when there are at least two rows (no orphan half). */
function TopicList({ children, count }: { children: ReactNode; count: number }) {
  return (
    <ul className={cx("grid grid-cols-1 gap-x-4 rounded-lg bg-surface shadow-card p-2", count > 1 && "lg:grid-cols-2")}>
      {children}
    </ul>
  );
}

function SectionHead({ id, title, sub }: { id: string; title: string; sub: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 id={id} className="type-heading">
        {title}
      </h2>
      <span className="text-ink-2 text-sm">{sub}</span>
    </div>
  );
}

function searchKey(value: string) {
  return value
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .replaceAll("-", "");
}

function Hub({ practice }: { practice: Practice }) {
  const settings = practice.settings();
  const engine = practice.engine();
  const state = practice.state();
  const tier = settings.hubTier;
  const visible = engine.topics.visible(tier).map((x) => practice.topic(x.id) as TopicEntry);
  const [query, setQuery] = useState("");
  const terms = searchKey(query).split(/\s+/).filter(Boolean);
  const matches = terms.length
    ? visible.filter((topic) => {
        const category = practice.categories.find((c) => c.id === topic.category);
        const key = searchKey(`${category?.title ?? ""} ${topic.title} ${topic.subtitle}`);
        return terms.every((term) => key.includes(term));
      })
    : visible;
  const levelName = tier ? tierName(tier) : "";
  const due = engine.dueCount(state, clockAt(Date.now()));
  const weak = weakTopics(state, engine.topics).map((id) => practice.topic(id) as TopicEntry);
  const practised = (ts: readonly TopicEntry[]) => ts.filter((x) => (state.ratings[x.id]?.n ?? 0) > 0).length;

  return (
    <ListPage
      title={t.hubTitle}
      lead={t.hubLead(visible.length, levelName, practised(visible))}
      width="wide"
      toolbar={
        <SegmentedControl
          aria-label={t.levelFilter}
          options={FILTERS}
          value={tier ?? "all"}
          onChange={(v) => void practice.updateSettings({ hubTier: v === "all" ? null : v })}
        />
      }
    >
      {!practice.storage.persistent && <output className="block rounded-md bg-hl-soft p-3 text-sm">{t.notKept}</output>}
      <div className="grid gap-2 md:grid-cols-12">
        <ActionLink
          primary
          href="/ueben/mix"
          title={t.mixTitle(levelName)}
          sub={t.mixSub(levelName)}
          icon={<Shuffle />}
          className="md:col-span-6"
        />
        {due > 0 && (
          <ActionLink
            href="/ueben/review"
            title={t.review}
            sub={t.reviewSub(due)}
            icon={<RotateCcw />}
            figure={
              <span aria-hidden="true" className="type-figure-sm">
                {due}
              </span>
            }
            className="md:col-span-3"
          />
        )}
        <ActionLink
          href="/pruefung"
          title={t.exam}
          sub={t.examSub}
          icon={<GraduationCap />}
          className={due > 0 ? "md:col-span-3" : "md:col-span-6"}
        />
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
        <SearchField
          aria-label={t.searchTopics}
          placeholder={t.searchTopics}
          value={query}
          onChange={setQuery}
          className="md:w-96 md:shrink-0"
        />
        <output className="text-sm text-ink-2">{terms.length > 0 && t.searchResults(matches.length, levelName)}</output>
      </div>
      {terms.length === 0 && weak.length > 0 && (
        <section aria-labelledby="hub-weak" className="flex flex-col gap-3">
          <SectionHead id="hub-weak" title={t.weak} sub={t.weakSub} />
          <TopicList count={weak.length}>
            {weak.map((topic) => (
              <TopicRow key={topic.id} topic={topic} practice={practice} />
            ))}
          </TopicList>
        </section>
      )}
      {practice.categories.map((c) => {
        const ts = matches.filter((x) => x.category === c.id);
        if (!ts.length) return null;
        return (
          <section key={c.id} aria-labelledby={`hub-${c.id}`} className="flex flex-col gap-3">
            <SectionHead id={`hub-${c.id}`} title={c.title} sub={t.categorySummary(ts.length, practised(ts))} />
            <TopicList count={ts.length}>
              {ts.map((topic) => (
                <TopicRow key={topic.id} topic={topic} practice={practice} />
              ))}
            </TopicList>
          </section>
        );
      })}
    </ListPage>
  );
}
