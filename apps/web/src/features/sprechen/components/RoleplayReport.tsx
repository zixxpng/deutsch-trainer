import type { GradeError, Scenario } from "@dt/core";
import { Button, LevelBadge, showToast } from "@dt/ui";
import { Link } from "@tanstack/react-router";
import { Check, CheckCircle2, ChevronDown, ChevronUp, Plus, RotateCcw, Trophy } from "lucide-react";
import { useState } from "react";

export interface RoleplayReportProps {
  scenario: Scenario;
  completedGoalIds: string[];
  corrections: GradeError[];
  transcript: { role: "partner" | "learner"; content: string; name?: string | undefined }[];
  onRestart: () => void;
}

export function RoleplayReport({
  scenario,
  completedGoalIds,
  corrections,
  transcript,
  onRestart,
}: RoleplayReportProps) {
  const [showTranscript, setShowTranscript] = useState(false);
  const [savedCardIndexes, setSavedCardIndexes] = useState<Set<number>>(new Set());

  const goalsTotal = scenario.goals.length;
  const goalsAchieved = scenario.goals.filter((g) => completedGoalIds.includes(g.id)).length;
  const goalsPercentage = Math.round((goalsAchieved / Math.max(1, goalsTotal)) * 100);

  const handleSaveCard = (index: number, err: GradeError) => {
    setSavedCardIndexes((prev) => new Set([...prev, index]));
    showToast({
      title: `„${err.text} → ${err.suggestion || ""}“ als Karteikarte vorgemerkt.`,
      tone: "ok",
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-6 px-4">
      {/* Header Trophy Card */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface p-6 text-center shadow-xs">
        <div className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand mb-3">
          <Trophy className="size-7" />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <LevelBadge level={scenario.level} />
          <span className="font-semibold text-ink-3 text-xs uppercase tracking-wider">{scenario.group}</span>
        </div>
        <h1 className="font-bold text-ink text-2xl tracking-tight mb-2">Gespräch erfolgreich beendet!</h1>
        <p className="text-ink-2 text-sm max-w-md">
          Du hast das Rollenspiel „{scenario.title}“ abgeschlossen. Hier ist deine Zusammenfassung:
        </p>
      </div>

      {/* Goals Achieved Card */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-ink text-base">Gesprächsziele</h2>
          <span className="rounded-full bg-brand-soft px-3 py-1 font-bold text-xs text-brand">
            {goalsAchieved} von {goalsTotal} erreicht ({goalsPercentage}%)
          </span>
        </div>
        <ul className="space-y-2 text-sm">
          {scenario.goals.map((goal) => {
            const isDone = completedGoalIds.includes(goal.id);
            return (
              <li
                key={goal.id}
                className="flex items-start gap-2.5 rounded-lg border border-line/60 bg-surface-2/40 p-2.5"
              >
                <div
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full mt-0.5 ${
                    isDone ? "bg-ok text-white" : "border border-ink-3 text-transparent"
                  }`}
                >
                  <Check className="size-3 stroke-[3]" />
                </div>
                <div className="flex-1">
                  <span className={`text-sm ${isDone ? "text-ink font-medium" : "text-ink-3 line-through"}`}>
                    {goal.text}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Corrections & Suggestions */}
      {corrections.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-ink text-base">Wichtige Hinweise &amp; Korrekturen</h2>
            <span className="text-xs text-ink-3">{corrections.length} Anmerkung(en)</span>
          </div>
          <ul className="space-y-3 text-sm">
            {corrections.map((err, idx) => {
              const isSaved = savedCardIndexes.has(idx);
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: idx links to savedCardIndexes set
                <li key={idx} className="rounded-xl border border-line bg-surface-2 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs line-through text-bad bg-bad-soft px-1.5 py-0.5 rounded">
                          {err.text}
                        </span>
                        <span className="text-xs text-ink-3">→</span>
                        <span className="font-mono text-xs font-semibold text-ok bg-ok-soft px-1.5 py-0.5 rounded">
                          {err.suggestion || "bessere Formulierung"}
                        </span>
                      </div>
                      <p className="text-xs text-ink-2">{err.message}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => handleSaveCard(idx, err)}
                      className={`flex items-center gap-1 shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                        isSaved
                          ? "border-ok bg-ok-soft text-ok cursor-default"
                          : "border-line bg-surface text-ink-2 hover:bg-surface-3 hover:text-ink cursor-pointer"
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <CheckCircle2 className="size-3.5" />
                          <span>Gespeichert</span>
                        </>
                      ) : (
                        <>
                          <Plus className="size-3.5" />
                          <span>Als Karteikarte</span>
                        </>
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Collapsible Transcript */}
      <div className="rounded-2xl border border-line bg-surface overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="flex w-full items-center justify-between p-4 font-bold text-sm text-ink hover:bg-surface-2 transition-colors"
        >
          <span>Vollständiger Dialog ({transcript.length} Nachrichten)</span>
          {showTranscript ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </button>
        {showTranscript && (
          <div className="border-t border-line p-4 space-y-3 max-h-80 overflow-y-auto bg-surface-2/30">
            {transcript.map((msg, idx) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: static dialogue transcript
                key={idx}
                className={`flex flex-col gap-0.5 ${msg.role === "learner" ? "items-end" : "items-start"}`}
              >
                <span className="text-[11px] font-semibold text-ink-3">
                  {msg.role === "learner" ? "Du" : msg.name || "Partner"}
                </span>
                <div
                  className={`rounded-xl px-3 py-2 text-sm max-w-[85%] ${
                    msg.role === "learner"
                      ? "bg-hl-soft text-ink rounded-tr-xs"
                      : "bg-surface border border-line text-ink rounded-tl-xs"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <Link
          to="/sprechen"
          className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-xs hover:bg-surface-2 transition-colors"
        >
          Zurück zur Übersicht
        </Link>
        <Button variant="primary" onPress={onRestart} className="w-full sm:w-auto">
          <RotateCcw className="size-4 mr-2 inline" />
          Nochmal üben
        </Button>
      </div>
    </div>
  );
}
