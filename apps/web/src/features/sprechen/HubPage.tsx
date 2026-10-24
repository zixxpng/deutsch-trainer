// Sprechen hub: scenarios (level, area, search), free conversation (question of the day and topics) and exam
// speaking parts. A row opens the start dialog; the session runs at /sprechen/$scenarioId.

import type { Difficulty } from "@dt/ai";
import type { Level, Scenario } from "@dt/core";
import {
  Button,
  Chip,
  ChipGroup,
  Emoji,
  EmojiWell,
  EmptyState,
  LevelBadge,
  Link,
  ListPage,
  SearchField,
  SegmentedControl,
  SkeletonText,
  cx,
  sectionScope,
} from "@dt/ui";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot, WifiOff } from "lucide-react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { SectionIcon } from "../../app/SectionIcon.js";
import { reportBadge } from "../../app/badges.js";
import { DESKTOP_QUERY, useMediaQuery } from "../../app/useMediaQuery.js";
import { getAIClient } from "../../platform/index.js";
import { useChunk } from "../ueben/data/useChunk.js";
import { PartnerAvatar, RegisterTag, sceneEmoji } from "./components/Persona.js";
import {
  type AIInfo,
  ScenarioBriefing,
  ScenarioStartDialog,
  type StartOptions,
} from "./components/ScenarioStartDialog.js";
import { DAILY_TOPIC, FREE_PREFIX, briefingPhrases, dailyQuestionFor, freeTalkScenario } from "./data/extras.js";
import { type ScenariosData, useScenarios } from "./data/useScenarios.js";
import type { CoachingMode } from "./session/useRoleplay.js";
import { FREE_TOPICS, t } from "./strings.js";

type Tab = "scenarios" | "free" | "exam";
type LevelFilter = "all" | Level;
type GroupFilter = keyof typeof t.groups;

const LEVELS: readonly Level[] = ["A1", "A2", "B1", "B2", "C1"];
const TABS: readonly { id: Tab; label: string }[] = [
  { id: "scenarios", label: t.modes.scenarios },
  { id: "free", label: t.modes.free },
  { id: "exam", label: t.modes.exam },
];
const LEVEL_TABS: readonly { id: LevelFilter; label: string }[] = [
  { id: "all", label: t.levelAll },
  ...LEVELS.map((l) => ({ id: l, label: l })),
];
const GROUPS = Object.keys(t.groups) as GroupFilter[];
const NO_AI: AIInfo = { configured: false, providerLabel: "", recommended: "session", local: false };

