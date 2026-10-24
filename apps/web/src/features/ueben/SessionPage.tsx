// A practice session (legacy `openSession`, `sessionNext`, `renderRoundSummary`): rounds of 10 chosen by the
// adaptive engine, each answer graded by @dt/grader and stored as a LearningEvent, then the round summary.
// /ueben/<topic id>, /ueben/mix (Gemischt) and /ueben/review (Wiederholen); ?sub=0,2&von=B2-3 for chapter practice.

import type { Rng } from "@dt/core";
import { type KasusSessionMode, type Pick, type Session, type Step, clockAt } from "@dt/engine/light";
import { createGrader } from "@dt/grader";
import {
  Button,
  Chip,
  ChipGroup,
  EmptyState,
  IconButton,
  Link,
  SessionLayout,
  Sheet,
  SkeletonText,
  type StepResult,
  cx,
  showToast,
  useAppChrome,
} from "@dt/ui";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { BookOpen, Mic, SlidersHorizontal } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ToggleButton } from "react-aria-components";
import { KasusSettingsSheet } from "./KasusSettingsSheet.js";
import { RoundSummaryView } from "./RoundSummary.js";
import type { Practice } from "./data/practice.js";
import { usePractice } from "./data/usePractice.js";
import { tierName } from "./labels.js";
import { ItemPlayer } from "./player/ItemPlayer.js";
import { FooterSlotContext } from "./player/common.js";
import type { GradeFn } from "./player/types.js";
import { MODE_NAME, t } from "./strings.js";

export interface SessionSearch {
  /** Generator indexes for chapter practice ("0,2"). */
  sub?: string | undefined;
  /** Chapter id the session was opened from; "Beenden" returns there. */
  von?: string | undefined;
  /** Title of the chapter practice (the grammar point). */
  titel?: string | undefined;
}

const KMODES: readonly KasusSessionMode[] = ["auto", "tap", "type", "case", "spot", "speak", "mine"];

interface Run {
  session: Session;
  step: Step<unknown>;
  rng: Rng;
  /** Changes with every item, so renderers start fresh. */
  key: number;
}

export function SessionPage() {
  const { topicId = "" } = useParams({ strict: false }) as { topicId?: string };
  const search = useSearch({ strict: false }) as SessionSearch;
  const p = usePractice();
  const exitHref = search.von ? `/kurs/${search.von}` : "/ueben";

  if (p.status !== "ready") {
    return (
      <SessionLayout title={t.hubTitle} exitHref={exitHref}>
        {p.status === "loading" ? (
          <div aria-busy="true" className="flex flex-col gap-4 rounded-lg bg-surface shadow-card p-4">
            <output className="sr-only">{t.loading}</output>
            <SkeletonText lines={4} />
          </div>
        ) : (
          <EmptyState title={t.loadFailed} action={<Button onPress={p.retry}>{t.retry}</Button>} />
        )}
      </SessionLayout>
    );
  }
  return <Session_ practice={p.practice} topicId={topicId} search={search} exitHref={exitHref} />;
}

