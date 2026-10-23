// Scenarios built on the device ("Freies Gespräch") and the offline helpers of a role-play: the question of the day and
// "Tipp" suggestions from the Redemittel, so help costs no AI request.

import type { Level, Scenario } from "@dt/core";
import { FREE_TOPICS, type FreeTopic } from "../strings.js";
import type { DailyQuestionMeta } from "./useScenarios.js";

export const FREE_PREFIX = "frei-";
export const DAILY_TOPIC = "tagesfrage";

/** The question of the day: the same all day, the next one tomorrow. */
export function dailyQuestionFor(questions: readonly DailyQuestionMeta[], now = new Date()): DailyQuestionMeta | null {
  if (questions.length === 0) return null;
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  return questions[day % questions.length] ?? null;
}

/**
 * A free conversation with Lena, a fictional partner in a language café, on a topic or the question of the day.
 * Ids look like "frei-reisen" or "frei-tagesfrage"; the level comes from the learner's choice.
 */
export function freeTalkScenario(topicId: string, level: Level, daily: DailyQuestionMeta | null): Scenario | undefined {
  const topic: FreeTopic | undefined =
    topicId === DAILY_TOPIC && daily
      ? { id: DAILY_TOPIC, title: "Frage des Tages", description: daily.question, opening: daily.question }
      : FREE_TOPICS.find((x) => x.id === topicId);
  if (!topic) return undefined;
  return {
    id: `${FREE_PREFIX}${topic.id}`,
    level,
    group: "frei",
    type: "dialog",
    title: topic.title,
    situation: `Du triffst Lena in einem Sprachcafé. Ihr unterhaltet euch locker: ${topic.description}.`,
    learnerRole: "Du selbst",
    persona: {
      name: "Lena",
      role: "Gesprächspartnerin im Sprachcafé",
      register: "du",
      traits: ["neugierig", "herzlich", "erzählt gern auch von sich"],
      speakingStyle: "Locker und freundlich, stellt Nachfragen und teilt eigene kleine Erlebnisse.",
      opening: topic.opening,
    },
    goals: [
      { id: "g1", text: "Von dir erzählen" },
      { id: "g2", text: "Deine Meinung sagen und begründen" },
      { id: "g3", text: "Lena eine Frage stellen" },
    ],
    stages: [
      { id: "einstieg", goalIds: ["g1"] },
      { id: "vertiefen", goalIds: ["g2", "g3"], complication: "Lena sieht eine Sache anders und sagt das freundlich." },
    ],
    redemittel: ["s_meinung", "s_erfahr", "s_nachfr"],
    source: { kind: "original", license: "proprietary-own" },
  };
}

/** A Redemittel line with practice gaps ("[richtig|falsch|falsch]") as plain text: the first option is right. */
export function resolveGaps(text: string): string {
  return text.replace(/\[([^|\]]*)(?:\|[^\]]*)?\]/g, "$1");
}

export interface RedemittelData {
  items: readonly { categoryId: string; text: string }[];
}

/**
 * Up to three suggestions for the current goal: the scenario's example line first (at the start), then Redemittel of
 * the scenario's categories, rotated by the goal so each step shows different ones.
 */
export function offlineHints(
  scenario: Pick<Scenario, "redemittel" | "example">,
  redemittel: RedemittelData | null,
  step: number,
  isStart: boolean,
): string[] {
  const out: string[] = [];
  if (isStart && scenario.example) out.push(scenario.example);
  const pool = (redemittel?.items ?? [])
    .filter((i) => scenario.redemittel.includes(i.categoryId))
    .map((i) => resolveGaps(i.text));
  for (let i = 0; i < pool.length && out.length < 3; i++) {
    const line = pool[(step * 3 + i) % pool.length];
    if (line && !out.includes(line)) out.push(line);
  }
  return out;
}

/**
 * The phrases a learner can prepare before a role-play: the scenario's example line, then every Redemittel of its
 * categories, without duplicates, at most `max`.
 */
export function briefingPhrases(
  scenario: Pick<Scenario, "redemittel" | "example">,
  redemittel: RedemittelData | null,
  max = 6,
): string[] {
  const out: string[] = [];
  if (scenario.example) out.push(scenario.example);
  for (const item of redemittel?.items ?? []) {
    if (out.length >= max) break;
    if (!scenario.redemittel.includes(item.categoryId)) continue;
    const line = resolveGaps(item.text);
    if (!out.includes(line)) out.push(line);
  }
  return out;
}

const TITLES = new Set(["frau", "herr", "dr.", "prof."]);

/** One or two letters for a partner's avatar: "Frau Becker" → "B", "Lukas" → "L", "Anna Roth" → "AR". */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const titled = words.length > 1 && TITLES.has(words[0]?.toLowerCase() ?? "");
  const parts = titled ? words.slice(-1) : words.slice(0, 2);
  return parts.map((w) => w.charAt(0).toUpperCase()).join("");
}
