// A role-play: chat with the partner (AI, scripted or guided), goals in the header, help at the composer, and the
// report at the end. "Nochmal üben" remounts the run, so every attempt starts clean.

import { type Difficulty, getRecommendedCoachingMode, presetOf } from "@dt/ai";
import type { GradeError, LearningEvent, Level, Scenario } from "@dt/core";
import {
  Button,
  ChatBubble,
  ChatLog,
  EmptyState,
  IconButton,
  LevelBadge,
  SessionLayout,
  Sheet,
  SkeletonText,
  UmlautBar,
  cx,
  sectionScope,
  showToast,
} from "@dt/ui";
import { useParams, useSearch } from "@tanstack/react-router";
import { ArrowUp, Bot, Check, Lightbulb, ListChecks, Square, Volume2, VolumeX, WifiOff } from "lucide-react";
import { type KeyboardEvent, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getHighVolumeClients, usePlatformReady } from "../../platform/index.js";
import { useChunk } from "../ueben/data/useChunk.js";
import { GoalList } from "./components/GoalList.js";
import { type ReportState, RoleplayReport } from "./components/RoleplayReport.js";
import { offlineHints } from "./data/extras.js";
import { useScenario } from "./data/useScenarios.js";
import { type CoachingMode, type Msg, type RoleplayAI, useRoleplay } from "./session/useRoleplay.js";
import { t } from "./strings.js";

const LEVELS: readonly Level[] = ["A1", "A2", "B1", "B2", "C1"];
const MAX_CHARS = 600;
const TRANSCRIPTS_KEY = "sprechen.transcripts";
const KEEP_TRANSCRIPTS = 20;

interface SessionSearch {
  diff?: Difficulty;
  mode?: CoachingMode;
  level?: Level;
}

interface AIState {
  ai: RoleplayAI | null;
  providerId: string | undefined;
  providerLabel: string;
  lite: boolean;
}

/** Short provider names for the session ("Gemini" rather than "Google AI Studio (Gemini)"). */
function providerName(id: string | undefined): string {
  if (!id) return "";
  if (id === "gemini") return "Gemini";
  return presetOf({ id }).label;
}

export function SessionPage() {
  const { scenarioId = "" } = useParams({ strict: false }) as { scenarioId?: string };
  const search = useSearch({ strict: false }) as SessionSearch;
  const level = search.level && LEVELS.includes(search.level) ? search.level : "B1";
  const { status, scenario, retry } = useScenario(scenarioId, level);
  const [ai, setAi] = useState<AIState | null>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    let live = true;
    getHighVolumeClients()
      .then(({ client, fallback, lite }) => {
        if (!live) return;
        const id = client.provider()?.id;
        setAi({
          ai: client.configured() ? { client, fallback } : null,
          providerId: id,
          providerLabel: providerName(id),
          lite,
        });
      })
      .catch(() => live && setAi({ ai: null, providerId: undefined, providerLabel: "", lite: false }));
    return () => {
      live = false;
    };
  }, []);

  if (status === "error") {
    return (
      <SessionLayout title={t.hubTitle} exitHref="/sprechen">
        <EmptyState title={t.loadFailed} action={<Button onPress={() => retry?.()}>{t.retry}</Button>} />
      </SessionLayout>
    );
  }
  if (status === "ready" && !scenario) {
    return (
      <SessionLayout title={t.hubTitle} exitHref="/sprechen">
        <EmptyState title={t.unknownScenario} />
      </SessionLayout>
    );
  }
  if (!scenario || !ai) {
    return (
      <SessionLayout title={scenario?.title ?? t.hubTitle} exitHref="/sprechen">
        <div aria-busy="true" className="flex flex-col gap-3">
          <output className="sr-only">{t.sessionLoading}</output>
          <SkeletonText lines={4} />
        </div>
      </SessionLayout>
    );
  }

  return (
    <RoleplaySession
      key={run}
      scenario={scenario}
      aiState={ai}
      difficulty={search.diff ?? "normal"}
      coaching={search.mode ?? getRecommendedCoachingMode(ai.providerId)}
      onRestart={() => setRun((n) => n + 1)}
    />
  );
}

