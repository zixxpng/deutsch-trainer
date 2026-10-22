import type { AIClient, Scenario } from "@dt/core";
import { Button, LevelBadge, cx } from "@dt/ui";
import { Link } from "@tanstack/react-router";
import { Bot, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getAIClient } from "../../../platform/index.js";

export interface ScenarioStartDialogProps {
  scenario: Scenario;
  isOpen: boolean;
  onClose: () => void;
  onStart: (options: {
    difficulty: "einfach" | "normal" | "herausfordernd";
    coachingMode: "turn" | "session";
  }) => void;
}

export function ScenarioStartDialog({ scenario, isOpen, onClose, onStart }: ScenarioStartDialogProps) {
  const [difficulty, setDifficulty] = useState<"einfach" | "normal" | "herausfordernd">("normal");
  const [coachingMode, setCoachingMode] = useState<"turn" | "session">("turn");
  const [aiClient, setAiClient] = useState<AIClient | null>(null);

  useEffect(() => {
    let live = true;
    getAIClient().then((c) => {
      if (live) setAiClient(c);
    });
    return () => {
      live = false;
    };
  }, []);

  if (!isOpen) return null;

  const hasAI = Boolean(aiClient?.configured());
  const providerConfig = aiClient?.provider();

  const persona = scenario.persona;

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="dialog-title"
      className="fixed inset-0 z-50 flex h-full w-full max-h-none max-w-none items-center justify-center border-0 bg-scrim p-4 overflow-y-auto m-0"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-overlay">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-line bg-surface px-6 py-4">
          <div className="flex flex-col gap-1 pr-4">
            <div className="flex items-center gap-2">
              <LevelBadge level={scenario.level} />
              <span className="font-semibold text-ink-3 text-xs uppercase tracking-wider">{scenario.group}</span>
            </div>
            <h2 id="dialog-title" className="font-bold text-ink text-xl">
              {scenario.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-2 hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
            aria-label="Schließen"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5 text-sm">
          {/* Situation */}
          <div>
            <h3 className="font-semibold text-ink text-xs uppercase tracking-wider mb-1">Situation</h3>
            <p className="text-ink-2 leading-relaxed">{scenario.situation}</p>
          </div>

          {/* Persona Card */}
          {persona && (
            <div className="rounded-xl border border-line bg-surface-2 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-full bg-brand-soft text-brand font-bold text-xs">
                    <User className="size-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-ink text-sm">{persona.name}</span>
                    <span className="text-ink-3 text-xs ml-1.5">({persona.role})</span>
                  </div>
                </div>
                <span className="rounded-md bg-surface border border-line px-2 py-0.5 text-xs font-medium text-ink-2">
                  Anrede: „{persona.register}“
                </span>
              </div>
              <p className="text-ink-2 text-xs italic">„{persona.speakingStyle}“</p>
            </div>
          )}

          {/* Goals */}
          <div>
            <h3 className="font-semibold text-ink text-xs uppercase tracking-wider mb-2">Deine Ziele</h3>
            <ul className="space-y-1.5">
              {scenario.goals.map((goal, idx) => (
                <li key={goal.id} className="flex items-start gap-2 text-xs text-ink-2">
                  <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-soft font-bold text-[10px] text-brand mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{goal.text}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Options */}
          <div className="space-y-3 border-t border-line pt-3">
            <div>
              <span className="block text-xs font-semibold text-ink mb-1.5">Schwierigkeit</span>
              <div className="grid grid-cols-3 gap-2">
                {(["einfach", "normal", "herausfordernd"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={cx(
                      "rounded-lg border px-2.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer",
                      difficulty === d
                        ? "border-brand bg-brand-soft text-brand font-semibold"
                        : "border-line bg-surface text-ink-2 hover:bg-surface-2",
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-ink mb-1.5">Feedback</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCoachingMode("turn")}
                  className={cx(
                    "rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer",
                    coachingMode === "turn"
                      ? "border-brand bg-brand-soft text-brand font-semibold"
                      : "border-line bg-surface text-ink-2 hover:bg-surface-2",
                  )}
                >
                  Nach jeder Nachricht
                </button>
                <button
                  type="button"
                  onClick={() => setCoachingMode("session")}
                  className={cx(
                    "rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer",
                    coachingMode === "session"
                      ? "border-brand bg-brand-soft text-brand font-semibold"
                      : "border-line bg-surface text-ink-2 hover:bg-surface-2",
                  )}
                >
                  Am Ende gesammelt
                </button>
              </div>
            </div>

            {/* AI Status note */}
            <div className="rounded-xl border border-line bg-surface-2 p-3 text-xs flex items-start gap-2.5">
              <Bot className="size-4 shrink-0 text-brand mt-0.5" />
              <div className="flex-1">
                {hasAI ? (
                  <p className="text-ink-2">
                    Gesprächspartner läuft über <strong className="text-ink">{providerConfig?.id ?? "deine KI"}</strong>
                    .
                  </p>
                ) : (
                  <p className="text-ink-2">
                    Kein KI-Anbieter aktiv: Du übst im <strong className="text-ink">Offline-Modus</strong> (geskriptete
                    Dialoge &amp; geführte Schritte). Für freies KI-Rollenspiel:{" "}
                    <Link to="/profil" className="text-brand underline hover:opacity-80">
                      KI einrichten
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4 bg-surface-2">
          <Button variant="ghost" onPress={onClose}>
            Abbrechen
          </Button>
          <Button
            variant="primary"
            onPress={() => {
              onStart({ difficulty, coachingMode });
            }}
          >
            Gespräch starten
          </Button>
        </div>
      </div>
    </dialog>
  );
}
