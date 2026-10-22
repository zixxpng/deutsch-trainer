// WS-04 Lane 4b: Roleplay 2.0 Prompts & Conversation Engine

import {
  type AIClient,
  type ChatMessage,
  type CoachResult,
  CoachResultSchema,
  type CoachState,
  type HelperLang,
  type Level,
  type Scenario,
  type StreamEvent,
} from "@dt/core";
import { LANGUAGE_NAMES } from "../../prompts/translate/v1.js";

export const ROLEPLAY_PROMPT_ID = "roleplay/v1";
export const MAX_LEARNER_INPUT_CHARS = 600;

export interface RoleplayTurnInput {
  scenario: Scenario;
  messages: ChatMessage[];
  level: Level;
  state?: CoachState | undefined;
  difficulty?: "einfach" | "normal" | "herausfordernd" | undefined;
  signal?: AbortSignal | undefined;
}

export interface RoleplayCoachInput {
  scenario: Scenario;
  messages: ChatMessage[];
  level: Level;
  helperLang?: HelperLang | undefined;
  mode: "turn" | "session";
  signal?: AbortSignal | undefined;
}

export function buildActorTurnMessages(input: RoleplayTurnInput): ChatMessage[] {
  const { scenario, messages, level, state, difficulty } = input;
  const persona = scenario.persona || {
    name: "Gesprächspartner",
    role: "Gesprächspartner",
    register: "Sie" as const,
    traits: ["aufmerksam", "freundlich"],
    speakingStyle: "Spricht klar und direkt auf den Lernenden ein.",
    opening: "Guten Tag.",
  };

  const activeStage = scenario.stages?.find((st) => st.id === state?.stageId) || scenario.stages?.[0];
  const goalsDoneText = (state?.goalsDone || []).join(", ") || "noch keine";

  const systemInstructions = [
    `You are roleplaying as "${persona.name}" (${persona.role}) in an interactive German conversation practice scenario.`,
    `Register: Always address the learner with "${persona.register}". Do NOT switch to ${persona.register === "du" ? "Sie" : "du"}.`,
    `Persona traits: ${persona.traits.join(", ")}.`,
    `Speaking style: ${persona.speakingStyle}`,
    persona.hiddenAgenda ? `Hidden motive / agenda: ${persona.hiddenAgenda}` : "",
    "",
    `Scenario title: "${scenario.title}"`,
    `Situation: "${scenario.situation}"`,
    `Learner role: "${scenario.learnerRole}"`,
    activeStage
      ? `Current conversation stage: "${activeStage.id}". Complication / development: "${activeStage.complication || ""}".`
      : "",
    `Scenario goals completed so far: [${goalsDoneText}].`,
    state?.summary ? `Conversation background summary so far: "${state.summary}"` : "",
    `Target CEFR Level: ${level}. ${scenario.levelConstraints || ""}`,
    difficulty === "einfach"
      ? "Adjustment: Speak slightly slower, use simpler everyday words and shorter sentences."
      : difficulty === "herausfordernd"
        ? "Adjustment: Speak at natural native speed with nuanced idioms and require precise answers."
        : "",
    "",
    "CRITICAL NATURALNESS RULES (Spoken German):",
    "1. Keep turns concise: 1 to 3 sentences maximum. Ask at most ONE question per turn.",
    "2. Spoken German authenticity: React with emotion/interest first (e.g. 'Oh, wirklich?', 'Alles klar.', 'Verstehe.') before delivering content.",
    level !== "A1" && level !== "A2"
      ? "3. Use natural spoken contractions (z.B. 'gibt's', 'hab ich', ''ne') and German modal particles (ja, mal, doch, halt, eben) appropriately."
      : "3. Use clear, simple sentence structures in the present tense or Perfekt.",
    "4. NEVER correct the learner's grammar or language in character. You are their conversation partner, NOT a teacher.",
    "5. NEVER break character, never lecture, never switch to English, and never mention that this is an AI, simulation, or exercise.",
    "6. SAFETY & PRIVACY: Never ask for real sensitive personal data (credit card, bank details, passwords, real street address). If the learner brings up off-topic or inappropriate subjects, redirect them politely and firmly back to the scenario situation in character.",
    "",
    "Reply ONLY with your next German dialogue turn in character. No markdown quotes or explanations.",
  ]
    .filter(Boolean)
    .join("\n");

  // Trim history to last 16 messages to stay fast and avoid token overflow
  const trimmedHistory = messages.slice(-16).map((m, idx, arr) => {
    if (m.role === "user" && idx === arr.length - 1 && m.content.length > MAX_LEARNER_INPUT_CHARS) {
      return { ...m, content: m.content.slice(0, MAX_LEARNER_INPUT_CHARS) };
    }
    return m;
  });

  return [
    { role: "system", content: systemInstructions },
    ...trimmedHistory,
  ];
}

