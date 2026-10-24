// Prompt "roleplay", version 1 (WS-04). Two prompts on top of AIClient:
// - actor: the partner's next turn, streamed, in character. It ends with a hidden progress line
//   ("[[ziele: g1, g2 | phase: s1]]") so goals tick and stages advance without a second request per turn.
// - coach: strict JSON (CoachResult) for one learner message ("turn") or the whole conversation ("session").
// Instructions are in English (open models follow English instructions most reliably); the dialogue is German.
// Versioned: change the wording in a new file (v2.ts) and bump PROMPT_ID.

import type { ChatMessage, CoachState, HelperLang, Level, Scenario } from "@dt/core";
import { LANGUAGE_NAMES } from "../translate/v1.js";

export const PROMPT_ID = "roleplay/v1";

/** Longest learner message the app sends (safety rule 4.6; the input field stops there too). */
export const MAX_LEARNER_INPUT_CHARS = 600;

/** Turns of history the actor sees; older turns are dropped (the progress line carries what was achieved). */
export const ACTOR_HISTORY_TURNS = 16;

/** Turns of history the coach sees in "turn" mode (just enough context for one message). */
export const COACH_TURN_HISTORY = 4;

/** Turns the session coach sees: a long conversation is cut at the start, where the small talk is. */
export const COACH_SESSION_HISTORY = 40;

export type Difficulty = "einfach" | "normal" | "herausfordernd";

export interface ActorPromptInput {
  scenario: Scenario;
  messages: ChatMessage[];
  level: Level;
  state?: CoachState | undefined;
  difficulty?: Difficulty | undefined;
}

export interface CoachPromptInput {
  scenario: Scenario;
  messages: ChatMessage[];
  level: Level;
  helperLang?: HelperLang | undefined;
  mode: "turn" | "session";
}

const FALLBACK_PERSONA: NonNullable<Scenario["persona"]> = {
  name: "Gesprächspartner",
  role: "Gesprächspartner",
  register: "Sie",
  traits: ["aufmerksam", "freundlich"],
  speakingStyle: "Spricht klar und natürlich.",
  opening: "Guten Tag.",
};

const LEVEL_RULES: Readonly<Record<Level, string>> = {
  A1: "A1: very short sentences (max. 8 words), present tense and Perfekt only, the 1000 most frequent words. No idioms, no particles.",
  A2: "A2: short sentences (max. 12 words), simple subordinate clauses with weil/dass/wenn, everyday words. Few particles.",
  B1: "B1: everyday speed, common particles (ja, mal, doch), some contractions (gibt's, hab ich).",
  B2: "B2: natural speed, idioms and opinions, particles and contractions (halt, eben, 'ne).",
  C1: "C1: nuance, register shifts, idiomatic and precise; push back with arguments.",
  C2: "C2: like a native speaker, with full nuance and idiom.",
};

const DIFFICULTY_RULES: Readonly<Record<Difficulty, string>> = {
  einfach: "Make it easier than usual: shorter sentences, the simplest words, be patient and helpful.",
  normal: "",
  herausfordernd: "Make it harder than usual: be less cooperative, ask for details and justifications.",
};

/** The persona the prompts use (scenarios without one get a neutral partner). */
export function personaOf(scenario: Scenario): NonNullable<Scenario["persona"]> {
  return scenario.persona ?? FALLBACK_PERSONA;
}

/**
 * Chat APIs (Gemini in particular) expect the conversation to start with the user. The partner opens every
 * role-play, so a short scene cue goes first.
 */
function startsWithUser(history: ChatMessage[]): ChatMessage[] {
  if (history[0]?.role === "user") return history;
  return [{ role: "user", content: "(Die Szene beginnt.)" }, ...history];
}

function capLearner(m: ChatMessage): ChatMessage {
  return m.role === "user" && m.content.length > MAX_LEARNER_INPUT_CHARS
    ? { ...m, content: m.content.slice(0, MAX_LEARNER_INPUT_CHARS) }
    : m;
}

