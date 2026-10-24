// End of a role-play: goals reached, the coach's corrections (with "Als Karteikarte merken") and the transcript.
// Honest: the headline says how many goals were reached, offline modes never claim the German was checked.

import type { GradeError, Scenario } from "@dt/core";
import { Button, ButtonLink, SkeletonText, showToast } from "@dt/ui";
import { BookmarkCheck, BookmarkPlus, ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { useState } from "react";
import { usePlatformReady } from "../../../platform/index.js";
import type { Msg } from "../session/useRoleplay.js";
import { t } from "../strings.js";
import { GoalList } from "./GoalList.js";

export type ReportState =
  | { status: "busy" }
  | { status: "ready"; corrections: GradeError[]; checked: boolean; coachFailed: boolean };

/** Where saved corrections wait for the flashcards (WS-07 imports them; no addCard API exists yet). */
const CARD_INBOX_KEY = "sprechen.cardInbox";

export interface RoleplayReportProps {
  scenario: Scenario;
  goalsDone: readonly string[];
  report: ReportState;
  hasAI: boolean;
  transcript: readonly Msg[];
  partnerName: string;
  onRestart: () => void;
}

export function RoleplayReport({
  scenario,
  goalsDone,
  report,
  hasAI,
  transcript,
  partnerName,
  onRestart,
}: RoleplayReportProps) {
  const platform = usePlatformReady();
  const [showTranscript, setShowTranscript] = useState(false);
  const [saved, setSaved] = useState<Set<string>>(new Set());

  if (report.status === "busy") {
    return (
      <div aria-busy="true" className="flex flex-col gap-4 py-6">
        <output className="text-ink-2">{t.reportBusy}</output>
        <SkeletonText lines={5} />
      </div>
    );
  }

  const total = scenario.goals.length;
  const reached = scenario.goals.filter((g) => goalsDone.includes(g.id)).length;

  const saveCard = async (err: GradeError) => {
    const key = `${err.text}→${err.suggestion ?? ""}`;
    try {
      if (platform) {
        const prev = await platform.store.settings.get(CARD_INBOX_KEY);
        const list = Array.isArray(prev) ? prev : [];
        await platform.store.settings.set(CARD_INBOX_KEY, [
          ...list,
          {
            front: err.text,
            back: err.suggestion ?? "",
            note: err.message,
            scenarioId: scenario.id,
            level: scenario.level,
            ts: Date.now(),
          },
        ]);
      }
      setSaved((s) => new Set(s).add(key));
      showToast({ title: t.savedCardToast, tone: "ok" });
    } catch {
      showToast({ title: t.aiFailed, tone: "bad" });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-ink-2">{t.reportLead(scenario.title)}</p>
        <h2 className="type-title">{reached === total ? t.reportAllGoals : t.reportSomeGoals(reached, total)}</h2>
      </header>

      <section aria-labelledby="rep-goals" className="flex flex-col gap-2 rounded-lg bg-surface p-5 shadow-card">
        <h3 id="rep-goals" className="type-heading">
          {t.reportGoals}
        </h3>
        <GoalList scenario={scenario} goalsDone={goalsDone} />
      </section>

      <section aria-labelledby="rep-corr" className="flex flex-col gap-3 rounded-lg bg-surface p-5 shadow-card">
        <h3 id="rep-corr" className="type-heading">
          {t.reportCorrections}
        </h3>
        {!hasAI && <p className="text-ink-2">{t.reportNoAi}</p>}
        {hasAI && report.coachFailed && <p className="text-ink-2">{t.reportCoachFailed}</p>}
        {hasAI && report.checked && report.corrections.length === 0 && <p>{t.reportNoCorrections}</p>}
        {report.corrections.length > 0 && (
          <ul className="flex flex-col gap-3">
            {report.corrections.map((c) => {
              const key = `${c.text}→${c.suggestion ?? ""}`;
              const isSaved = saved.has(key);
              return (
                <li
                  key={key}
                  className="flex flex-col gap-2 rounded-md bg-surface-2 p-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="font-serif text-lg" lang="de">
                      <span className="text-bad line-through">{c.text}</span>
                      <span aria-hidden="true"> → </span>
                      <span className="sr-only"> richtig: </span>
                      <strong className="text-ok">{c.suggestion}</strong>
                    </p>
                    <p className="text-ink-2 text-sm">{c.message}</p>
                  </div>
                  <Button
                    variant="raised"
                    isDisabled={isSaved}
                    onPress={() => void saveCard(c)}
                    className="shrink-0 self-start px-3 text-sm"
                  >
                    {isSaved ? <BookmarkCheck aria-hidden="true" /> : <BookmarkPlus aria-hidden="true" />}
                    {isSaved ? t.savedCard : t.saveCard}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="flex flex-col rounded-lg bg-surface shadow-card">
        <Button
          variant="ghost"
          aria-expanded={showTranscript}
          onPress={() => setShowTranscript((v) => !v)}
          className="justify-between px-4"
        >
          {t.transcript(transcript.length)}
          {showTranscript ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </Button>
        {showTranscript && (
          <ol className="flex flex-col gap-3 px-4 pt-1 pb-4">
            {transcript.map((m) => (
              <li key={m.id} className="flex flex-col gap-0.5">
                <span className="font-semibold text-ink-2 text-sm">{m.from === "learner" ? t.you : partnerName}</span>
                <span className="whitespace-pre-line font-serif" lang="de">
                  {m.text}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <ButtonLink variant="secondary" href="/sprechen">
          {t.toHub}
        </ButtonLink>
        <Button onPress={onRestart}>
          <RotateCcw aria-hidden="true" />
          {t.again}
        </Button>
      </div>
    </div>
  );
}
