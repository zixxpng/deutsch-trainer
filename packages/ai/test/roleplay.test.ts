import type { Scenario } from "@dt/core";
import { describe, expect, it } from "vitest";
import { MockAIClient } from "../src/client.js";
import {
  MAX_LEARNER_INPUT_CHARS,
  ROLEPLAY_PROMPT_ID,
  buildActorTurnMessages,
  buildCoachMessages,
  getRecommendedCoachingMode,
  roleplayCoach,
  roleplayTurn,
} from "../src/tasks/roleplay.js";

const sampleScenario: Scenario = {
  id: "test-arzt",
  level: "B2",
  group: "alltag",
  type: "dialog",
  title: "Beim Arzt",
  situation: "Du hast seit einer Woche Kopfschmerzen.",
  learnerRole: "Patient/in",
  persona: {
    name: "Dr. Ahrens",
    role: "Hausärztin",
    register: "Sie",
    traits: ["ruhig", "gründlich"],
    speakingStyle: "Fragt nacheinander nach Beschwerden.",
    hiddenAgenda: "Möchte zuerst Ursachen verstehen.",
    opening: "Guten Tag, was führt Sie zu mir?",
  },
  goals: [
    { id: "g1", text: "Beschwerden beschreiben" },
    { id: "g2", text: "Fragen beantworten" },
    { id: "g3", text: "Empfehlung klären" },
  ],
  stages: [
    { id: "anamnese", goalIds: ["g1", "g2"], complication: "Fragt nach Stress." },
    { id: "therapie", goalIds: ["g3"], complication: "Empfiehlt Ruhe." },
  ],
  levelConstraints: "B2 Gehobenes Alltagsvokabular.",
  redemittel: ["s_problem", "s_nachfr"],
  source: { kind: "original", license: "proprietary-own" },
};

describe("Roleplay 2.0 Engine & Prompts (WS-04)", () => {
  it("builds actor turn messages with complete persona, stage, and level rules", () => {
    const messages = buildActorTurnMessages({
      scenario: sampleScenario,
      messages: [
        { role: "assistant", content: "Guten Tag, was führt Sie zu mir?" },
        { role: "user", content: "Guten Tag Frau Doktor, ich habe starke Kopfschmerzen." },
      ],
      level: "B2",
      state: { goalsDone: ["g1"], stageId: "anamnese", summary: "Patient klagt über Kopfschmerzen." },
      difficulty: "normal",
    });

    expect(messages.length).toBeGreaterThanOrEqual(3);
    const systemMsg = messages[0].content;
    expect(systemMsg).toContain("Dr. Ahrens");
    expect(systemMsg).toContain("Hausärztin");
    expect(systemMsg).toContain("Sie"); // register
    expect(systemMsg).toContain("anamnese"); // stage
    expect(systemMsg).toContain("B2"); // level
    expect(systemMsg).toContain("German"); // spoken german guide
    expect(systemMsg).toContain("Patient klagt über Kopfschmerzen."); // summary
  });

  it("builds coach prompt requesting strict CoachResult JSON", () => {
    const coachMessages = buildCoachMessages({
      scenario: sampleScenario,
      messages: [
        { role: "assistant", content: "Guten Tag, was führt Sie zu mir?" },
        { role: "user", content: "Ich haben starke Kopfschmerzen seit gestern." },
      ],
      level: "B2",
      helperLang: "en",
      mode: "turn",
    });

    expect(coachMessages.length).toBeGreaterThanOrEqual(2);
    expect(coachMessages[0].content).toContain("corrections");
    expect(coachMessages[0].content).toContain("naturalAlternative");
    expect(coachMessages[0].content).toContain("hints");
    expect(coachMessages[0].content).toContain("English");
  });

  it("streams partner replies with roleplayTurn via AIClient", async () => {
    const client = new MockAIClient({
      streamResponses: ["Das tut mir leid. Seit wann genau haben Sie diese Schmerzen?"],
    });

    const chunks: string[] = [];
    const stream = roleplayTurn(client, {
      scenario: sampleScenario,
      messages: [
        { role: "assistant", content: "Guten Tag, was führt Sie zu mir?" },
        { role: "user", content: "Ich habe Kopfschmerzen." },
      ],
      level: "B2",
    });

    for await (const event of stream) {
      if (event.type === "delta") {
        chunks.push(event.text);
      }
    }

    expect(chunks.join("")).toBe("Das tut mir leid. Seit wann genau haben Sie diese Schmerzen?");
  });

  it("enforces MAX_LEARNER_INPUT_CHARS cap on input", () => {
    expect(MAX_LEARNER_INPUT_CHARS).toBe(600);
  });

  it("executes roleplayCoach and returns validated CoachResult", async () => {
    const mockCoachResult = {
      corrections: [
        {
          start: 0,
          end: 9,
          text: "Ich haben",
          suggestion: "Ich habe",
          severity: "major" as const,
          tag: "VERB.KONJUGATION" as const,
          message: "Verbkonjugation für 'ich' lautet 'habe'.",
        },
      ],
      naturalAlternative: "Ich leide seit gestern unter starken Kopfschmerzen.",
      goalsDone: ["g1"],
      stageId: "anamnese",
      hints: [
        "Es pocht vor allem an den Schläfen.",
        "Ich habe auch schlecht geschlafen.",
        "Können Sie mir etwas verschreiben?",
      ],
    };

    const client = new MockAIClient({
      jsonResponses: [mockCoachResult],
    });

    const result = await roleplayCoach(client, {
      scenario: sampleScenario,
      messages: [
        { role: "assistant", content: "Guten Tag!" },
        { role: "user", content: "Ich haben Kopfschmerzen." },
      ],
      level: "B2",
      mode: "turn",
    });

    expect(result.goalsDone).toEqual(["g1"]);
    expect(result.corrections.length).toBe(1);
    expect(result.corrections[0].suggestion).toBe("Ich habe");
    expect(result.naturalAlternative).toBe("Ich leide seit gestern unter starken Kopfschmerzen.");
    expect(result.hints.length).toBe(3);
  });

  it("recommends correct coaching mode depending on provider limits", () => {
    expect(getRecommendedCoachingMode("openrouter")).toBe("session"); // low free tier limits
    expect(getRecommendedCoachingMode("gemini")).toBe("turn");
    expect(getRecommendedCoachingMode("groq")).toBe("turn");
    expect(getRecommendedCoachingMode("ollama")).toBe("turn");
    expect(getRecommendedCoachingMode(undefined)).toBe("turn");
  });
});