/** The active provider for the hub's status line and the start dialog (no network: settings only). */
function useAIInfo(): AIInfo {
  const [info, setInfo] = useState<AIInfo>(NO_AI);
  useEffect(() => {
    let live = true;
    Promise.all([getAIClient(), import("@dt/ai")])
      .then(([client, ai]) => {
        if (!live || !client.configured()) return;
        const id = client.provider()?.id;
        const preset = id ? ai.presetOf({ id }) : undefined;
        setInfo({
          configured: true,
          providerId: id,
          providerLabel: id === "gemini" ? "Gemini" : (preset?.label ?? ""),
          recommended: ai.getRecommendedCoachingMode(id),
          local: preset?.local ?? false,
        });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return info;
}

/** Which scenarios have a scripted offline dialogue (the registry loads with @dt/ai, after first paint). */
function useScripted(): (id: string) => boolean {
  const [has, setHas] = useState<(id: string) => boolean>(() => () => false);
  useEffect(() => {
    let live = true;
    import("@dt/ai").then((ai) => live && setHas(() => ai.hasScriptedDialogue));
    return () => {
      live = false;
    };
  }, []);
  return has;
}

export function HubPage() {
  const data = useScenarios();
  if (data.status === "ready") return <Hub data={data.data} />;
  return (
    <ListPage title={t.hubTitle} lead={t.hubLead} emoji={<EmojiWell name="speech" tone="sprechen" size="lg" />}>
      {data.status === "loading" ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <output className="sr-only">{t.loading}</output>
          <SkeletonText lines={6} />
        </div>
      ) : (
        <EmptyState title={t.loadFailed} action={<Button onPress={data.retry}>{t.retry}</Button>} />
      )}
    </ListPage>
  );
}

function Hub({ data }: { data: ScenariosData }) {
  const navigate = useNavigate();
  const ai = useAIInfo();
  const hasScript = useScripted();
  const [tab, setTab] = useState<Tab>("scenarios");
  const [level, setLevel] = useState<LevelFilter>("all");
  const [group, setGroup] = useState<GroupFilter>("all");
  const [query, setQuery] = useState("");
  const [freeLevel, setFreeLevel] = useState<Level>("B1");
  const [selected, setSelected] = useState<Scenario | null>(null);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const [focusId, setFocusId] = useState<string | null>(null);
  const sceneCount = data.scenarios.filter((s) => s.group !== "pruefung" && s.id !== "g-frei").length;
  useEffect(() => reportBadge("sprechen", String(sceneCount)), [sceneCount]);
  // The phrases for the briefing load with the first opened scenario, not with the hub.
  const [wantsPhrases, setWantsPhrases] = useState(false);
  const redemittel = useChunk(wantsPhrases ? "redemittel" : null);
  useEffect(() => {
    if (selected) setWantsPhrases(true);
  }, [selected]);
  const daily = dailyQuestionFor(data.dailyQuestions);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.scenarios.filter((s) => {
      if (tab === "exam" ? s.group !== "pruefung" : s.group === "pruefung" || s.id === "g-frei") return false;
      if (level !== "all" && s.level !== level) return false;
      if (tab === "scenarios" && group !== "all" && s.group !== group) return false;
      if (!q) return true;
      return [s.title, s.situation, s.persona?.name ?? "", s.persona?.role ?? ""].some((x) =>
        x.toLowerCase().includes(q),
      );
    });
  }, [data.scenarios, tab, level, group, query]);

  const focused = list.find((s) => s.id === focusId) ?? list[0] ?? null;
  const [wantsPhrasesPanel, setWantsPhrasesPanel] = useState(false);
  useEffect(() => {
    if (desktop && focused) setWantsPhrasesPanel(true);
  }, [desktop, focused]);
  const panelPhrases = useChunk(wantsPhrasesPanel ? "redemittel" : null);
  const open = (s: Scenario) => (desktop ? setFocusId(s.id) : setSelected(s));

  const startScenario = (sc: Scenario, opts: StartOptions) => {
    const id = sc.id;
    setSelected(null);
    void navigate({
      to: "/sprechen/$scenarioId",
      params: { scenarioId: id },
      search: {
        diff: opts.difficulty,
        mode: opts.coaching,
        ...(id.startsWith(FREE_PREFIX) ? { level: sc.level } : {}),
      },
    });
  };

  const start = (opts: StartOptions) => {
    if (!selected) return;
    const id = selected.id;
    setSelected(null);
    void navigate({
      to: "/sprechen/$scenarioId",
      params: { scenarioId: id },
      search: {
        diff: opts.difficulty,
        mode: opts.coaching,
        ...(id.startsWith(FREE_PREFIX) ? { level: selected.level } : {}),
      },
    });
  };

  const openFree = (topicId: string) => {
    const s = freeTalkScenario(topicId, freeLevel, daily);
    if (s) setSelected(s);
  };

  const resetFilters = () => {
    setLevel("all");
    setGroup("all");
    setQuery("");
  };

  return (
    <div {...sectionScope("sprechen")}>
      <ListPage
        title={t.hubTitle}
        lead={t.hubLead}
        emoji={<EmojiWell name="speech" tone="sprechen" size="lg" />}
        width="wide"
        toolbar={<SegmentedControl aria-label={t.modeLabel} options={TABS} value={tab} onChange={setTab} />}
      >
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2 text-sm">
          {ai.configured ? (
            <>
              <Bot aria-hidden="true" className="size-4 text-sprechen" />
              {t.aiOn(ai.providerLabel, false)}
            </>
          ) : (
            <>
              <WifiOff aria-hidden="true" className="size-4 text-sprechen" />
              {t.aiOff}
              <Link href="/profil/ki">{t.aiSetup}</Link>
            </>
          )}
        </p>

        {tab === "free" ? (
          <FreeTalk dailyQuestion={daily?.question} level={freeLevel} onLevel={setFreeLevel} onOpen={openFree} />
        ) : (
          <div className="flex flex-col gap-4">
            {tab === "scenarios" && daily && (
              <DailyHero question={daily.question} onStart={() => openFree(DAILY_TOPIC)} />
            )}
            {tab === "exam" && <p className="text-ink-2">{t.examLead}</p>}
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <SegmentedControl aria-label={t.levelLabel} options={LEVEL_TABS} value={level} onChange={setLevel} />
              <SearchField
                aria-label={t.searchLabel}
                placeholder={t.searchPlaceholder}
                value={query}
                onChange={setQuery}
                className="md:w-72"
              />
            </div>
            {tab === "scenarios" && (
              <ChipGroup
                aria-label={t.groupLabel}
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={[group]}
                onSelectionChange={(keys) => {
                  const [k] = keys;
                  if (k) setGroup(k as GroupFilter);
                }}
              >
                {GROUPS.map((g) => (
                  <Chip key={g} id={g}>
                    {t.groups[g]}
                  </Chip>
                ))}
              </ChipGroup>
            )}
            <output className="text-ink-2 text-sm">{t.count(list.length)}</output>
            {list.length === 0 ? (
              <EmptyState
                title={t.noResults}
                description={t.noResultsHint}
                action={
                  <Button variant="secondary" onPress={resetFilters}>
                    {t.resetFilters}
                  </Button>
                }
              />
            ) : desktop ? (
              <div className="grid grid-cols-[minmax(0,24rem)_minmax(0,1fr)] items-start gap-5">
                <ScenarioList
                  list={list}
                  focusedId={focused?.id ?? null}
                  hasScript={hasScript}
                  onFocus={(s) => setFocusId(s.id)}
                />
                {focused && (
                  <ScenarioPanel
                    key={focused.id}
                    scenario={focused}
                    ai={ai}
                    hasScript={hasScript(focused.id)}
                    phrases={briefingPhrases(focused, panelPhrases.status === "ready" ? panelPhrases.data : null)}
                    onStart={(opts) => startScenario(focused, opts)}
                  />
                )}
              </div>
            ) : (
              <ul className="stagger grid grid-cols-1 gap-3">
                {list.map((s) => (
                  <ScenarioRow key={s.id} scenario={s} scripted={hasScript(s.id)} onOpen={() => open(s)} />
                ))}
              </ul>
            )}
          </div>
        )}
      </ListPage>

      <ScenarioStartDialog
        scenario={selected}
        ai={ai}
        hasScript={selected ? hasScript(selected.id) : false}
        phrases={selected ? briefingPhrases(selected, redemittel.status === "ready" ? redemittel.data : null) : []}
        onClose={() => setSelected(null)}
        onStart={start}
      />
    </div>
  );
}

function ScenarioRow({ scenario, scripted, onOpen }: { scenario: Scenario; scripted: boolean; onOpen: () => void }) {
  const p = scenario.persona;
  return (
    <li className="flex min-w-0">
      <button
        type="button"
        onClick={onOpen}
        className={cx(
          "lift flex min-h-touch w-full items-center gap-4 rounded-lg bg-surface p-4 text-left shadow-card",
          "focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
        )}
      >
        <PartnerAvatar scenario={scenario} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-semibold leading-snug">{scenario.title}</span>
          <span className="line-clamp-2 text-ink-2 text-sm">{p ? `${p.name}, ${p.role}` : scenario.learnerRole}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2 text-sm">
            <LevelBadge level={scenario.level} />
            {p && <RegisterTag register={p.register} />}
            <span>{t.goalsCount(scenario.goals.length)}</span>
            {scripted && (
              <span className="flex items-center gap-1">
                <WifiOff aria-hidden="true" className="size-4 text-sprechen" />
                {t.scriptedTag}
              </span>
            )}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-ink"
        >
          <ArrowRight className="size-5" />
        </span>
      </button>
    </li>
  );
}

/** The question of the day as the hub's one feature panel: the quickest way into a conversation. */
function DailyHero({ question, onStart }: { question: string; onStart: () => void }) {
  return (
    <section
      aria-labelledby="sprechen-daily"
      className="flex flex-col gap-4 rounded-xl bg-feature p-6 md:flex-row md:items-center md:gap-6 md:p-7"
    >
      <SectionIcon section="sprechen" well="surface" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h2 id="sprechen-daily" className="font-semibold text-ink-2 text-sm">
          {t.dailyTitle}
        </h2>
        <p className="font-serif text-xl leading-snug" lang="de">
          {question}
        </p>
        <p className="text-ink-2 text-sm">{t.dailyHint}</p>
      </div>
      <Button onPress={onStart} className="self-start md:self-center">
        {t.dailyStart}
      </Button>
    </section>
  );
}

function FreeTalk({
  dailyQuestion,
  level,
  onLevel,
  onOpen,
}: {
  dailyQuestion: string | undefined;
  level: Level;
  onLevel: (l: Level) => void;
  onOpen: (topicId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span id="free-level" className="font-semibold text-sm">
          {t.freeLevel}
        </span>
        <SegmentedControl
          aria-labelledby="free-level"
          options={LEVELS.map((l) => ({ id: l, label: l }))}
          value={level}
          onChange={onLevel}
        />
      </div>

      {dailyQuestion && <DailyHero question={dailyQuestion} onStart={() => onOpen(DAILY_TOPIC)} />}

      <section aria-labelledby="free-topics" className="flex flex-col gap-3">
        <h2 id="free-topics" className="type-heading">
          {t.topicsTitle}
        </h2>
        <ul className="grid grid-cols-1 gap-x-4 rounded-lg bg-surface p-2 shadow-card md:grid-cols-2">
          {FREE_TOPICS.map((topic) => (
            <li key={topic.id}>
              <button
                type="button"
                onClick={() => onOpen(topic.id)}
                className={cx(
                  "flex min-h-16 w-full items-center gap-4 rounded-md px-3 py-3 text-left transition-colors duration-fast",
                  "hover:bg-surface-2 active:bg-surface-3 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-semibold">{topic.title}</span>
                  <span className="text-ink-2 text-sm">{topic.description}</span>
                </span>
                <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-ink-3" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** The scenarios as a compact list beside the panel (desktop): ↑ and ↓ move through it, the focused row is marked. */
function ScenarioList({
  list,
  focusedId,
  hasScript,
  onFocus,
}: {
  list: readonly Scenario[];
  focusedId: string | null;
  hasScript: (id: string) => boolean;
  onFocus: (s: Scenario) => void;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const i = list.findIndex((s) => s.id === focusedId);
    const next = list[Math.min(list.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))];
    if (!next) return;
    onFocus(next);
    ref.current?.querySelector<HTMLButtonElement>(`[data-id="${CSS.escape(next.id)}"]`)?.focus();
  };
  return (
    <div className="sticky top-6 flex max-h-[calc(100dvh-3rem)] flex-col gap-2">
      <p className="text-ink-2 text-xs">{t.panelKeys}</p>
      <ul
        ref={ref}
        aria-label={t.listLabel}
        className="flex flex-col gap-1.5 overflow-y-auto rounded-xl bg-surface p-2 shadow-card [scrollbar-width:thin]"
      >
        {list.map((s) => {
          const here = s.id === focusedId;
          const p = s.persona;
          return (
            <li key={s.id}>
              <button
                type="button"
                data-id={s.id}
                aria-current={here ? "true" : undefined}
                onClick={() => onFocus(s)}
                onKeyDown={onKey}
                className={cx(
                  "flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-[background-color,transform] duration-fast",
                  "focus-visible:outline-2 focus-visible:outline-focus focus-visible:-outline-offset-2 active:scale-[0.99]",
                  here ? "bg-sprechen-soft" : "hover:bg-surface-2",
                )}
              >
                <PartnerAvatar scenario={s} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cx("truncate font-semibold", here && "text-ink")}>{s.title}</span>
                  <span className="truncate text-ink-2 text-sm">{p ? `${p.name}, ${p.role}` : s.learnerRole}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <LevelBadge level={s.level} />
                  <span aria-hidden="true" className="flex gap-1">
                    {s.goals.slice(0, 4).map((g) => (
                      <span
                        key={g.id}
                        className={cx("size-1.5 rounded-full", here ? "bg-sprechen" : "bg-line-strong/50")}
                      />
                    ))}
                  </span>
                  {hasScript(s.id) && <span className="sr-only">{t.scriptedTag}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The focused scenario beside the list: who you meet, how it starts, your goals and phrases, and the start. */
function ScenarioPanel({
  scenario,
  ai,
  hasScript,
  phrases,
  onStart,
}: {
  scenario: Scenario;
  ai: AIInfo;
  hasScript: boolean;
  phrases: readonly string[];
  onStart: (opts: StartOptions) => void;
}) {
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [coaching, setCoaching] = useState<CoachingMode>(ai.recommended);
  useEffect(() => setCoaching(ai.recommended), [ai.recommended]);
  const p = scenario.persona;
  return (
    <section
      aria-label={t.panelLabel}
      className="sticky top-6 flex flex-col overflow-hidden rounded-xl bg-surface shadow-card motion-safe:animate-rise-in"
    >
      <div className="bg-hero flex flex-col gap-4 p-6">
        <div className="flex items-start gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-on-hero/10">
            <Emoji name={sceneEmoji(scenario)} size="lg" className="motion-safe:animate-pop" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="type-heading text-on-hero">{scenario.title}</h2>
            <p className="text-on-hero-2 text-sm">{p ? `${p.name}, ${p.role}` : scenario.learnerRole}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2">
              <LevelBadge level={scenario.level} />
              {p && <RegisterTag register={p.register} />}
            </p>
          </div>
        </div>
        <p className="text-on-hero-2">{scenario.situation}</p>
      </div>
      <div className="flex flex-col gap-5 p-6">
        {p?.opening && (
          <figure className="flex flex-col gap-1.5">
            <figcaption className="flex items-center gap-2 text-ink-2 text-sm">
              <Emoji name={sceneEmoji(scenario)} size="xs" />
              {t.panelOpening}
            </figcaption>
            <blockquote
              lang="de"
              className="max-w-[44ch] rounded-lg rounded-tl-xs bg-surface-2 px-4 py-3 font-serif text-lg leading-snug"
            >
              {p.opening}
            </blockquote>
          </figure>
        )}
        <ScenarioBriefing
          scenario={scenario}
          ai={ai}
          hasScript={hasScript}
          phrases={phrases}
          difficulty={difficulty}
          onDifficulty={setDifficulty}
          coaching={coaching}
          onCoaching={setCoaching}
          hidePartner
          phrasesOpen
        />
        <Button size="lg" onPress={() => onStart({ difficulty, coaching })} className="self-start">
          {t.start}
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}