export function buildActorMessages(input: ActorPromptInput): ChatMessage[] {
  const { scenario, messages, level, state, difficulty = "normal" } = input;
  const persona = personaOf(scenario);
  const stages = scenario.stages ?? [];
  const stage = stages.find((s) => s.id === state?.stageId) ?? stages[0];
  const done = new Set(state?.goalsDone ?? []);
  const goals = scenario.goals.map((g) => `- ${g.id}: ${g.text}${done.has(g.id) ? " (done)" : ""}`).join("\n");
  const allDone = scenario.goals.length > 0 && scenario.goals.every((g) => done.has(g.id));

  const system = [
    `You play "${persona.name}" (${persona.role}) in a spoken German role-play with a language learner.`,
    `Address the learner with "${persona.register}" and never switch.`,
    `Personality: ${persona.traits.join(", ")}. Speaking style: ${persona.speakingStyle}`,
    persona.hiddenAgenda ? `Your own agenda (bring it in naturally, never announce it): ${persona.hiddenAgenda}` : "",
    "",
    `Scene: ${scenario.title}. ${scenario.situation}`,
    `The learner plays: ${scenario.learnerRole}`,
    stage?.complication ? `Current development (bring it in now if you have not yet): ${stage.complication}` : "",
    state?.summary ? `Earlier in the conversation: ${state.summary}` : "",
    "",
    "The learner's goals (they try to reach them; help the conversation get there, never list them):",
    goals,
    allDone ? "All goals are reached: bring the conversation to a natural, friendly close." : "",
    "",
    `Language level ${level}. ${LEVEL_RULES[level]}`,
    scenario.levelConstraints ? `Also: ${scenario.levelConstraints}` : "",
    DIFFICULTY_RULES[difficulty],
    "",
    "How to talk:",
    "- 1 to 3 short sentences per turn, at most one question. Spoken German, not written German.",
    '- React to what the learner said first ("Oh, das tut mir leid.", "Ach so.", "Gut."), then continue.',
    "- Refer back to details the learner gave. Vary how you start your turns.",
    "- If the learner is lost (very short, English or off-topic answers), simplify and rephrase naturally.",
    "- Never correct the learner's German. You are the partner, not a teacher.",
    "- Stay in role. Always German. Never mention AI, exercises, goals or levels.",
    "- Off-topic or inappropriate requests: steer back to the scene, in role. Never ask for real personal data.",
    "",
    "Output format: your German turn as plain text (no name prefix, no quotes, no Markdown). Then one last line",
    "in exactly this form: [[ziele: <ids of all goals the learner has reached so far, comma-separated> | phase: <stage id>]]",
    `Example: [[ziele: ${scenario.goals
      .slice(0, 2)
      .map((g) => g.id)
      .join(", ")} | phase: ${stage?.id ?? "-"}]]. With no goal reached yet: [[ziele: | phase: ${stage?.id ?? "-"}]]`,
    stages.length > 0 ? `Stage ids: ${stages.map((s) => `${s.id} (goals ${s.goalIds.join(", ")})`).join("; ")}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");

  const history = messages.slice(-ACTOR_HISTORY_TURNS).map(capLearner);
  return [{ role: "system", content: system }, ...startsWithUser(history)];
}

function transcript(messages: ChatMessage[], partner: string): string {
  return messages
    .filter((m) => m.role !== "system")
    .map((m) => `${m.role === "user" ? "LEARNER" : partner}: ${capLearner(m).content}`)
    .join("\n");
}

export function buildCoachMessages(input: CoachPromptInput): ChatMessage[] {
  const { scenario, messages, level, helperLang, mode } = input;
  const lang = helperLang ? (LANGUAGE_NAMES[helperLang] ?? "English") : "German";
  const persona = personaOf(scenario);
  const goals = scenario.goals.map((g) => `- "${g.id}": ${g.text}`).join("\n");
  const stages = (scenario.stages ?? []).map((s) => `- "${s.id}": goals ${s.goalIds.join(", ")}`).join("\n");
  const history = messages.slice(-(mode === "turn" ? COACH_TURN_HISTORY : COACH_SESSION_HISTORY));
  const latest = [...history].reverse().find((m) => m.role === "user")?.content ?? "";

  const system = [
    `You are a precise, encouraging German teacher. The learner (level ${level}) did a role-play: "${scenario.title}".`,
    mode === "turn"
      ? "Check only the LEARNER's latest message."
      : "Check all LEARNER messages of the conversation and pick the most important errors (at most 6, recurring ones first).",
    "Goals:",
    goals,
    stages ? `Stages:\n${stages}` : "",
    "",
    "Return JSON with:",
    '- "corrections": real errors only (grammar, word choice, register). Each: "text" = the exact wrong words copied from',
    '  the learner\'s message, "start"/"end" = 0-based character offsets in that message, "suggestion" = the corrected',
    `  words, "severity" = "minor" | "major", "tag" (e.g. "VERB.KONJUGATION", "KASUS.AKK_DAT", "WORTSTELLUNG.V2",`,
    `  "GENUS", "ENDUNG.ADJEKTIV", "WORTWAHL", "RECHTSCHREIBUNG"), "message" = one short explanation in ${lang}.`,
    "  Do not flag colloquial but correct German. An empty list is fine.",
    `- "naturalAlternative": how a native speaker would say the ${mode === "turn" ? "message" : "weakest message"}, at level ${level}.`,
    '- "goalsDone": ids of the goals the learner has reached so far.',
    '- "stageId": the current stage id.',
    `- "hints": ${mode === "turn" ? `3 short, different German replies the learner could say next, at level ${level}` : "an empty list"}.`,
  ]
    .filter(Boolean)
    .join("\n");

  const body =
    mode === "turn"
      ? `Conversation:\n${transcript(history, persona.name)}\n\nLatest LEARNER message:\n${capLearner({ role: "user", content: latest }).content}`
      : `Conversation:\n${transcript(history, persona.name)}`;

  return [
    { role: "system", content: system },
    { role: "user", content: body },
  ];
}

/** Rewrite request for "Einfacher, bitte": the partner's last turn again, simpler. */
export function buildSimplerMessages(input: ActorPromptInput & { partnerText: string }): ChatMessage[] {
  const persona = personaOf(input.scenario);
  return [
    {
      role: "system",
      content: [
        `You are "${persona.name}" in a German role-play. The learner (level ${input.level}) did not understand your last turn.`,
        `Say the same thing again, much simpler: ${LEVEL_RULES.A1} Keep "${persona.register}". Same meaning, same question.`,
        "Reply with the German text only (no quotes, no explanations).",
      ].join("\n"),
    },
    { role: "user", content: input.partnerText },
  ];
}
