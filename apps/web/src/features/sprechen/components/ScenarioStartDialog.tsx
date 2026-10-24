// Before a role-play: who the partner is, the situation, the learner's role and goals, phrases to prepare (folded
// away), and the choices (difficulty, when corrections come). Without AI it says which offline mode runs and links to
// "KI einrichten".

import type { Difficulty } from "@dt/ai";
import type { Scenario } from "@dt/core";
import { Button, Dialog, LevelBadge, Link, SegmentedControl } from "@dt/ui";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { CoachingMode } from "../session/useRoleplay.js";
import { t } from "../strings.js";
import { PartnerAvatar, RegisterTag } from "./Persona.js";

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
  /** Redemittel and the example line for this scenario (see briefingPhrases). */
  phrases?: readonly string[];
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

export function ScenarioStartDialog({
  scenario,
  ai,
  hasScript,
  phrases = [],
  onClose,
  onStart,
}: ScenarioStartDialogProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [coaching, setCoaching] = useState<CoachingMode>(ai.recommended);
  useEffect(() => setCoaching(ai.recommended), [ai.recommended]);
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
        <ScenarioBriefing
          scenario={scenario}
          ai={ai}
          hasScript={hasScript}
          phrases={phrases}
          difficulty={difficulty}
          onDifficulty={setDifficulty}
          coaching={coaching}
          onCoaching={setCoaching}
          onLeave={onClose}
        />
      )}
    </Dialog>
  );
}

export interface ScenarioBriefingProps {
  scenario: Scenario;
  ai: AIInfo;
  hasScript: boolean;
  phrases: readonly string[];
  difficulty: Difficulty;
  onDifficulty: (d: Difficulty) => void;
  coaching: CoachingMode;
  onCoaching: (c: CoachingMode) => void;
  /** Called when a link leaves the briefing ("KI einrichten"), so a dialog can close. */
  onLeave?: () => void;
  /** Hide the partner row when the surrounding panel already shows who it is. */
  hidePartner?: boolean;
  /** Show the phrases open (the side panel has room for them). */
  phrasesOpen?: boolean;
}

/** Partner, role, goals, phrases and the choices for a role-play: the body of the start dialog and the hub's panel. */
export function ScenarioBriefing({
  scenario,
  ai,
  hasScript,
  phrases,
  difficulty,
  onDifficulty: setDifficulty,
  coaching,
  onCoaching: setCoaching,
  onLeave: onClose,
  hidePartner = false,
  phrasesOpen = false,
}: ScenarioBriefingProps) {
  const [showPhrases, setShowPhrases] = useState(phrasesOpen);
  const phrasesId = useId();
  const uid = useId();
  // Each scenario opens with the phrases folded away (or open in the panel).
  useEffect(() => {
    void scenario.id;
    setShowPhrases(phrasesOpen);
  }, [scenario.id, phrasesOpen]);
  const vocab = scenario.targetVocab ?? [];
  const persona = hidePartner ? undefined : scenario.persona;
  return (
    <div className="flex flex-col gap-5">
      {persona && (
        <div className="flex items-center gap-3">
          <PartnerAvatar scenario={scenario} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-ink-2 text-sm">{t.partner}</span>
            <span className="font-semibold leading-snug">
              {persona.name}, {persona.role}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <LevelBadge level={scenario.level} />
              <RegisterTag register={persona.register} />
            </span>
          </div>
        </div>
      )}

      <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5 text-sm">
        {!scenario.persona && (
          <>
            <dt className="font-semibold">{t.levelLabel}</dt>
            <dd>
              <LevelBadge level={scenario.level} />
            </dd>
          </>
        )}
        <dt className="font-semibold">{t.yourRole}</dt>
        <dd>{scenario.learnerRole}</dd>
      </dl>

      <section aria-labelledby={`${uid}-goals`} className="flex flex-col gap-2">
        <h3 id={`${uid}-goals`} className="font-semibold">
          {t.yourGoals}
        </h3>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-ink-2 marker:font-semibold marker:text-ink">
          {scenario.goals.map((g) => (
            <li key={g.id}>{g.text}</li>
          ))}
        </ol>
      </section>

      {(phrases.length > 0 || vocab.length > 0) && (
        <div className="flex flex-col gap-2">
          <Button
            variant="ghost"
            aria-expanded={showPhrases}
            aria-controls={phrasesId}
            onPress={() => setShowPhrases((v) => !v)}
            className="-mx-3 justify-start self-start px-3"
          >
            <ChevronDown
              aria-hidden="true"
              className={
                showPhrases ? "rotate-180 transition-transform duration-fast" : "transition-transform duration-fast"
              }
            />
            {showPhrases ? t.phrasesHide : t.phrasesShow}
          </Button>
          {showPhrases && (
            <div id={phrasesId} className="flex flex-col gap-3">
              {phrases.length > 0 && (
                <ul className="flex flex-col gap-1.5">
                  {phrases.map((p) => (
                    <li key={p} lang="de" className="rounded-md bg-surface-2 px-3 py-2 font-serif">
                      {p}
                    </li>
                  ))}
                </ul>
              )}
              {vocab.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="font-semibold text-sm">{t.vocabTitle}</span>
                  <ul className="flex flex-wrap gap-1.5">
                    {vocab.map((w) => (
                      <li key={w} lang="de" className="rounded-xs bg-surface-2 px-2 py-1 text-sm">
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {ai.configured ? (
        <>
          <div className="flex flex-col gap-2">
            <span id={`${uid}-diff`} className="font-semibold text-sm">
              {t.difficulty}
            </span>
            <SegmentedControl
              aria-labelledby={`${uid}-diff`}
              options={DIFFICULTIES}
              value={difficulty}
              onChange={setDifficulty}
              fullWidth
            />
          </div>
          <div className="flex flex-col gap-2">
            <span id={`${uid}-coach`} className="font-semibold text-sm">
              {t.coaching}
            </span>
            <SegmentedControl
              aria-labelledby={`${uid}-coach`}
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
          <Link href="/profil/ki" {...(onClose ? { onPress: onClose } : {})}>
            {t.aiSetup}
          </Link>
        </p>
      )}
    </div>
  );
}
