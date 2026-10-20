// "Fehler melden" (WS-03 task 3.9 without AI): a prefilled GitHub issue URL. The app makes no network call; the
// learner opens the link, reads the report and decides whether to send it. No personal data: only the exercise,
// the answer the learner typed and what the grader said.

import type { GradeResult, GradeTask, Level } from "@dt/core";
import { type AppealEvent, expectedAnswers } from "@dt/grader";

/** New-issue page of the project repository. */
export const ISSUE_URL = "https://github.com/zixxpng/deutsch-trainer/issues/new";

/** GitHub accepts long URLs, browsers and proxies not always; the answer is cut well below that. */
const MAX_ANSWER = 400;

export interface ReportInput {
  task?: GradeTask | undefined;
  answer: string;
  result: GradeResult;
  level?: Level | undefined;
  appeal?: AppealEvent | undefined;
}

const quote = (s: string) => `„${s}“`;

function clip(s: string): string {
  return s.length > MAX_ANSWER ? `${s.slice(0, MAX_ANSWER)} …` : s;
}

/** Title and body of the report (German, like the content it is about). */
export function reportText({ task, answer, result, level, appeal }: ReportInput): { title: string; body: string } {
  const id = task && "exerciseId" in task && task.exerciseId ? task.exerciseId : undefined;
  const expected = task ? expectedAnswers(task) : [];
  const tags = [...new Set(result.errors.map((e) => e.tag))];
  const lines = [
    "Meine Antwort wurde als falsch bewertet, ich halte sie für richtig.",
    "",
    `- Übung: ${id ?? "ohne ID"}${task ? ` (${task.type})` : ""}`,
    ...(level ? [`- Niveau: ${level}`] : []),
    ...(task?.type === "rewrite" ? [`- Aufgabe: ${task.instruction}`, `- Ausgangssatz: ${quote(task.source)}`] : []),
    ...(expected.length ? [`- Lösungen in der Übung: ${expected.slice(0, 5).map(quote).join(", ")}`] : []),
    `- Meine Antwort: ${quote(clip(answer))}`,
    `- Bewertung: ${result.verdict} (${result.layer}${tags.length ? `, ${tags.join(", ")}` : ""})`,
    ...(appeal ? ["- In der App als „auch richtig“ gezählt."] : []),
    "",
    "Warum ich sie für richtig halte (optional):",
    "",
  ];
  return { title: `Antwort auch richtig? ${id ?? task?.type ?? "Übung"}`, body: lines.join("\n") };
}

/** The prefilled new-issue URL; `base` replaces the repository (forks, tests). */
export function reportUrl(input: ReportInput, base: string = ISSUE_URL): string {
  const { title, body } = reportText(input);
  const url = new URL(base);
  url.searchParams.set("title", title);
  url.searchParams.set("body", body);
  return url.toString();
}
