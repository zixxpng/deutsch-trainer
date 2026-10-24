// One role-play run: the messages, goals and stage, and the three ways a turn is answered: the AI partner (one
// streamed request per message), a scripted dialogue, or the guided mode. AI problems never lose the learner's
// message: a rate limit or failure shows a notice with "Nochmal senden" and "Ohne KI weiter".

import {
  type Difficulty,
  type RoleplayProgress,
  type ScriptedDialogue,
  executeScriptedTurn,
  getScriptedDialogue,
  roleplayCoach,
  roleplaySimplify,
  roleplayTurn,
  runGuidedTurn,
} from "@dt/ai";
import type { AIClient, AIErrorCode, ChatMessage, CoachResult, GradeError, Scenario } from "@dt/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { t } from "../strings.js";

export type Mode = "ai" | "scripted" | "guided";
export type CoachingMode = "turn" | "session";

export interface Msg {
  id: string;
  from: "partner" | "learner" | "coach";
  text: string;
  /** Learner messages checked by the per-turn coach (an empty list then means "no errors found"). */
  corrections?: GradeError[] | undefined;
  natural?: string | undefined;
  streaming?: boolean | undefined;
}

export interface Notice {
  kind: "rate_limited" | "failed";
  text: string;
}

export interface RoleplayAI {
  client: AIClient;
  /** The learner's chosen model, when `client` runs a light model instead. */
  fallback: AIClient | null;
}

export interface RoleplayOptions {
  scenario: Scenario;
  ai: RoleplayAI | null;
  difficulty: Difficulty;
  coaching: CoachingMode;
}

let seq = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/** The conversation as the AI sees it: coach notes are for the learner only. */
function toChat(messages: readonly Msg[]): ChatMessage[] {
  return messages
    .filter((m) => m.from !== "coach" && m.text.trim() !== "")
    .map((m) => ({ role: m.from === "learner" ? "user" : "assistant", content: m.text }));
}

function initialMessages(scenario: Scenario, mode: Mode, tree: ScriptedDialogue | undefined): Msg[] {
  const opening = scenario.persona?.opening ?? scenario.example ?? "Guten Tag.";
  if (mode === "scripted" && tree) {
    const start = tree.nodes[tree.startNodeId];
    return [{ id: uid("p"), from: "partner", text: start?.partnerLines[0] ?? opening }];
  }
  const first: Msg = { id: uid("p"), from: "partner", text: opening };
  if (mode === "ai") return [first];
  const goal = scenario.goals[0];
  return goal
    ? [first, { id: uid("c"), from: "coach", text: t.guidedStep(1, scenario.goals.length, goal.text) }]
    : [first];
}

