// Demo cases for /dev/feedback: learner answers from the deterministic gold set (evals/grader), graded live by
// @dt/grader (L0–L2, no lexicon, no AI). Plus one open writing task (the gold set has no open tasks) and one
// simulated AI result to show the "Vorschlag der KI" label.

import type { GradeResult, GradeTask, Level } from "@dt/core";
import { gradeSync } from "@dt/grader";
import { GoldFileSchema, type GoldTask, toGradeTask } from "@dt/grader/eval";
import goldJson from "../../../../../../evals/grader/gold-deterministic.json";

export interface DemoCase {
  id: string;
  title: string;
  /** Instruction and sentence the learner saw. */
  prompt: string;
  context?: string | undefined;
  task: GradeTask;
  answer: string;
  level: Level;
  result: GradeResult;
  /** Where the case comes from, shown under the title. */
  source: string;
}

/** Gold-set picks: task id, learner answer and the case title. */
export const GOLD_PICKS: readonly { taskId: string; answer: string; title: string }[] = [
  { taskId: "a2-rw-perfekt-kaufen", answer: "Ich habe ein Buch gekauft.", title: "Richtig" },
  {
    taskId: "a2-rw-weil",
    answer: "Weil ich in Wien studieren möchte, lerne ich Deutsch.",
    title: "Auch richtig: andere Wortstellung",
  },
  { taskId: "a1-rw-kein", answer: "Ich trinke keinen Kaffe.", title: "Tippfehler" },
  { taskId: "a2-ex-kleinen-wohnung", answer: "kleine", title: "Endung" },
  { taskId: "b1-rw-dass", answer: "Ich glaube, dass er kommt morgen.", title: "Wortstellung" },
  {
    taskId: "a2-rw-weil",
    answer: "Ich lerne Deutsch weil ich in Wien studieren möchte.",
    title: "Fehlendes Komma",
  },
  { taskId: "a2-rw-heute", answer: "Ich gehe heute ins Kino.", title: "Aufgabe nicht erfüllt" },
];

const gold = GoldFileSchema.parse(goldJson);

function promptOf(task: GoldTask): { prompt: string; context?: string | undefined } {
  if (task.type === "exact") return { prompt: task.prompt, context: task.context };
  if (task.type === "rewrite") return { prompt: task.instruction, context: task.source };
  return { prompt: task.prompt };
}

function goldCase(pick: (typeof GOLD_PICKS)[number], n: number): DemoCase {
  const g = gold.tasks.find((t) => t.id === pick.taskId);
  if (!g) throw new Error(`Gold task ${pick.taskId} not found`);
  if (!g.answers.some((a) => a.answer === pick.answer)) throw new Error(`Answer not in gold task ${pick.taskId}`);
  const task = toGradeTask(g);
  const result = gradeSync(task, pick.answer, { level: g.level, helperLang: "en" });
  return {
    id: `gold-${n}`,
    title: pick.title,
    ...promptOf(g),
    task,
    answer: pick.answer,
    level: g.level,
    result,
    source: `Gold-Set: ${g.id}`,
  };
}

const OPEN_TASK: GradeTask = {
  type: "open",
  exerciseId: "demo.schreiben#1",
  question: "Lade deine Freundin Amina zu deiner Party ein. Schreib: wann, wo, was es zu essen gibt.",
  rubricId: "message-a2",
  level: "A2",
  points: ["Party", "Uhrzeit", "Essen"],
};
const OPEN_ANSWER =
  "Liebe Amina, am Samstag mache ich eine Party. Kommst du? Sie beginnt um 19 Uhr. Ich koche Suppe, aber du kannst auch Kuchen mitbringen, weil ich keinen Ofen habe. Viele Grüße, Tomasz";

export function demoCases(): DemoCase[] {
  const cases = GOLD_PICKS.map(goldCase);
  cases.push({
    id: "open",
    title: "Offene Aufgabe mit Checkliste",
    prompt: OPEN_TASK.type === "open" ? OPEN_TASK.question : "",
    task: OPEN_TASK,
    answer: OPEN_ANSWER,
    level: "A2",
    result: gradeSync(OPEN_TASK, OPEN_ANSWER, { level: "A2", helperLang: "en" }),
    source: "Eigener Beispieltext (das Gold-Set hat keine offenen Aufgaben)",
  });
  const typo = cases.find((c) => c.title === "Tippfehler");
  if (typo) {
    cases.push({
      ...typo,
      id: "ai",
      title: "So erscheint ein KI-Vorschlag",
      result: { ...typo.result, layer: "ai" },
      source: "Simuliert: dieselbe Bewertung, als käme sie von der KI (es wird keine KI aufgerufen)",
    });
  }
  return cases;
}