function Session_({
  practice,
  topicId,
  search,
  exitHref,
}: {
  practice: Practice;
  topicId: string;
  search: SessionSearch;
  exitHref: string;
}) {
  const navigate = useNavigate();
  const chrome = useAppChrome();
  const settings = practice.settings();
  const kind = topicId === "mix" ? "mix" : topicId === "review" ? "review" : "topic";
  const topic = kind === "topic" ? practice.topic(topicId) : undefined;
  const sub = useMemo(
    () =>
      search.sub
        ?.split(",")
        .map(Number)
        .filter((n) => Number.isInteger(n) && n >= 0) ?? null,
    [search.sub],
  );
  const isKasus = topic?.special === "kasus";
  const speakable = kind === "topic" && !!topic && !topic.special;
  const [run, setRun] = useState<Run | null>(null);
  /** Right or wrong for each answer of the current round, in order (the header's step progress). */
  const [results, setResults] = useState<StepResult[]>([]);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [footer, setFooter] = useState<HTMLDivElement | null>(null);
  const grader = useMemo(() => createGrader(), []);
  const saving = useRef<Promise<void>>(Promise.resolve());

  const save = useCallback(
    (step: Step<unknown>, event: Parameters<Practice["commit"]>[0]) => {
      // keep writes in order; a failed write is reported once, practice goes on
      saving.current = saving.current
        .then(() => practice.commit(event, step.state as ReturnType<Practice["state"]>))
        .catch(() => {
          showToast({ title: t.saveFailed, tone: "bad" });
        });
    },
    [practice],
  );

  // Open the session once the runtime is ready (and again when the topic changes).
  // biome-ignore lint/correctness/useExhaustiveDependencies: opened once per topic and chapter subset
  useEffect(() => {
    if (kind === "topic" && !topic) return;
    const engine = practice.engine();
    const rng = practice.rng();
    const clock = clockAt(Date.now());
    const state = practice.state();
    const s = practice.settings();
    const session = engine.openSession(
      kind === "topic"
        ? {
            kind,
            topicId,
            sub: sub ?? undefined,
            kasusMode: s.kmode,
            speak: speakable && s.speak,
          }
        : { kind, hubTier: kind === "mix" ? s.hubTier : null },
      state,
      clock,
    );
    const step = engine.selectNext(session, state, rng, clock) as Step<unknown>;
    setRun({ session: step.session, step, rng, key: 0 });
    setResults([]);
    save(step, null);
    if (kind !== "review") void practice.setLast({ topicId, sub: sub ?? undefined, from: search.von });
  }, [practice, topicId, sub, search.von]);

  /** Draws the next item for a changed session (mode switch, Laut-Modus, settings). */
  const redraw = (session: Session) => {
    if (!run) return;
    const engine = practice.engine();
    const clock = clockAt(Date.now());
    const step = engine.selectNext(session, practice.state(), run.rng, clock) as Step<unknown>;
    setRun({ ...run, session: step.session, step, key: run.key + 1 });
    save(step, null);
  };

  const onDone = (pick: Pick) => (input: Parameters<ReturnType<Practice["engine"]>["answer"]>[3]) => {
    if (!run || run.step.type !== "item") return;
    const engine = practice.engine();
    const clock = clockAt(Date.now());
    const a = engine.answer(run.step.session, run.step.state as never, pick, input, clock);
    const okBefore = run.step.session.round?.ok ?? 0;
    const okAfter = a.session.round?.ok ?? okBefore;
    if (a.session.round) setResults((r) => [...r, okAfter > okBefore ? "ok" : "wrong"]);
    const step = engine.selectNext(a.session, a.state, run.rng, clock) as Step<unknown>;
    setRun({ ...run, session: step.session, step, key: run.key + 1 });
    save(step, a.event);
    window.scrollTo({ top: 0 });
  };

  const nextRound = () => {
    if (!run) return;
    const engine = practice.engine();
    const clock = clockAt(Date.now());
    const session = engine.nextRound(run.session, practice.state(), clock);
    setResults([]);
    redraw(session);
  };

  const grade =
    (level: Pick["exercise"]["level"]): GradeFn =>
    (task, answer, { mode, startedAt }) =>
      grader.grade(task, answer, { level, mode, durationMs: Date.now() - startedAt });

  if (kind === "topic" && !topic) {
    return (
      <SessionLayout title={t.hubTitle} exitHref={exitHref}>
        <EmptyState title={t.unknownTopic} action={<Link href="/ueben">{t.toHub}</Link>} />
      </SessionLayout>
    );
  }

  const tier = settings.hubTier;
  const title =
    kind === "mix"
      ? t.mixTitle(tier ? tierName(tier) : "")
      : kind === "review"
        ? t.reviewTitle
        : (search.titel ?? topic?.title ?? "");
  const round = run?.session.round;
  const progress = round
    ? {
        value: run?.step.type === "item" ? Math.min(round.n, round.size) : round.size,
        max: round.size,
        label: t.progress(Math.min(round.n + (run?.step.type === "item" ? 1 : 0), round.size), round.size),
        // the step strip only while its results match the engine's count (they always do within one visit)
        ...(results.length === round.n ? { steps: results } : {}),
        srLabel: t.progressSr(Math.min(round.n, round.size), round.size, round.ok),
      }
    : undefined;

  const ruleText = topic?.rule;
  const actions: ReactNode[] = [];
  if (ruleText)
    actions.push(<IconButton key="rule" label={t.ruleButton} icon={<BookOpen />} onPress={() => setRuleOpen(true)} />);
  if (speakable)
    actions.push(
      <ToggleButton
        key="speak"
        aria-label={t.speakToggle}
        isSelected={settings.speak}
        onChange={(on) => {
          void practice.updateSettings({ speak: on });
          if (run) redraw({ ...run.session, speak: on });
        }}
        className="grid size-touch place-items-center rounded-full text-ink transition-colors duration-fast data-hovered:bg-surface-2 data-selected:bg-brand data-selected:text-on-brand data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2 [&_svg]:size-5"
      >
        <Mic aria-hidden="true" />
      </ToggleButton>,
    );
  if (isKasus)
    actions.push(
      <IconButton
        key="set"
        label={t.kasusSettings}
        icon={<SlidersHorizontal />}
        onPress={() => setSettingsOpen(true)}
      />,
    );

  const step = run?.step;
  let body: ReactNode = (
    <div aria-busy="true" className="rounded-lg bg-surface shadow-card p-4">
      <SkeletonText lines={4} />
    </div>
  );
  if (step?.type === "item") {
    body = (
      <ItemPlayer
        key={run?.key}
        pick={step.pick}
        meta={metaFor(step.pick, run?.session as Session, practice)}
        rng={run?.rng as Rng}
        grade={grade(step.pick.exercise.level)}
        settings={settings}
        onDone={onDone(step.pick)}
      />
    );
  } else if (step?.type === "summary") {
    body = (
      <RoundSummaryView
        key={run?.key}
        summary={step.summary}
        practice={practice}
        onFinish={() => chrome.goBack(exitHref)}
        onNext={nextRound}
      />
    );
  } else if (step?.type === "empty") {
    body = (
      <EmptyState
        title={t.emptyTitle}
        description={t.emptyText}
        action={
          <Button onPress={() => void navigate({ to: "/ueben/$topicId", params: { topicId: "mix" } })}>{t.mix}</Button>
        }
      />
    );
  }

  return (
    <FooterSlotContext.Provider value={footer}>
      <SessionLayout
        title={title}
        {...(progress ? { progress } : {})}
        exitHref={exitHref}
        actions={actions.length ? <>{actions}</> : undefined}
        footer={<div ref={setFooter} className="flex flex-1 gap-2 *:flex-1 empty:hidden" />}
      >
        {!practice.storage.persistent && (
          <output className="block rounded-md bg-hl-soft p-3 text-sm">{t.notKept}</output>
        )}
        {isKasus && (
          <div className="flex flex-col gap-2">
            <ChipGroup
              selectionMode="single"
              disallowEmptySelection
              aria-label={t.kasusModes}
              selectedKeys={[settings.kmode]}
              onSelectionChange={(keys) => {
                const [k] = keys;
                if (!k || k === settings.kmode) return;
                const kmode = k as KasusSessionMode;
                void practice.updateSettings({ kmode });
                if (run) redraw({ ...run.session, kasusMode: kmode });
              }}
              className="-mx-gutter flex-nowrap overflow-x-auto px-gutter pb-1"
            >
              {KMODES.map((m) => (
                <Chip key={m} id={m}>
                  {t.kmodes[m].l}
                </Chip>
              ))}
            </ChipGroup>
            {settings.kmode === "auto" && <p className="text-ink-2 text-sm">{t.kmodes.auto.d}</p>}
          </div>
        )}
        {topic && !topic.special && (
          <p className="text-ink-2 text-sm">
            {topic.subtitle} · {levelWord(practice, topic.id)}
          </p>
        )}
        {kind !== "topic" && <p className="sr-only">{kind === "mix" ? t.mixSub("") : t.reviewTitle}</p>}
        {body}
      </SessionLayout>
      {ruleText && (
        <Sheet isOpen={ruleOpen} onOpenChange={setRuleOpen} title={t.ruleTitle}>
          <p className="max-w-reader">{ruleText}</p>
          {topic?.refId && (
            <p>
              <Link href={`/grammatik/${topic.refId}`}>{t.ruleLink}</Link>
            </p>
          )}
        </Sheet>
      )}
      {isKasus && (
        <KasusSettingsSheet
          isOpen={settingsOpen}
          onOpenChange={setSettingsOpen}
          settings={settings}
          onApply={(patch) => {
            void practice.updateSettings(patch).then(() => {
              if (run && patch.kasus) redraw({ ...run.session, kasusQueue: [] });
            });
          }}
        />
      )}
    </FooterSlotContext.Provider>
  );
}

