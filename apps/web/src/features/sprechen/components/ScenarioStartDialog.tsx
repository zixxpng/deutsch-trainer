// Before a role-play: the situation, the learner's role and goals, and the choices (difficulty, when corrections
// come). Without AI it says which offline mode runs and links to "KI einrichten".

import type { Difficulty } from "@dt/ai";
import type { Scenario } from "@dt/core";
import { Button, Dialog, LevelBadge, Link, SegmentedControl } from "@dt/ui";
import { useEffect, useState } from "react";
import type { CoachingMode } from "../session/useRoleplay.js";
import { t } from "../strings.js";

export interface AIInfo {
  configured: boolean;
  providerId?: string | undefined;
  providerLabel: string;
  recommended: CoachingMode;
  local: boolean;
}

export interface StartOptions {
  difficulty: Difficulty;
  coaching: CoachingMode;
}

export interface ScenarioStartDialogProps {
  scenario: Scenario | null;
  ai: AIInfo;
  hasScript: boolean;
  onClose: () => void;
  onStart: (options: StartOptions) => void;
}

const DIFFICULTIES: readonly { id: Difficulty; label: string }[] = [
  { id: "einfach", label: t.difficulties.einfach },
  { id: "normal", label: t.difficulties.normal },
  { id: "herausfordernd", label: t.difficulties.herausfordernd },
];

const COACHING: readonly { id: CoachingMode; label: string }[] = [
  { id: "session", label: t.coachingModes.session },
  { id: "turn", label: t.coachingModes.turn },
];

export function ScenarioStartDialog({ scenario, ai, hasScript, onClose, onStart }: ScenarioStartDialogProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [coaching, setCoaching] = useState<CoachingMode>(ai.recommended);
  useEffect(() => setCoaching(ai.recommended), [ai.recommended]);

  const persona = scenario?.persona;
  return (
    <Dialog
      isOpen={scenario !== null}
      onOpenChange={(open) => !open && onClose()}
      title={scenario?.title ?? ""}
      description={scenario?.situation}
      actions={({ close }) => (
        <>
          <Button variant="secondary" onPress={close}>
            {t.cancel}
          </Button>
          <Button onPress={() => onStart({ difficulty, coaching })}>{t.start}</Button>
        </>
      )}
    >
      {scenario && (
        <div className="flex flex-col gap-5">
          <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5 text-sm">
            <dt className="font-semibold">{t.levelLabel}</dt>
            <dd>
              <LevelBadge level={scenario.level} />
            </dd>
            <dt className="font-semibold">{t.yourRole}</dt>
            <dd>{scenario.learnerRole}</dd>
            {persona && (
              <>
                <dt className="font-semibold">{t.partner}</dt>
                <dd>
                  {persona.name}, {persona.role} · {t.register(persona.register)}
                </dd>
              </>
            )}
          </dl>

          <section aria-labelledby="start-goals" className="flex flex-col gap-2">
            <h3 id="start-goals" className="font-semibold">
              {t.yourGoals}
            </h3>
            <ol className="flex list-decimal flex-col gap-1 pl-5 text-ink-2 marker:font-semibold marker:text-sprechen">
              {scenario.goals.map((g) => (
                <li key={g.id}>{g.text}</li>
              ))}
            </ol>
          </section>

          {ai.configured ? (
            <>
              <div className="flex flex-col gap-2">
                <span id="start-diff" className="font-semibold text-sm">
                  {t.difficulty}
                </span>
                <SegmentedControl
                  aria-labelledby="start-diff"
                  options={DIFFICULTIES}
                  value={difficulty}
                  onChange={setDifficulty}
                  fullWidth
                />
              </div>
              <div className="flex flex-col gap-2">
                <span id="start-coach" className="font-semibold text-sm">
                  {t.coaching}
                </span>
                <SegmentedControl
                  aria-labelledby="start-coach"
                  options={COACHING}
                  value={coaching}
                  onChange={setCoaching}
                  fullWidth
                />
                <p className="text-ink-2 text-sm">
                  {ai.local ? t.coachingLocalHint : coaching === "turn" ? t.coachingTurnHint : t.coachingSessionHint}
                </p>
              </div>
              <p className="text-ink-2 text-sm">{t.aiOn(ai.providerLabel, false)}</p>
            </>
          ) : (
            <p className="rounded-md bg-surface-2 p-3 text-sm">
              {hasScript ? t.scriptedNote : t.offlineNote}{" "}
              <Link href="/profil/ki" onPress={onClose}>
                {t.aiSetup}
              </Link>
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
}