export function buildCoachMessages(input: RoleplayCoachInput): ChatMessage[] {
  const { scenario, messages, level, helperLang, mode } = input;
  const langName = helperLang ? LANGUAGE_NAMES[helperLang] || "English" : "English";

  const goalsList = scenario.goals.map((g) => `- ID "${g.id}": "${g.text}"`).join("\n");
  const stagesList = (scenario.stages || []).map((s) => `- ID "${s.id}": goals [${s.goalIds.join(", ")}]`).join("\n");

  const systemInstructions = [
    `You are an expert pedagogical German language coach analyzing a learner's conversation at CEFR level ${level}.`,
    `Mode: ${mode === "turn" ? "Evaluate the learner's latest message" : "Evaluate the entire conversation session"}.`,
    `Scenario title: "${scenario.title}"`,
    `Scenario goals:`,
    goalsList,
    stagesList ? `Scenario stages:\n${stagesList}` : "",
    "",
    "Evaluate the learner's German carefully and produce a JSON object conforming exactly to this structure:",
    "{",
    '  "corrections": [',
    "    {",
    '      "start": 0,',
    '      "end": 9,',
    '      "text": "<exact verbatim substring quoted from the learner message>",',
    '      "suggestion": "<correct German replacement>",',
    '      "severity": "minor" | "major",',
    '      "tag": "VERB.KONJUGATION" | "KASUS.AKK_DAT" | "ENDUNG.ADJEKTIV" | "GENUS" | "WORTSTELLUNG.V2" | "WORTWAHL" | "RECHTSCHREIBUNG" | "SONSTIGES",',
    `      "message": "<brief explanation in ${langName} or German>"`,
    "    }",
    "  ],",
    '  "naturalAlternative": "<an authentic native-speaker phrasing of what the learner tried to say, matched to level ' + level + '>",',
    '  "goalsDone": ["<goal IDs from the list above that the learner has successfully achieved>"],',
    '  "stageId": "<active stage ID>",',
    '  "hints": [',
    '    "<suggestion 1 in German: a natural next sentence the learner could say>",',
    '    "<suggestion 2 in German: an alternative natural sentence>",',
    '    "<suggestion 3 in German: another natural sentence>"',
    "  ]",
    "}",
    "",
    "Rules:",
    "1. Only flag genuine grammatical, word choice, or register errors. Do not overcorrect natural colloquial phrasing.",
    "2. The 'text' field MUST be an exact verbatim substring from the learner's message, with accurate 0-based character offsets 'start' and 'end'.",
    "3. Provide exactly 3 helpful, level-appropriate 'hints' in authentic German.",
    "4. Output valid JSON only, without markdown fences or additional commentary.",
  ].join("\n");

  return [
    { role: "system", content: systemInstructions },
    ...messages.slice(-16),
  ];
}

export async function* roleplayTurn(
  client: AIClient,
  input: RoleplayTurnInput,
): AsyncIterable<StreamEvent> {
  const messages = buildActorTurnMessages(input);
  yield* client.stream(messages, {
    temperature: 0.8,
    signal: input.signal,
  });
}

export async function roleplayCoach(
  client: AIClient,
  input: RoleplayCoachInput,
): Promise<CoachResult> {
  const messages = buildCoachMessages(input);
  const result = await client.json<CoachResult>(messages, CoachResultSchema, {
    temperature: 0.1,
    signal: input.signal,
  });
  return result;
}

export function getRecommendedCoachingMode(providerId?: string): "turn" | "session" {
  // Low free-tier rate limits (like OpenRouter free 20 req/min or 50/day) default to "session"
  if (providerId === "openrouter") {
    return "session";
  }
  // Local models (Ollama, LM Studio) or high limits (Groq, Gemini) comfortably handle "turn"
  return "turn";
}
