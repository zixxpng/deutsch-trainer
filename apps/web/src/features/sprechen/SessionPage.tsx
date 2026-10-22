import {
  executeScriptedTurn,
  getRecommendedCoachingMode,
  getScriptedDialogue,
  roleplayCoach,
  roleplayTurn,
  runGuidedTurn,
} from "@dt/ai";
import type { AIClient, GradeError, LearningEvent } from "@dt/core";
import { Button, ChatBubble, ChatLog, SessionLayout, UmlautBar, showToast } from "@dt/ui";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { Bot, Check, ChevronDown, ChevronUp, Lightbulb, Send, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAIClient, usePlatformReady } from "../../platform/index.js";
import { RoleplayReport } from "./components/RoleplayReport.js";
import { useScenario } from "./data/useScenarios.js";

interface MessageItem {
  id: string;
  from: "partner" | "learner";
  name?: string | undefined;
  text: string;
  corrections?: GradeError[] | undefined;
  naturalAlternative?: string | undefined;
}

export function SessionPage() {
  const { scenarioId = "" } = useParams({ strict: false }) as { scenarioId?: string };
  const search = useSearch({ strict: false }) as {
    diff?: "einfach" | "normal" | "herausfordernd";
    mode?: "turn" | "session";
  };
  const _navigate = useNavigate();
  const platform = usePlatformReady();

  const { status, scenario } = useScenario(scenarioId);

  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [completedGoalIds, setCompletedGoalIds] = useState<string[]>([]);
  const [activeStageId, setActiveStageId] = useState<string>("");
  const [hints, setHints] = useState<string[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [scriptedNodeId, setScriptedNodeId] = useState<string>("start");
  const [guidedStepIndex, setGuidedStepIndex] = useState(0);
  const [inputVal, setInputVal] = useState("");
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [expandedCorrectionMsgId, setExpandedCorrectionMsgId] = useState<string | null>(null);
  const [showGoalsChecklist, setShowGoalsChecklist] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [aiClient, setAiClient] = useState<AIClient | null>(null);
  const [aiReady, setAiReady] = useState(false);

  useEffect(() => {
    let live = true;
    getAIClient().then((c) => {
      if (live) {
        setAiClient(c);
        setAiReady(true);
      }
    });
    return () => {
      live = false;
    };
  }, []);

  const hasAI = Boolean(aiClient?.configured());
  const scriptedTree = useMemo(() => getScriptedDialogue(scenarioId), [scenarioId]);

  // Initial setup on mount
  useEffect(() => {
    if (!scenario || !aiReady) return;

    setActiveStageId(scenario.stages?.[0]?.id || "");

    const partnerName = scenario.persona?.name || "Partner";

    if (hasAI) {
      const opening = scenario.persona?.opening || "Guten Tag.";
      setMessages([
        {
          id: "m-0",
          from: "partner",
          name: partnerName,
          text: opening,
        },
      ]);
      setHints(["Guten Tag!", "Ich freue mich auf das Gespräch.", "Können wir direkt anfangen?"]);
    } else if (scriptedTree) {
      const startNode = scriptedTree.nodes[scriptedTree.startNodeId];
      const opening = startNode?.partnerLines[0] || scenario.persona?.opening || "Guten Tag.";
      setMessages([
        {
          id: "m-0",
          from: "partner",
          name: partnerName,
          text: opening,
        },
      ]);
      setScriptedNodeId(scriptedTree.startNodeId);
      setHints(startNode?.helpHints || []);
    } else {
      // Guided mode
      const opening = scenario.persona?.opening || `Willkommen zum Szenario „${scenario.title}“.`;
      setMessages([
        {
          id: "m-0",
          from: "partner",
          name: partnerName,
          text: `${opening}\n\nSchritt 1: ${scenario.goals[0]?.text || "Gespräch beginnen."}`,
        },
      ]);
      setHints([scenario.goals[0]?.text || "Guten Tag."]);
    }
  }, [scenario, aiReady, hasAI, scriptedTree]);

  // Scroll to bottom on new messages
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll triggered by message additions
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // TTS playback
  const handleSpeak = useCallback(
    (msgId: string, text: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        showToast({ title: "Sprachausgabe wird in diesem Browser nicht unterstützt.", tone: "neutral" });
        return;
      }

      if (speakingMsgId === msgId) {
        window.speechSynthesis.cancel();
        setSpeakingMsgId(null);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "de-DE";
      utterance.rate = search.diff === "einfach" ? 0.85 : 0.95;

      utterance.onend = () => setSpeakingMsgId(null);
      utterance.onerror = () => setSpeakingMsgId(null);

      setSpeakingMsgId(msgId);
      window.speechSynthesis.speak(utterance);
    },
    [speakingMsgId, search.diff],
  );

  // Handle Send Message
  const handleSend = async () => {
    const text = inputVal.trim();
    if (!text || isTyping || !scenario) return;

    setInputVal("");
    const partnerName = scenario.persona?.name || "Partner";

    const learnerMsgId = `m-${Date.now()}`;
    const newLearnerMsg: MessageItem = {
      id: learnerMsgId,
      from: "learner",
      text,
    };

    const nextMessages = [...messages, newLearnerMsg];
    setMessages(nextMessages);
    setIsTyping(true);

    try {
      let streamSucceeded = false;
      let streamText = "";

      if (hasAI && aiClient) {
        // AI Mode: streaming response
        const partnerMsgId = `p-${Date.now()}`;
        const chatMessages = nextMessages.map((m) => ({
          role: (m.from === "learner" ? "user" : "assistant") as "user" | "assistant",
          content: m.text,
        }));

        let streamError: string | null = null;
        try {
          const stream = roleplayTurn(aiClient, {
            scenario,
            messages: chatMessages,
            level: scenario.level,
            state: {
              goalsDone: completedGoalIds,
              stageId: activeStageId,
            },
            difficulty: search.diff || "normal",
          });

          for await (const event of stream) {
            if (event.type === "delta") {
              streamText += event.text;
              setMessages((prev) => {
                const exists = prev.some((msg) => msg.id === partnerMsgId);
                if (!exists) {
                  return [...prev, { id: partnerMsgId, from: "partner", name: partnerName, text: streamText }];
                }
                return prev.map((msg) => (msg.id === partnerMsgId ? { ...msg, text: streamText } : msg));
              });
            } else if (event.type === "error") {
              streamError = event.message || "KI-Modell nicht erreichbar";
              break;
            }
          }
        } catch (err) {
          streamError = err instanceof Error ? err.message : "Verbindungsfehler";
        }

        if (streamText.trim().length > 0 && !streamError) {
          streamSucceeded = true;
          setIsTyping(false);

          // Turn-by-turn coach if enabled
          const coachingMode = search.mode || getRecommendedCoachingMode(aiClient.provider()?.id);
          if (coachingMode === "turn") {
            roleplayCoach(aiClient, {
              scenario,
              messages: [...chatMessages, { role: "assistant", content: streamText }],
              level: scenario.level,
              mode: "turn",
            })
              .then((coachResult) => {
                if (coachResult.goalsDone?.length) {
                  setCompletedGoalIds((prev) => Array.from(new Set([...prev, ...coachResult.goalsDone])));
                }
                if (coachResult.stageId) {
                  setActiveStageId(coachResult.stageId);
                }
                if (coachResult.hints?.length) {
                  setHints(coachResult.hints);
                }
                if (coachResult.corrections?.length || coachResult.naturalAlternative) {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === learnerMsgId
                        ? {
                            ...m,
                            ...(coachResult.corrections ? { corrections: coachResult.corrections } : {}),
                            ...(coachResult.naturalAlternative
                              ? { naturalAlternative: coachResult.naturalAlternative }
                              : {}),
                          }
                        : m,
                    ),
                  );
                }
              })
              .catch(() => {
                // Non-blocking coach error
              });
          }
        } else {
          // If the AI model failed, clean up any partial or empty partner bubble
          setMessages((prev) => prev.filter((msg) => msg.id !== partnerMsgId));
          if (streamError) {
            showToast({
              title: "KI vorübergehend überlastet. Geführter Dialog antwortet.",
              tone: "neutral",
            });
          }
        }
      }

      // If AI mode was not active OR AI stream failed, fall back seamlessly:
      if (!streamSucceeded) {
        if (scriptedTree) {
          // Offline Scripted Dialogue Mode
          const res = executeScriptedTurn(scriptedTree, scriptedNodeId, text);
          setScriptedNodeId(res.nextNodeId);

          if (res.goalsCompleted?.length) {
            setCompletedGoalIds((prev) => Array.from(new Set([...prev, ...res.goalsCompleted])));
          }
          if (res.hints?.length) {
            setHints(res.hints);
          }

          // Realistic conversational response time
          await new Promise((resolve) => setTimeout(resolve, 400));
          setIsTyping(false);

          const partnerMsgId = `p-${Date.now()}`;
          setMessages((prev) => [
            ...prev,
            {
              id: partnerMsgId,
              from: "partner",
              name: partnerName,
              text: res.partnerMessage,
            },
          ]);

          if (res.isEnd) {
            showToast({ title: "Gesprächsziel erreicht!", tone: "ok" });
          }
        } else {
          // Offline Guided Mode (universal for all 152 scenarios)
          const res = runGuidedTurn(scenario, guidedStepIndex, text);
          if (res.completedGoalId) {
            const goalId = res.completedGoalId;
            setCompletedGoalIds((prev) => Array.from(new Set([...prev, goalId])));
          }
          setGuidedStepIndex(res.nextStepIndex);

          await new Promise((resolve) => setTimeout(resolve, 350));
          setIsTyping(false);

          const nextGoal = scenario.goals[res.nextStepIndex];
          const partnerMsgId = `p-${Date.now()}`;
          setMessages((prev) => [
            ...prev,
            {
              id: partnerMsgId,
              from: "partner",
              name: partnerName,
              text: `${res.partnerFeedback}\n\n${
                res.isFinished
                  ? "Ausgezeichnet! Du hast alle Schritte des Szenarios durchlaufen."
                  : `Nächster Schritt (${res.nextStepIndex + 1}/${scenario.goals.length}): ${nextGoal?.text}`
              }`,
            },
          ]);

          if (res.isFinished) {
            showToast({ title: "Alle Schritte abgeschlossen!", tone: "ok" });
          }
        }
      }
    } catch {
      setIsTyping(false);
      showToast({ title: "Die Antwort konnte nicht geladen werden. Bitte erneut versuchen.", tone: "bad" });
    }
  };

  const handleFinish = async () => {
    setIsFinished(true);

    // Save learning event
    if (scenario && platform) {
      try {
        const event: LearningEvent = {
          id: `rp-${Date.now()}`,
          ts: Date.now(),
          feature: "sprechen",
          skill: "sprechen",
          itemKey: scenario.id,
          level: scenario.level,
          mode: "chat",
          outcome: {
            verdict: completedGoalIds.length >= scenario.goals.length ? "correct" : "acceptable",
            score: completedGoalIds.length / Math.max(1, scenario.goals.length),
          },
        };
        await platform.store.append(event);
      } catch {
        // Non-critical event save
      }
    }
  };

  if (status === "loading" || !scenario) {
    return (
      <SessionLayout title="Lade Szenario..." exitHref="/sprechen">
        <div className="flex h-64 items-center justify-center">
          <span className="text-sm text-ink-3">Lade Rollenspiel...</span>
        </div>
      </SessionLayout>
    );
  }

  // All extracted corrections from the session
  const allCorrections = messages.flatMap((m) => m.corrections || []);

  if (isFinished) {
    return (
      <SessionLayout title={scenario.title} exitHref="/sprechen">
        <RoleplayReport
          scenario={scenario}
          completedGoalIds={completedGoalIds}
          corrections={allCorrections}
          transcript={messages.map((m) => ({
            role: m.from,
            content: m.text,
            name: m.name,
          }))}
          onRestart={() => {
            setIsFinished(false);
            setMessages([]);
            setCompletedGoalIds([]);
            setInputVal("");
          }}
        />
      </SessionLayout>
    );
  }

  const persona = scenario.persona;
  const goalsTotal = scenario.goals.length;
  const goalsDone = scenario.goals.filter((g) => completedGoalIds.includes(g.id)).length;

  return (
    <SessionLayout
      title={scenario.title}
      exitHref="/sprechen"
      actions={
        <div className="flex items-center gap-2">
          {/* Goals dropdown trigger */}
          <button
            type="button"
            onClick={() => setShowGoalsChecklist((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface-2 transition-colors cursor-pointer"
            aria-label="Gesprächsziele einsehen"
          >
            <span className="flex size-4 items-center justify-center rounded-full bg-brand-soft text-brand text-[10px]">
              {goalsDone}/{goalsTotal}
            </span>
            <span className="hidden sm:inline">Ziele</span>
            {showGoalsChecklist ? (
              <ChevronUp className="size-3.5 text-ink-3" />
            ) : (
              <ChevronDown className="size-3.5 text-ink-3" />
            )}
          </button>

          {/* Finish session button */}
          <Button variant="ghost" onPress={handleFinish}>
            Beenden
          </Button>
        </div>
      }
    >
      <div className="relative mx-auto flex h-[calc(100vh-8.5rem)] w-full max-w-2xl flex-col">
        {/* Floating Goals Checklist Banner (expandable) */}
        {showGoalsChecklist && (
          <div className="absolute top-0 inset-x-0 z-30 rounded-xl border border-line bg-surface p-4 shadow-overlay space-y-2">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <span className="font-bold text-xs uppercase tracking-wider text-ink">Gesprächsziele</span>
              <span className="text-xs text-brand font-semibold">
                {goalsDone} von {goalsTotal} erreicht
              </span>
            </div>
            <ul className="space-y-1.5 max-h-48 overflow-y-auto">
              {scenario.goals.map((g) => {
                const done = completedGoalIds.includes(g.id);
                return (
                  <li key={g.id} className="flex items-start gap-2 text-xs">
                    <span
                      className={`mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full ${done ? "bg-ok text-white" : "border border-ink-3"}`}
                    >
                      {done && <Check className="size-2.5 stroke-[3]" />}
                    </span>
                    <span className={done ? "text-ink font-medium" : "text-ink-3"}>{g.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Chat Conversation Area */}
        <div className="flex-1 overflow-y-auto px-2 py-4">
          <ChatLog label={`Gespräch mit ${persona?.name || "Partner"}`}>
            {messages.map((msg) => (
              <div key={msg.id} className="flex flex-col gap-1 w-full">
                <div className={`flex items-end gap-1.5 ${msg.from === "learner" ? "justify-end" : "justify-start"}`}>
                  <ChatBubble from={msg.from} {...(msg.name ? { name: msg.name } : {})}>
                    <span className="whitespace-pre-line">{msg.text}</span>
                  </ChatBubble>

                  {/* Audio TTS button for partner messages */}
                  {msg.from === "partner" && msg.text && (
                    <button
                      type="button"
                      onClick={() => handleSpeak(msg.id, msg.text)}
                      className="mb-2 p-1 text-ink-3 hover:text-brand transition-colors rounded-md focus-visible:outline-brand"
                      aria-label="Nachricht anhören"
                    >
                      {speakingMsgId === msg.id ? (
                        <VolumeX className="size-4 text-brand animate-pulse" />
                      ) : (
                        <Volume2 className="size-4" />
                      )}
                    </button>
                  )}
                </div>

                {/* Inline feedback under learner bubble */}
                {msg.from === "learner" && (msg.corrections?.length || msg.naturalAlternative) && (
                  <div className="self-end max-w-[86%] space-y-1 text-xs mt-0.5">
                    {msg.naturalAlternative && (
                      <div className="flex items-start gap-1 text-[11px] text-ink-2 bg-surface-2 border border-line/60 rounded-md px-2 py-1">
                        <Sparkles className="size-3 text-brand shrink-0 mt-0.5" />
                        <span>Natürlicher: „{msg.naturalAlternative}“</span>
                      </div>
                    )}

                    {msg.corrections && msg.corrections.length > 0 && (
                      <div className="border border-line rounded-lg bg-surface p-2 space-y-1.5 shadow-2xs">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-ink-2">
                          <span className="text-bad">{msg.corrections.length} Korrektur(en)</span>
                          <button
                            type="button"
                            onClick={() => setExpandedCorrectionMsgId((curr) => (curr === msg.id ? null : msg.id))}
                            className="text-brand hover:underline"
                          >
                            {expandedCorrectionMsgId === msg.id ? "Weniger" : "Details"}
                          </button>
                        </div>
                        {expandedCorrectionMsgId === msg.id && (
                          <div className="space-y-1 pt-1 border-t border-line/60">
                            {msg.corrections.map((c, ci) => (
                              // biome-ignore lint/suspicious/noArrayIndexKey: ephemeral turn corrections
                              <div key={ci} className="space-y-0.5">
                                <span className="line-through text-bad font-mono text-[11px]">{c.text}</span>
                                <span className="text-ink-3 text-[11px]"> → </span>
                                <span className="text-ok font-mono font-semibold text-[11px]">{c.suggestion}</span>
                                <p className="text-ink-3 text-[10px]">{c.message}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && <ChatBubble from="partner" name={persona?.name || "Partner"} isTyping />}

            <div ref={messagesEndRef} />
          </ChatLog>
        </div>

        {/* Suggestion Chips Bar */}
        {hints.length > 0 && !isTyping && (
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 px-2 border-t border-line/50">
            <span className="text-[11px] font-semibold text-ink-3 shrink-0 flex items-center gap-1">
              <Lightbulb className="size-3 text-hl" /> Vorschlag:
            </span>
            {hints.map((hint) => (
              <button
                key={hint}
                type="button"
                onClick={() => {
                  setInputVal(hint);
                  textareaRef.current?.focus();
                }}
                className="shrink-0 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-2 hover:border-brand hover:text-ink transition-colors cursor-pointer"
              >
                {hint}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="border-t border-line bg-surface p-2 space-y-1.5">
          <UmlautBar
            targetRef={textareaRef}
            onInsert={(char) => {
              setInputVal((prev) => prev + char);
              textareaRef.current?.focus();
            }}
          />

          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              rows={2}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value.slice(0, 600))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={`Antwort an ${persona?.name || "Partner"} eingeben (Enter zum Senden)...`}
              className="flex-1 resize-none rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-brand focus:outline-none"
            />
            <Button
              variant="primary"
              onPress={handleSend}
              isDisabled={!inputVal.trim() || isTyping}
              className="size-10 !p-0 flex items-center justify-center shrink-0 rounded-xl"
              aria-label="Nachricht senden"
            >
              <Send className="size-4" />
            </Button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-ink-3 px-1">
            <span>
              {hasAI ? (
                <span className="flex items-center gap-1">
                  <Bot className="size-3 text-brand" /> {aiClient?.provider()?.id ?? "KI aktiv"}
                </span>
              ) : (
                <span>Offline-Modus</span>
              )}
            </span>
            <span>{inputVal.length}/600</span>
          </div>
        </div>
      </div>
    </SessionLayout>
  );
}