function levelWord(practice: Practice, topicId: string): string {
  const engine = practice.engine();
  const state = practice.state();
  const n = state.ratings[topicId]?.n ?? 0;
  return t.levelWord(n < 5, Math.round(100 * engine.mastery(state, topicId)));
}

/** The line above the prompt: the topic in Gemischt and reviews, the presentation, "Wiederholung". */
function metaFor(pick: Pick, session: Session, practice: Practice): ReactNode | undefined {
  if (pick.track === "topic") {
    if (pick.mode === "pron")
      return (
        <>
          <span>Pronomen</span>
          <span>{pick.exercise.lemmaHint}</span>
        </>
      );
    if (pick.mode === "mine")
      return (
        <>
          <span>{t.mineTitle}</span>
          <span>{t.mineMeta(practice.set.rows("bank:mine", "count").length)}</span>
        </>
      );
    return undefined;
  }
  const own = session.kind === "topic" && session.topicId === pick.topicId;
  const left = [own ? "" : (practice.topic(pick.topicId)?.title ?? ""), pick.review ? t.reviewTag : ""]
    .filter(Boolean)
    .join(" · ");
  const right =
    pick.presentation === "choose" || pick.presentation === "tiles" ? "" : (MODE_NAME[pick.presentation] ?? "");
  if (!left && !right) return undefined;
  return (
    <>
      <span>{left}</span>
      <span className={cx(!right && "hidden")}>{right}</span>
    </>
  );
}