/** A recurring error once in the report (the per-turn coach flags it every time). */
function uniqueCorrections(list: readonly GradeError[]): GradeError[] {
  const seen = new Set<string>();
  return list.filter((c) => {
    const key = `${c.text}→${c.suggestion ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function RoleplaySession({
  scenario,
  aiState,
  difficulty,
  coaching,
  onRestart,
}: {
  scenario: Scenario;
  aiState: AIState;
  difficulty: Difficulty;
  coaching: CoachingMode;
  onRestart: () => void;
}) {
  const platform = usePlatformReady();
  const rp = useRoleplay({ scenario, ai: aiState.ai, difficulty, coaching });
  const redemittel = useChunk("redemittel");
  const [input, setInput] = useState("");
  const [showTips, setShowTips] = useState(false);
  const [showUmlauts, setShowUmlauts] = useState(false);
  const [showGoals, setShowGoals] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [report, setReport] = useState<ReportState | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const partner = scenario.persona?.name ?? "Gegenüber";
  const total = scenario.goals.length;
  const done = scenario.goals.filter((g) => rp.goalsDone.includes(g.id)).length;
  const allDone = total > 0 && done === total;
  const lastPartnerId = [...rp.messages].reverse().find((m) => m.from === "partner")?.id;
  const streaming = rp.messages.some((m) => m.streaming);

  // Keep the newest message in view, above the sticky composer: a new message, streamed text, the typing dots, a
  // notice, or help opening under it.
  const scrollKey = `${rp.messages.length}:${rp.messages.at(-1)?.text.length ?? 0}:${rp.busy}:${rp.notice?.text ?? ""}:${showTips}:${showUmlauts}`;
  useEffect(() => {
    void scrollKey;
    const end = endRef.current;
    if (!end) return;
    const footer = end.closest("[data-session-layout]")?.lastElementChild;
    end.style.scrollMarginBottom = footer instanceof HTMLElement ? `${footer.offsetHeight + 12}px` : "";
    end.scrollIntoView({ block: "end", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [scrollKey]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  useEffect(() => {
    if (rp.usedFallback) showToast({ title: t.switchedToChosen, tone: "neutral" });
  }, [rp.usedFallback]);

  const hints = useMemo(() => {
    if (rp.aiHints.length > 0) return rp.aiHints;
    const step = Math.max(
      0,
      scenario.goals.findIndex((g) => !rp.goalsDone.includes(g.id)),
    );
    const isStart = !rp.messages.some((m) => m.from === "learner");
    return offlineHints(scenario, redemittel.status === "ready" ? redemittel.data : null, step, isStart);
  }, [rp.aiHints, rp.goalsDone, rp.messages, scenario, redemittel]);

  const speak = useCallback(
    (msg: Msg) => {
      const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
      if (!synth) {
        showToast({ title: t.noSpeech, tone: "neutral" });
        return;
      }
      synth.cancel();
      if (speakingId === msg.id) {
        setSpeakingId(null);
        return;
      }
      const u = new SpeechSynthesisUtterance(msg.text);
      u.lang = "de-DE";
      u.rate = difficulty === "einfach" || scenario.level === "A1" ? 0.85 : 0.95;
      u.onend = () => setSpeakingId(null);
      u.onerror = () => setSpeakingId(null);
      setSpeakingId(msg.id);
      synth.speak(u);
    },
    [speakingId, difficulty, scenario.level],
  );

  const submit = () => {
    const text = input.trim();
    if (!text || rp.busy) return;
    setInput("");
    setShowTips(false);
    if (textareaRef.current) textareaRef.current.style.height = "";
    void rp.send(text);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const grow = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const finish = async () => {
    rp.stop();
    window.speechSynthesis?.cancel();
    setReport({ status: "busy" });
    let corrections = rp.messages.flatMap((m) => m.corrections ?? []);
    let checked = rp.mode === "ai" && coaching === "turn" && rp.messages.some((m) => m.corrections);
    let coachFailed = false;
    if (rp.mode === "ai" && coaching === "session") {
      try {
        const res = await rp.evaluate();
        if (res) {
          corrections = res.corrections;
          checked = true;
        }
      } catch {
        coachFailed = true;
      }
    }
    setReport({ status: "ready", corrections: uniqueCorrections(corrections), checked, coachFailed });
    void save();
  };

  const save = async () => {
    if (!platform) return;
    const learnerTurns = rp.messages.filter((m) => m.from === "learner").length;
    if (learnerTurns === 0) return;
    const reached = scenario.goals.filter((g) => rp.goalsDone.includes(g.id)).length;
    const event: LearningEvent = {
      id: `rp-${Date.now()}`,
      ts: Date.now(),
      feature: "sprechen",
      skill: "sprechen",
      itemKey: scenario.id,
      level: scenario.level,
      mode: "chat",
      outcome: {
        verdict: reached === total ? "correct" : reached > 0 ? "acceptable" : "wrong",
        score: reached / Math.max(1, total),
      },
    };
    try {
      await platform.store.append(event);
      const prev = await platform.store.settings.get(TRANSCRIPTS_KEY);
      const list = Array.isArray(prev) ? prev : [];
      const entry = {
        scenarioId: scenario.id,
        title: scenario.title,
        ts: Date.now(),
        mode: rp.mode,
        goalsDone: rp.goalsDone,
        messages: rp.messages.filter((m) => m.from !== "coach").map((m) => ({ from: m.from, text: m.text })),
      };
      await platform.store.settings.set(TRANSCRIPTS_KEY, [entry, ...list].slice(0, KEEP_TRANSCRIPTS));
    } catch {
      // Saving the history is a convenience; the report is still shown.
    }
  };

  if (report) {
    return (
      <div {...sectionScope("sprechen")}>
        <SessionLayout title={scenario.title} exitHref="/sprechen">
          <RoleplayReport
            scenario={scenario}
            goalsDone={rp.goalsDone}
            report={report}
            hasAI={rp.mode === "ai"}
            transcript={rp.messages.filter((m) => m.from !== "coach")}
            partnerName={partner}
            onRestart={onRestart}
          />
        </SessionLayout>
      </div>
    );
  }

  const modeLine =
    rp.mode === "ai"
      ? t.modeAi(aiState.providerLabel, aiState.lite && !rp.usedFallback)
      : rp.mode === "scripted"
        ? t.modeScripted
        : t.modeGuided;

  return (
    <div {...sectionScope("sprechen")}>
      <SessionLayout
        title={scenario.title}
        exitHref="/sprechen"
        progress={{
          value: done,
          max: Math.max(1, total),
          label: t.goalsProgress(done, total),
        }}
        actions={
          <>
            <IconButton label={t.goalsButton} icon={<ListChecks />} onPress={() => setShowGoals(true)} />
            <Button
              variant="secondary"
              onPress={() => void finish()}
              isDisabled={!rp.messages.some((m) => m.from === "learner")}
            >
              {t.finish}
            </Button>
          </>
        }
        footer={
          <Composer
            input={input}
            setInput={setInput}
            textareaRef={textareaRef}
            partner={partner}
            busy={rp.busy}
            streaming={streaming}
            hints={hints}
            showTips={showTips}
            setShowTips={setShowTips}
            showUmlauts={showUmlauts}
            setShowUmlauts={setShowUmlauts}
            onKeyDown={onKeyDown}
            grow={grow}
            onSubmit={submit}
            onStop={rp.stop}
          />
        }
      >
        <section aria-label={t.situation} className="flex flex-col gap-2 rounded-lg bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2 text-ink-2 text-sm">
            <LevelBadge level={scenario.level} />
            <span className="flex items-center gap-1.5">
              {rp.mode === "ai" ? (
                <Bot aria-hidden="true" className="size-4 text-sprechen" />
              ) : (
                <WifiOff aria-hidden="true" className="size-4 text-sprechen" />
              )}
              {modeLine}
            </span>
          </div>
          <p className="text-ink-2">{scenario.situation}</p>
          <p className="text-sm">
            <span className="font-semibold">{t.yourRole}:</span> {scenario.learnerRole}
          </p>
        </section>

        <ChatLog label={t.conversationWith(partner)} className="py-2">
          {rp.messages.map((m) => (
            <MessageItem
              key={m.id}
              msg={m}
              partner={partner}
              speaking={speakingId === m.id}
              onSpeak={() => speak(m)}
              canSimplify={rp.mode === "ai" && m.id === lastPartnerId && !m.streaming && !rp.busy}
              simplifying={rp.simplifyingId === m.id}
              onSimplify={() => void rp.simplify(m.id)}
            />
          ))}
          {rp.busy && !streaming && !rp.simplifyingId && <ChatBubble from="partner" name={partner} isTyping />}
        </ChatLog>

        {rp.notice && (
          <div role="alert" className="flex flex-col gap-3 rounded-lg bg-hl-soft p-4">
            <p>{rp.notice.text}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="raised" onPress={() => void rp.retry()} isDisabled={rp.busy}>
                {t.retrySend}
              </Button>
              <Button variant="raised" onPress={rp.continueOffline}>
                {t.continueOffline}
              </Button>
            </div>
          </div>
        )}

        {(allDone || rp.ended) && !rp.busy && (
          <output className="flex flex-col gap-3 rounded-lg bg-sprechen-soft p-4 sm:flex-row sm:items-center">
            <span className="flex-1">{rp.ended && !allDone ? t.scriptEnd : t.allGoalsDone}</span>
            <Button onPress={() => void finish()}>{t.showReport}</Button>
          </output>
        )}
        <div ref={endRef} />
      </SessionLayout>

      <Sheet isOpen={showGoals} onOpenChange={setShowGoals} title={t.goalsButton}>
        <div className="flex flex-col gap-5">
          <p className="text-ink-2">{scenario.situation}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="font-semibold">{t.yourRole}</dt>
            <dd>{scenario.learnerRole}</dd>
            {scenario.persona && (
              <>
                <dt className="font-semibold">{t.partner}</dt>
                <dd>
                  {scenario.persona.name}, {scenario.persona.role}
                </dd>
              </>
            )}
          </dl>
          <section aria-labelledby="rp-goals" className="flex flex-col gap-2">
            <h3 id="rp-goals" className="font-semibold">
              {t.yourGoals} <span className="font-normal text-ink-2">({t.goalsProgress(done, total)})</span>
            </h3>
            <GoalList scenario={scenario} goalsDone={rp.goalsDone} />
          </section>
          <p className="text-ink-2 text-sm">{modeLine}</p>
        </div>
      </Sheet>
    </div>
  );
}

function MessageItem({
  msg,
  partner,
  speaking,
  onSpeak,
  canSimplify,
  simplifying,
  onSimplify,
}: {
  msg: Msg;
  partner: string;
  speaking: boolean;
  onSpeak: () => void;
  canSimplify: boolean;
  simplifying: boolean;
  onSimplify: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (msg.from === "coach") {
    return (
      <ChatBubble from="coach" name={t.coachName}>
        {msg.text}
      </ChatBubble>
    );
  }
  if (msg.from === "learner") {
    const n = msg.corrections?.length ?? 0;
    return (
      <ChatBubble from="learner">
        <span className="whitespace-pre-line">{msg.text}</span>
        {msg.corrections && (
          <span className="mt-2 flex flex-col gap-2 border-ink/10 border-t pt-2 font-sans text-base">
            {n === 0 ? (
              <span className="flex items-center gap-1.5 text-sm">
                <Check aria-hidden="true" className="size-4 text-ok" />
                {t.noCorrections}
              </span>
            ) : (
              <Button
                variant="ghost"
                aria-expanded={open}
                onPress={() => setOpen((v) => !v)}
                className="-mx-2 justify-start self-start px-2 text-sm"
              >
                {open ? t.hide : t.corrections(n)}
              </Button>
            )}
            {open &&
              msg.corrections.map((c) => (
                <span key={`${c.start}-${c.text}`} className="flex flex-col gap-0.5 text-sm">
                  <span>
                    <span className="text-bad line-through">{c.text}</span>
                    <span aria-hidden="true"> → </span>
                    <span className="sr-only"> richtig: </span>
                    <strong className="text-ok">{c.suggestion}</strong>
                  </span>
                  <span className="text-ink-2">{c.message}</span>
                </span>
              ))}
            {msg.natural && (
              <span className="text-sm">
                <span className="font-semibold">{t.natural}:</span> <span lang="de">„{msg.natural}“</span>
              </span>
            )}
          </span>
        )}
      </ChatBubble>
    );
  }
  return (
    <ChatBubble from="partner" name={partner}>
      {/* While a reply streams in, screen readers wait for the finished text instead of hearing every word. */}
      <span lang="de" className="whitespace-pre-line" aria-hidden={msg.streaming ? true : undefined}>
        {msg.text}
      </span>
      {!msg.streaming && (
        <span className="-mb-1.5 -ml-2.5 mt-1 flex flex-wrap items-center gap-1 font-sans">
          <IconButton
            label={speaking ? t.stopListening : t.listen}
            icon={speaking ? <VolumeX /> : <Volume2 />}
            onPress={onSpeak}
            className="text-ink-2"
          />
          {(canSimplify || simplifying) && (
            <Button variant="ghost" onPress={onSimplify} isDisabled={simplifying} className="px-2.5 text-ink-2 text-sm">
              {simplifying ? t.simplerBusy : t.simpler}
            </Button>
          )}
        </span>
      )}
    </ChatBubble>
  );
}

function Composer({
  input,
  setInput,
  textareaRef,
  partner,
  busy,
  streaming,
  hints,
  showTips,
  setShowTips,
  showUmlauts,
  setShowUmlauts,
  onKeyDown,
  grow,
  onSubmit,
  onStop,
}: {
  input: string;
  setInput: (v: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  partner: string;
  busy: boolean;
  streaming: boolean;
  hints: readonly string[];
  showTips: boolean;
  setShowTips: (v: boolean) => void;
  showUmlauts: boolean;
  setShowUmlauts: (v: boolean) => void;
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  grow: (el: HTMLTextAreaElement) => void;
  onSubmit: () => void;
  onStop: () => void;
}) {
  const pick = (hint: string) => {
    setInput(hint);
    setShowTips(false);
    const el = textareaRef.current;
    if (el) {
      el.focus();
      requestAnimationFrame(() => grow(el));
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {showTips && (
        <fieldset aria-labelledby="rp-tips" className="flex min-w-0 flex-col gap-1.5 rounded-lg bg-surface p-2">
          <span id="rp-tips" className="px-2 pt-1 font-semibold text-ink-2 text-sm">
            {t.tipTitle}
          </span>
          {hints.length === 0 && <p className="px-2 pb-1 text-ink-2 text-sm">{t.tipEmpty}</p>}
          {hints.map((h) => (
            <Button
              key={h}
              variant="ghost"
              onPress={() => pick(h)}
              className="h-auto min-h-touch justify-start whitespace-normal px-2 py-2 text-left font-normal font-serif"
            >
              <span lang="de">{h}</span>
            </Button>
          ))}
        </fieldset>
      )}
      {showUmlauts && <UmlautBar targetRef={textareaRef} />}
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          rows={1}
          lang="de"
          value={input}
          maxLength={MAX_CHARS}
          aria-label={t.inputLabel(partner)}
          placeholder={t.inputPlaceholder}
          onChange={(e) => {
            setInput(e.target.value);
            grow(e.target);
          }}
          onKeyDown={onKeyDown}
          className={cx(
            "min-h-touch flex-1 resize-none rounded-md border-2 border-line-strong bg-surface px-3 py-2 font-serif text-lg text-ink leading-snug",
            "outline-none transition-[border-color,box-shadow] duration-fast placeholder:text-ink-3",
            "hover:border-ink-2 focus:border-focus focus:ring-1 focus:ring-focus",
          )}
        />
        {streaming ? (
          <IconButton label={t.stop} icon={<Square />} variant="secondary" onPress={onStop} />
        ) : (
          <IconButton
            label={t.send}
            icon={<ArrowUp />}
            variant="primary"
            onPress={onSubmit}
            isDisabled={busy || input.trim() === ""}
          />
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant={showTips ? "secondary" : "ghost"}
          aria-pressed={showTips}
          onPress={() => setShowTips(!showTips)}
          className="px-3 text-sm"
        >
          <Lightbulb aria-hidden="true" className="text-sprechen" />
          {t.tip}
        </Button>
        <Button
          variant={showUmlauts ? "secondary" : "ghost"}
          aria-pressed={showUmlauts}
          onPress={() => setShowUmlauts(!showUmlauts)}
          className="px-3 font-serif text-base"
        >
          <span aria-hidden="true">äöü</span>
          <span className="sr-only">{t.umlauts}</span>
        </Button>
        {input.length > MAX_CHARS - 100 && (
          <span className="ml-auto text-ink-2 text-sm tabular-nums">{t.chars(input.length, MAX_CHARS)}</span>
        )}
      </div>
    </div>
  );
}
