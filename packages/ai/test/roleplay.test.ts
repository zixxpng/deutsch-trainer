import type { Scenario } from "@dt/core";
import { describe, expect, it } from "vitest";
import { MockAIClient } from "../src/client.js";
import { pickLiteModel } from "../src/presets.js";
import {
  MAX_LEARNER_INPUT_CHARS,
  buildActorTurnMessages,
  buildCoachMessages,
  getRecommendedCoachingMode,
  parseProgress,
  roleplayCoach,
  roleplayTurn,
  visiblePartnerText,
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
    const systemMsg = messages[0]?.content ?? "";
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
    expect(coachMessages[0]?.content).toContain("corrections");
    expect(coachMessages[0]?.content).toContain("naturalAlternative");
    expect(coachMessages[0]?.content).toContain("hints");
    expect(coachMessages[0]?.content).toContain("English");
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
    expect(result.corrections[0]?.suggestion).toBe("Ich habe");
    expect(result.naturalAlternative).toBe("Ich leide seit gestern unter starken Kopfschmerzen.");
    expect(result.hints.length).toBe(3);
  });

  it("coaches every turn only on local providers (cloud free tiers count requests)", () => {
    expect(getRecommendedCoachingMode("openrouter")).toBe("session");
    expect(getRecommendedCoachingMode("gemini")).toBe("session");
    expect(getRecommendedCoachingMode("groq")).toBe("session");
    expect(getRecommendedCoachingMode("ollama")).toBe("turn");
    expect(getRecommendedCoachingMode("lmstudio")).toBe("turn");
    expect(getRecommendedCoachingMode(undefined)).toBe("session");
  });

  it("starts the actor history with a user turn (Gemini rejects a model turn first)", () => {
    const messages = buildActorTurnMessages({
      scenario: sampleScenario,
      messages: [{ role: "assistant", content: "Guten Tag, was führt Sie zu mir?" }],
      level: "B2",
    });
    expect(messages.map((m) => m.role)).toEqual(["system", "user", "assistant"]);
  });

  it("asks the actor for the progress line with the scenario's goal and stage ids", () => {
    const system = buildActorTurnMessages({ scenario: sampleScenario, messages: [], level: "B2" })[0]?.content ?? "";
    expect(system).toContain("[[ziele:");
    expect(system).toContain("g1");
    expect(system).toContain("therapie");
  });

  it("caps the learner's message at MAX_LEARNER_INPUT_CHARS", () => {
    const long = "a".repeat(MAX_LEARNER_INPUT_CHARS + 50);
    const messages = buildActorTurnMessages({
      scenario: sampleScenario,
      messages: [{ role: "user", content: long }],
      level: "B2",
    });
    expect(messages.at(-1)?.content.length).toBe(MAX_LEARNER_INPUT_CHARS);
  });

  it("sends the coach one transcript message and names the latest learner message in turn mode", () => {
    const coach = buildCoachMessages({
      scenario: sampleScenario,
      messages: [
        { role: "assistant", content: "Guten Tag!" },
        { role: "user", content: "Ich haben Kopfschmerzen." },
      ],
      level: "B2",
      mode: "turn",
    });
    expect(coach.map((m) => m.role)).toEqual(["system", "user"]);
    expect(coach[1]?.content).toContain("Dr. Ahrens: Guten Tag!");
    expect(coach[1]?.content).toContain("Latest LEARNER message:\nIch haben Kopfschmerzen.");
  });
});

describe("roleplay progress line", () => {
  it("hides the progress line and a name prefix from the visible text", () => {
    expect(visiblePartnerText("Gern. Was darf es sein?\n[[ziele: g1 | phase: anamnese]]", "Dr. Ahrens", true)).toBe(
      "Gern. Was darf es sein?",
    );
    expect(visiblePartnerText("Dr. Ahrens: Setzen Sie sich.", "Dr. Ahrens", true)).toBe("Setzen Sie sich.");
  });

  it("holds back text that could still become the marker or the name while streaming", () => {
    expect(visiblePartnerText("Dr. Ah", "Dr. Ahrens")).toBe("");
    expect(visiblePartnerText("Gut. [", "Dr. Ahrens")).toBe("Gut. ");
    expect(visiblePartnerText("Gut. [[zie", "Dr. Ahrens")).toBe("Gut. ");
  });

  it("reads goals and stage, ignoring ids the scenario doesn't have", () => {
    expect(parseProgress("Ok.\n[[ziele: g1, g2, g9 | phase: therapie]]", sampleScenario)).toEqual({
      goalsDone: ["g1", "g2"],
      stageId: "therapie",
    });
    expect(parseProgress("[[ziele: | phase: unbekannt]]", sampleScenario)).toEqual({
      goalsDone: [],
      stageId: undefined,
    });
    expect(parseProgress("Kein Marker.", sampleScenario)).toBeNull();
  });

  it("streams the reply without the marker and reports progress once done", async () => {
    const client = new MockAIClient({
      streamResponses: ["Oh, das tut mir leid. Seit wann? [[ziele: g1 | phase: anamnese]]"],
    });
    let progress: unknown = null;
    let text = "";
    for await (const ev of roleplayTurn(client, {
      scenario: sampleScenario,
      messages: [{ role: "user", content: "Ich habe Kopfschmerzen." }],
      level: "B2",
      onProgress: (p) => {
        progress = p;
      },
    })) {
      if (ev.type === "delta") text += ev.text;
    }
    expect(text.trim()).toBe("Oh, das tut mir leid. Seit wann?");
    expect(progress).toEqual({ goalsDone: ["g1"], stageId: "anamnese" });
    expect(client.recordedStreamCalls).toHaveLength(1);
  });
});

describe("pickLiteModel", () => {
  const gemini = { id: "gemini", model: "gemini-3.8-flash" };
  it("picks the newest stable flash-lite the key lists", () => {
    const models = [
      "gemini-3.8-flash",
      "gemini-3.1-flash-lite",
      "gemini-3.5-flash-lite",
      "gemini-3.6-flash-lite-preview-09-2026",
      "gemini-flash-lite-latest",
      "gemini-3.5-flash-lite-tts",
    ];
    expect(pickLiteModel(gemini, models)).toBe("gemini-3.5-flash-lite");
  });

  it("falls back to an alias or preview only when there is no stable one", () => {
    expect(pickLiteModel(gemini, ["gemini-flash-lite-latest", "gemini-3.6-flash-lite-preview"])).toBe(
      "gemini-flash-lite-latest",
    );
  });

  it("keeps the chosen model when it already is light, or the provider has no light models", () => {
    expect(pickLiteModel({ id: "gemini", model: "gemini-3.5-flash-lite" }, ["gemini-3.6-flash-lite"])).toBeUndefined();
    expect(pickLiteModel({ id: "groq", model: "openai/gpt-oss-120b" }, ["gemini-3.5-flash-lite"])).toBeUndefined();
    expect(pickLiteModel(gemini, [])).toBeUndefined();
  });
});
