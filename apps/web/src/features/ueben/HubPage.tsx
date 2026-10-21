// Üben hub (legacy `renderHub`): Gemischt, Wiederholen (due items), Prüfung, the weakest topics, a level filter and
// every topic by category with its mastery.

import { clockAt, masteryLabel, weakTopics } from "@dt/engine/light";
import { Button, EmptyState, ListPage, SegmentedControl, SkeletonText, cx } from "@dt/ui";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link as AriaLink } from "react-aria-components";
import type { HubTier, Practice, TopicEntry } from "./data/practice.js";
import { usePractice } from "./data/usePractice.js";
import { TopicLevel, tierName } from "./labels.js";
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

/** A large link with a title and a line under it (legacy `mixbtn`). */
function ActionLink({ href, title, sub, primary }: { href: string; title: string; sub: string; primary?: boolean }) {
  return (
    <AriaLink
      href={href}
      className={cx(
        "flex min-h-touch items-center gap-3 rounded-lg px-4 py-3.5 transition-colors duration-fast data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2",
        primary ? "bg-ink text-on-ink data-hovered:bg-ink/85" : "bg-surface text-ink data-hovered:bg-surface-2",
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <strong className="font-semibold">{title}</strong>
        <span className={cx("text-sm", primary ? "opacity-85" : "text-ink-2")}>{sub}</span>
      </span>
      <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
    </AriaLink>
  );
}

function Mastery({ practice, topicId }: { practice: Practice; topicId: string }) {
  const engine = practice.engine();
  const m = masteryLabel(practice.state(), engine.topics, topicId);
  if (m.isNew) return <span className="text-ink-2 text-sm">{t.isNew}</span>;
  const n = practice.state().ratings[topicId]?.n ?? 0;
  return (
    <span className="flex items-center gap-2 text-sm" title={t.masteryLong(m.percent, n)}>
      <span aria-hidden="true" className="block h-1.5 w-12 overflow-hidden rounded-full bg-surface-3">
        <span className="block h-full rounded-full bg-ink" style={{ width: `${m.percent}%` }} />
      </span>
      <span>
        <span className="sr-only">Sicherheit </span>
        {t.masteryShort(m.percent)}
      </span>
    </span>
  );
}

function TopicTile({ topic, practice }: { topic: TopicEntry; practice: Practice }) {
  return (
    <li className="min-w-0">
      <AriaLink
        href={`/ueben/${topic.id}`}
        className="flex h-full min-h-touch flex-col gap-1 rounded-lg bg-surface p-4 transition-colors duration-fast data-hovered:bg-surface-2 data-pressed:bg-surface-3 data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2"
      >
        <span className="font-semibold leading-snug">{topic.title}</span>
        <span className="text-ink-2 text-sm">{topic.subtitle}</span>
        <span className="mt-auto flex items-center justify-between gap-2 pt-2">
          <TopicLevel topic={topic} />
          <Mastery practice={practice} topicId={topic.id} />
        </span>
      </AriaLink>
    </li>
  );
}

function TopicGrid({ children }: { children: ReactNode }) {
  return <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>;
}

function Hub({ practice }: { practice: Practice }) {
  const settings = practice.settings();
  const engine = practice.engine();
  const state = practice.state();
  const tier = settings.hubTier;
  const visible = engine.topics.visible(tier).map((x) => practice.topic(x.id) as TopicEntry);
  const levelName = tier ? tierName(tier) : "";
  const due = engine.dueCount(state, clockAt(Date.now()));
  const weak = weakTopics(state, engine.topics).map((id) => practice.topic(id) as TopicEntry);

  return (
    <ListPage
      title={t.hubTitle}
      lead={t.hubLead(visible.length, levelName)}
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
      <div className="grid gap-3 md:grid-cols-3">
        <ActionLink primary href="/ueben/mix" title={t.mixTitle(levelName)} sub={t.mixSub(levelName)} />
        {due > 0 && <ActionLink href="/ueben/review" title={t.review} sub={t.reviewSub(due)} />}
        <ActionLink href="/pruefung" title={t.exam} sub={t.examSub} />
      </div>
      {weak.length > 0 && (
        <section aria-labelledby="hub-weak" className="flex flex-col gap-3">
          <h2 id="hub-weak" className="type-heading">
            {t.weak} <small className="font-normal text-base text-ink-2">{t.weakSub}</small>
          </h2>
          <TopicGrid>
            {weak.map((topic) => (
              <TopicTile key={topic.id} topic={topic} practice={practice} />
            ))}
          </TopicGrid>
        </section>
      )}
      {practice.categories.map((c) => {
        const ts = visible.filter((x) => x.category === c.id);
        if (!ts.length) return null;
        return (
          <section key={c.id} aria-labelledby={`hub-${c.id}`} className="flex flex-col gap-3">
            <h2 id={`hub-${c.id}`} className="type-heading">
              {c.title} <small className="font-normal text-base text-ink-2">{t.topicsCount(ts.length)}</small>
            </h2>
            <TopicGrid>
              {ts.map((topic) => (
                <TopicTile key={topic.id} topic={topic} practice={practice} />
              ))}
            </TopicGrid>
          </section>
        );
      })}
    </ListPage>
  );
}
