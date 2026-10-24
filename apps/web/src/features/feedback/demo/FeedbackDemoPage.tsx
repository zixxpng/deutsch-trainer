// /dev/feedback: the feedback component fed by real grader output for gold-set answers (WS-03 task 3.11).
// Development only, like the /dev/ui gallery: not linked, noindex, its own lazy chunk.

import type { AppealEvent } from "@dt/grader";
import { PageHeader } from "@dt/ui";
import { useEffect, useId, useMemo, useState } from "react";
import { GradeFeedback } from "../GradeFeedback.js";
import { type DemoCase, demoCases } from "./cases.js";

function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.append(meta);
    return () => meta.remove();
  }, []);
}

function CaseSection({ c, onAppeal }: { c: DemoCase; onAppeal: (e: AppealEvent) => void }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg bg-surface shadow-card p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="type-subheading">
          {c.title}
        </h2>
        <p className="text-ink-2 text-sm">
          {c.source} · {c.level}
        </p>
      </div>
      <p className="font-semibold text-ink-2">{c.prompt}</p>
      {c.context && (
        <p className="type-sentence" lang="de">
          {c.context}
        </p>
      )}
      <GradeFeedback result={c.result} answer={c.answer} task={c.task} level={c.level} onAppeal={onAppeal} />
    </section>
  );
}

export function FeedbackDemoPage() {
  useNoIndex();
  const cases = useMemo(demoCases, []);
  const [log, setLog] = useState<AppealEvent[]>([]);
  const last = log[log.length - 1];
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-6 px-gutter py-6 md:py-10">
      <PageHeader
        title="Feedback"
        lead="Echte Ausgaben des Graders für Antworten aus dem Gold-Set: Markierungen, Korrektur, Warum, Checkliste und „Meine Antwort stimmt auch“. Nur für die Entwicklung."
      />
      <output className="rounded-md bg-surface-2 p-3 text-sm" aria-live="polite">
        {last
          ? `Aufgezeichnet: ${last.exerciseId ?? last.taskType} zählt als ${last.outcome.verdict} (vorher ${last.original.verdict}, Markierung ${last.meta.appeal}).`
          : "Noch keine Einsprüche aufgezeichnet."}
      </output>
      {cases.map((c) => (
        <CaseSection key={c.id} c={c} onAppeal={(e) => setLog((l) => [...l, e])} />
      ))}
    </div>
  );
}
