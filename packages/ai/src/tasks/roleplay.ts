// Role-play tasks (WS-04, contracts section 9): `roleplayTurn` streams the partner's reply, `roleplayCoach` returns a
// validated CoachResult. Request budget: one request per learner message. Goals and the stage come with the reply
// (the actor's hidden progress line), so the coach runs per turn only where the provider has room for it (local
// models) and otherwise once at the end.

import { type AIClient, type CoachResult, CoachResultSchema, type Scenario, type StreamEvent } from "@dt/core";
import {
  type ActorPromptInput,
  type CoachPromptInput,
  PROMPT_ID,
  buildActorMessages,
  buildCoachMessages,
  buildSimplerMessages,
  personaOf,
} from "../../prompts/roleplay/v1.js";

export { MAX_LEARNER_INPUT_CHARS, type Difficulty } from "../../prompts/roleplay/v1.js";
export const ROLEPLAY_PROMPT_ID = PROMPT_ID;
export const buildActorTurnMessages = buildActorMessages;
export { buildCoachMessages };

/** What the actor's progress line says, limited to the scenario's own goal and stage ids. */
export interface RoleplayProgress {
  goalsDone: string[];
  stageId?: string | undefined;
}

export interface RoleplayTurnInput extends ActorPromptInput {
  signal?: AbortSignal | undefined;
  /** Called once the reply is complete, when it carried a readable progress line. */
  onProgress?: ((progress: RoleplayProgress) => void) | undefined;
}

export interface RoleplayCoachInput extends CoachPromptInput {
  signal?: AbortSignal | undefined;
}

const MARKER_START = "[[";
const PROGRESS_RE = /\[\[\s*ziele\s*:([^|\]]*)(?:\|\s*phase\s*:([^\]]*))?\]\]?/i;

/**
 * The part of a (possibly unfinished) actor reply the learner sees: without the progress line and without a
 * "Name:" prefix. While streaming (`final` false) it holds back anything that could still turn into either, so the
 * visible text only ever grows.
 */
export function visiblePartnerText(raw: string, partnerName: string, final = false): string {
  let text = raw.replace(/^\s+/, "");
  const prefix = `${partnerName}:`;
  if (!final && text.length < prefix.length && prefix.startsWith(text)) return "";
  if (text.startsWith(prefix)) text = text.slice(prefix.length).replace(/^\s+/, "");
  const marker = text.indexOf(MARKER_START);
  if (marker !== -1) text = text.slice(0, marker);
  else if (!final && text.endsWith("[")) text = text.slice(0, -1);
  return final ? text.trim() : text;
}

/** Reads the progress line of a finished reply; null when the model left it out or mangled it. */
export function parseProgress(raw: string, scenario: Pick<Scenario, "goals" | "stages">): RoleplayProgress | null {
  const m = PROGRESS_RE.exec(raw);
  if (!m) return null;
  const known = new Set(scenario.goals.map((g) => g.id));
  const goalsDone = (m[1] ?? "")
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter((id) => known.has(id));
  const stage = (m[2] ?? "").trim();
  const stageId = scenario.stages?.some((s) => s.id === stage) ? stage : undefined;
  return { goalsDone: [...new Set(goalsDone)], stageId };
}

export async function* roleplayTurn(client: AIClient, input: RoleplayTurnInput): AsyncIterable<StreamEvent> {
  const name = personaOf(input.scenario).name;
  let raw = "";
  let shown = "";
  const flush = (final: boolean): StreamEvent | null => {
    const visible = visiblePartnerText(raw, name, final);
    if (visible.length <= shown.length || !visible.startsWith(shown)) return null;
    const delta = visible.slice(shown.length);
    shown = visible;
    return { type: "delta", text: delta };
  };

  for await (const event of client.stream(buildActorMessages(input), { temperature: 0.8, signal: input.signal })) {
    if (event.type === "delta") {
      raw += event.text;
      const delta = flush(false);
      if (delta) yield delta;
    } else if (event.type === "done") {
      const rest = flush(true);
      if (rest) yield rest;
      const progress = parseProgress(raw, input.scenario);
      if (progress) input.onProgress?.(progress);
      yield event;
    } else {
      yield event;
    }
  }
}

/** The partner's last turn again in simpler words ("Einfacher, bitte"): one request, only when asked. */
export async function* roleplaySimplify(
  client: AIClient,
  input: ActorPromptInput & { partnerText: string; signal?: AbortSignal | undefined },
): AsyncIterable<StreamEvent> {
  yield* client.stream(buildSimplerMessages(input), { temperature: 0.3, signal: input.signal });
}

export async function roleplayCoach(client: AIClient, input: RoleplayCoachInput): Promise<CoachResult> {
  return client.json<CoachResult>(buildCoachMessages(input), CoachResultSchema, {
    temperature: 0,
    signal: input.signal,
  });
}

/** Providers that run on the learner's computer: no request limits, so coaching after every message is free. */
const LOCAL_PROVIDERS = new Set(["ollama", "lmstudio"]);

/**
 * Default coaching mode for a provider. Free cloud tiers count requests per minute and per day, and coaching after
 * every message doubles them, so cloud providers coach once at the end ("session"); local models coach every turn.
 */
export function getRecommendedCoachingMode(providerId?: string): "turn" | "session" {
  return providerId && LOCAL_PROVIDERS.has(providerId) ? "turn" : "session";
}