export function useRoleplay({ scenario, ai, difficulty, coaching }: RoleplayOptions) {
  const treeRef = useRef(getScriptedDialogue(scenario.id));
  const startMode: Mode = ai ? "ai" : treeRef.current ? "scripted" : "guided";
  const [mode, setMode] = useState<Mode>(startMode);
  const [messages, setMessages] = useState<Msg[]>(() => initialMessages(scenario, startMode, treeRef.current));
  const [goalsDone, setGoalsDone] = useState<string[]>([]);
  const [stageId, setStageId] = useState<string | undefined>(scenario.stages?.[0]?.id);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [aiHints, setAiHints] = useState<string[]>(() =>
    startMode === "scripted" ? (treeRef.current?.nodes[treeRef.current.startNodeId]?.helpHints ?? []) : [],
  );
  const [ended, setEnded] = useState(false);
  const [usedFallback, setUsedFallback] = useState(false);
  const [simplifyingId, setSimplifyingId] = useState<string | null>(null);

  // Mirrors for the async turn code, which must read the latest values.
  const messagesRef = useRef(messages);
  const goalsRef = useRef(goalsDone);
  const stageRef = useRef(stageId);
  const clientRef = useRef<AIClient | null>(ai?.client ?? null);
  const fallbackRef = useRef<AIClient | null>(ai?.fallback ?? null);
  const nodeRef = useRef(treeRef.current?.startNodeId ?? "");
  const stepRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const commit = useCallback((next: Msg[] | ((prev: Msg[]) => Msg[])) => {
    const value = typeof next === "function" ? next(messagesRef.current) : next;
    messagesRef.current = value;
    setMessages(value);
  }, []);

  const addGoals = useCallback((ids: readonly string[]) => {
    if (ids.length === 0) return;
    const next = [...new Set([...goalsRef.current, ...ids])];
    goalsRef.current = next;
    setGoalsDone(next);
  }, []);

  const applyProgress = useCallback(
    (p: RoleplayProgress) => {
      addGoals(p.goalsDone);
      if (p.stageId) {
        stageRef.current = p.stageId;
        setStageId(p.stageId);
      }
    },
    [addGoals],
  );

  useEffect(() => () => abortRef.current?.abort(), []);

  const coachTurn = useCallback(
    async (learnerId: string) => {
      const client = clientRef.current;
      if (!client) return;
      try {
        const res = await roleplayCoach(client, {
          scenario,
          messages: toChat(messagesRef.current),
          level: scenario.level,
          mode: "turn",
        });
        addGoals(res.goalsDone);
        if (res.hints.length > 0) setAiHints(res.hints.slice(0, 3));
        commit((prev) =>
          prev.map((m) =>
            m.id === learnerId ? { ...m, corrections: res.corrections, natural: res.naturalAlternative } : m,
          ),
        );
      } catch {
        // The partner already answered; corrections for this message are simply missing.
      }
    },
    [scenario, addGoals, commit],
  );

  const aiTurn = useCallback(
    async (learnerId: string): Promise<void> => {
      const client = clientRef.current;
      if (!client) return;
      const partnerId = uid("p");
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      let text = "";
      const got: { progress: RoleplayProgress | null } = { progress: null };
      let error: { code: AIErrorCode; message: string } | null = null;
      try {
        const stream = roleplayTurn(client, {
          scenario,
          messages: toChat(messagesRef.current),
          level: scenario.level,
          difficulty,
          state: { goalsDone: goalsRef.current, ...(stageRef.current ? { stageId: stageRef.current } : {}) },
          signal: ctrl.signal,
          onProgress: (p) => {
            got.progress = p;
          },
        });
        for await (const ev of stream) {
          if (ev.type === "delta") {
            text += ev.text;
            commit((prev) =>
              prev.some((m) => m.id === partnerId)
                ? prev.map((m) => (m.id === partnerId ? { ...m, text } : m))
                : [...prev, { id: partnerId, from: "partner", text, streaming: true }],
            );
          } else if (ev.type === "error") {
            error = { code: ev.code, message: ev.message };
            break;
          }
        }
      } catch (e) {
        error = { code: "network", message: e instanceof Error ? e.message : t.aiFailed };
      }
      if (ctrl.signal.aborted) {
        // Stopped by the learner: keep what arrived, drop an empty bubble.
        commit((prev) =>
          text.trim() === ""
            ? prev.filter((m) => m.id !== partnerId)
            : prev.map((m) => (m.id === partnerId ? { ...m, text: text.trim(), streaming: false } : m)),
        );
        return;
      }

      if (error && text === "" && error.code === "unavailable" && fallbackRef.current) {
        // The light model is gone or overloaded: the learner's chosen model takes over for the rest of the run.
        clientRef.current = fallbackRef.current;
        fallbackRef.current = null;
        setUsedFallback(true);
        return aiTurn(learnerId);
      }

      if (error) {
        commit((prev) =>
          text === ""
            ? prev.filter((m) => m.id !== partnerId)
            : prev.map((m) => (m.id === partnerId ? { ...m, streaming: false } : m)),
        );
        setNotice({
          kind: error.code === "rate_limited" ? "rate_limited" : "failed",
          text: error.code === "rate_limited" ? `${t.rateLimited} ${error.message}` : `${t.aiFailed} ${error.message}`,
        });
        return;
      }

      commit((prev) => prev.map((m) => (m.id === partnerId ? { ...m, text: text.trim(), streaming: false } : m)));
      if (got.progress) applyProgress(got.progress);
      if (coaching === "turn") void coachTurn(learnerId);
    },
    [scenario, difficulty, coaching, commit, applyProgress, coachTurn],
  );

  const offlineTurn = useCallback(
    (learnerText: string, current: Mode) => {
      const tree = treeRef.current;
      if (current === "scripted" && tree) {
        const res = executeScriptedTurn(tree, nodeRef.current, learnerText);
        nodeRef.current = res.nextNodeId;
        addGoals(res.goalsCompleted);
        setAiHints(res.hints);
        const notes: Msg[] = !res.matched && res.feedback ? [{ id: uid("c"), from: "coach", text: res.feedback }] : [];
        commit((prev) => [...prev, ...notes, { id: uid("p"), from: "partner", text: res.partnerMessage }]);
        if (res.isEnd) setEnded(true);
        return;
      }
      const res = runGuidedTurn(scenario, stepRef.current, learnerText);
      if (!res.completedGoalId) {
        commit((prev) => [...prev, { id: uid("c"), from: "coach", text: t.guidedTooShort }]);
        return;
      }
      addGoals([res.completedGoalId]);
      stepRef.current = res.nextStepIndex;
      const next = scenario.goals[res.nextStepIndex];
      const note =
        res.isFinished || !next ? t.guidedDone : t.guidedStep(res.nextStepIndex + 1, scenario.goals.length, next.text);
      commit((prev) => [...prev, { id: uid("c"), from: "coach", text: note }]);
      if (res.isFinished) setEnded(true);
    },
    [scenario, addGoals, commit],
  );

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;
      setNotice(null);
      const learner: Msg = { id: uid("l"), from: "learner", text };
      commit((prev) => [...prev, learner]);
      setBusy(true);
      try {
        if (mode === "ai") await aiTurn(learner.id);
        else {
          // A short pause, so the reply reads as an answer rather than a page update.
          await new Promise((r) => setTimeout(r, 350));
          offlineTurn(text, mode);
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, mode, aiTurn, offlineTurn, commit],
  );

  /** After a notice: answer the learner's last message again. */
  const retry = useCallback(async () => {
    const last = messagesRef.current.at(-1);
    if (!last || last.from !== "learner" || busy) return;
    setNotice(null);
    setBusy(true);
    try {
      await aiTurn(last.id);
    } finally {
      setBusy(false);
    }
  }, [busy, aiTurn]);

  /** Switches to the guided mode at the first open goal and answers the pending message there. */
  const continueOffline = useCallback(() => {
    const open = scenario.goals.findIndex((g) => !goalsRef.current.includes(g.id));
    stepRef.current = open === -1 ? Math.max(0, scenario.goals.length - 1) : open;
    setMode("guided");
    setNotice(null);
    clientRef.current = null;
    commit((prev) => [...prev, { id: uid("c"), from: "coach", text: t.switchedOffline }]);
    const last = [...messagesRef.current].reverse().find((m) => m.from !== "coach");
    if (last?.from === "learner") offlineTurn(last.text, "guided");
    else {
      const goal = scenario.goals[stepRef.current];
      if (goal) {
        commit((prev) => [
          ...prev,
          { id: uid("c"), from: "coach", text: t.guidedStep(stepRef.current + 1, scenario.goals.length, goal.text) },
        ]);
      }
    }
  }, [scenario, commit, offlineTurn]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  /** "Einfacher, bitte": the partner's message again in simpler words (one request, only when asked). */
  const simplify = useCallback(
    async (msgId: string) => {
      const client = clientRef.current;
      const msg = messagesRef.current.find((m) => m.id === msgId);
      if (!client || !msg || busy) return;
      setSimplifyingId(msgId);
      setBusy(true);
      let text = "";
      let failed = false;
      try {
        for await (const ev of roleplaySimplify(client, {
          scenario,
          messages: [],
          level: scenario.level,
          partnerText: msg.text,
        })) {
          if (ev.type === "delta") text += ev.text;
          else if (ev.type === "error") {
            failed = true;
            setNotice({
              kind: ev.code === "rate_limited" ? "rate_limited" : "failed",
              text: `${ev.code === "rate_limited" ? t.rateLimited : t.aiFailed} ${ev.message}`,
            });
          }
        }
      } finally {
        setSimplifyingId(null);
        setBusy(false);
      }
      if (!failed && text.trim()) commit((prev) => prev.map((m) => (m.id === msgId ? { ...m, text: text.trim() } : m)));
    },
    [busy, scenario, commit],
  );

  /** The session coach (one request at the end); null without AI or when the learner said nothing. */
  const evaluate = useCallback(async (): Promise<CoachResult | null> => {
    const client = clientRef.current;
    const chat = toChat(messagesRef.current);
    if (!client || !chat.some((m) => m.role === "user")) return null;
    const res = await roleplayCoach(client, { scenario, messages: chat, level: scenario.level, mode: "session" });
    addGoals(res.goalsDone);
    return res;
  }, [scenario, addGoals]);

  return {
    mode,
    messages,
    goalsDone,
    stageId,
    busy,
    notice,
    aiHints,
    ended,
    usedFallback,
    simplifyingId,
    send,
    retry,
    continueOffline,
    stop,
    simplify,
    evaluate,
  };
}
