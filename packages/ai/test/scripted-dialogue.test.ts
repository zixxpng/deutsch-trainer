import { describe, expect, it } from "vitest";
import {
  type ScriptedDialogue,
  executeScriptedTurn,
  getScriptedDialogue,
  hasScriptedDialogue,
  normalizeLearnerText,
  runGuidedTurn,
} from "../src/tasks/scripted-dialogue.js";

describe("Scripted Dialogues & Offline Engine (WS-04)", () => {
  const sampleDialogue: ScriptedDialogue = {
    scenarioId: "test-dialogue",
    startNodeId: "start",
    nodes: {
      start: {
        id: "start",
        partnerLines: ["Guten Tag! Was kann ich für Sie tun?"],
        intents: [
          {
            id: "order_bread",
            keywords: ["brot", "brötchen", "baguette"],
            exampleAnswers: ["Ich hätte gern ein Brot.", "Drei Brötchen bitte."],
            feedback: "Sehr gut! Höflich und klar formuliert.",
            nextNodeId: "which_bread",
            goalsCompleted: ["g1"],
          },
          {
            id: "greeting_only",
            keywords: ["hallo", "guten tag", "morgen"],
            exampleAnswers: ["Guten Tag!"],
            feedback: "Schöne Begrüßung. Sag nun, was du bestellen möchtest.",
            nextNodeId: "order_prompt",
          },
        ],
        defaultNextNodeId: "confused_start",
        defaultFeedback: "Der Bäcker hat dich nicht ganz verstanden.",
        helpHints: ["Ich möchte zwei Brötchen, bitte.", "Haben Sie frisches Brot?"],
      },
      order_prompt: {
        id: "order_prompt",
        partnerLines: ["Gerne! Möchten Sie Brot, Brötchen oder Kuchen?"],
        intents: [
          {
            id: "choose_item",
            keywords: ["brot", "brötchen", "kuchen"],
            exampleAnswers: ["Ein Brot bitte.", "Zwei Brötchen."],
            nextNodeId: "which_bread",
            goalsCompleted: ["g1"],
          },
        ],
        defaultNextNodeId: "which_bread",
        helpHints: ["Ein Vollkornbrot bitte.", "Vier Brötchen."],
      },
      which_bread: {
        id: "which_bread",
        partnerLines: ["Sehr gern. Möchten Sie das Brot geschnitten haben?"],
        intents: [
          {
            id: "sliced_yes",
            keywords: ["ja", "bitte", "geschnitten"],
            exampleAnswers: ["Ja, bitte schneiden.", "Ja, gern."],
            nextNodeId: "anything_else",
            goalsCompleted: ["g2"],
          },
          {
            id: "sliced_no",
            keywords: ["nein", "im ganzen", "nicht"],
            exampleAnswers: ["Nein, danke, am Stück.", "Nein, nicht nötig."],
            nextNodeId: "anything_else",
            goalsCompleted: ["g2"],
          },
        ],
        defaultNextNodeId: "anything_else",
        helpHints: ["Ja, bitte geschnitten.", "Nein, danke."],
      },
      anything_else: {
        id: "anything_else",
        partnerLines: ["Kommt noch etwas dazu, oder war das alles?"],
        intents: [
          {
            id: "finish_order",
            keywords: ["das war alles", "das ist alles", "nein danke", "nichts mehr", "zahlen", "bezahlen"],
            exampleAnswers: ["Das war alles, danke.", "Nein, danke, ich möchte zahlen."],
            nextNodeId: "payment",
            goalsCompleted: ["g3"],
          },
        ],
        defaultNextNodeId: "payment",
        helpHints: ["Das ist alles, danke.", "Ich möchte bezahlen."],
      },
      payment: {
        id: "payment",
        partnerLines: ["Das macht dann 4 Euro 20. Zahlen Sie bar oder mit Karte?"],
        intents: [
          {
            id: "pay_cash",
            keywords: ["bar", "hier bitte"],
            exampleAnswers: ["Bar bitte, hier sind 5 Euro."],
            nextNodeId: "end",
            goalsCompleted: ["g4"],
          },
          {
            id: "pay_card",
            keywords: ["karte", "mit karte"],
            exampleAnswers: ["Mit Karte bitte."],
            nextNodeId: "end",
            goalsCompleted: ["g4"],
          },
        ],
        defaultNextNodeId: "end",
        helpHints: ["Bar, bitte.", "Mit Karte, bitte."],
      },
      confused_start: {
        id: "confused_start",
        partnerLines: ["Wie bitte? Suchen Sie etwas Bestimmtes aus unserer Bäckerei?"],
        intents: [
          {
            id: "retry_order",
            keywords: ["brot", "brötchen"],
            exampleAnswers: ["Ich möchte ein Brot."],
            nextNodeId: "which_bread",
            goalsCompleted: ["g1"],
          },
        ],
        defaultNextNodeId: "which_bread",
        helpHints: ["Ich hätte gern ein Brot."],
      },
      end: {
        id: "end",
        partnerLines: ["Vielen Dank und einen schönen Tag noch! Auf Wiedersehen!"],
        intents: [],
        defaultNextNodeId: "end",
        helpHints: ["Danke, Ihnen auch!", "Auf Wiedersehen!"],
        isEnd: true,
      },
    },
  };

  it("normalizes learner text accurately", () => {
    expect(normalizeLearnerText("  Guten Tag! Ich hätte gerne ein Brot... ")).toBe(
      "guten tag ich haette gerne ein brot",
    );
    expect(normalizeLearnerText("Zwei Brötchen, bitte!")).toBe("zwei broetchen bitte");
  });

  it("advances through dialogue nodes on intent match", () => {
    const res1 = executeScriptedTurn(sampleDialogue, "start", "Ich hätte gern ein Brot bitte.");
    expect(res1.nextNodeId).toBe("which_bread");
    expect(res1.goalsCompleted).toContain("g1");
    expect(res1.partnerMessage).toBe("Sehr gern. Möchten Sie das Brot geschnitten haben?");
    expect(res1.feedback).toBeDefined();

    const res2 = executeScriptedTurn(sampleDialogue, res1.nextNodeId, "Ja, bitte schneiden!");
    expect(res2.nextNodeId).toBe("anything_else");
    expect(res2.goalsCompleted).toContain("g2");

    const res3 = executeScriptedTurn(sampleDialogue, res2.nextNodeId, "Das ist alles, danke.");
    expect(res3.nextNodeId).toBe("payment");
    expect(res3.goalsCompleted).toContain("g3");
  });

  it("handles off-topic or unrecognized input with fallback node", () => {
    const res = executeScriptedTurn(sampleDialogue, "start", "Wie spät ist es?");
    expect(res.nextNodeId).toBe("confused_start");
    expect(res.feedback).toBe("Der Bäcker hat dich nicht ganz verstanden.");
    expect(res.hints.length).toBeGreaterThanOrEqual(1);
  });

  it("provides available scripted everyday dialogues meeting acceptance criteria", () => {
    // Brief criteria: For the 30 most important everyday scenarios: >= 3 goals, >= 8 nodes, works offline
    expect(hasScriptedDialogue("b-a1-baecker")).toBe(true);
    expect(hasScriptedDialogue("g-arzt")).toBe(true);
    expect(hasScriptedDialogue("g-vermieter")).toBe(true);
    expect(hasScriptedDialogue("g-amt")).toBe(true);

    const arztTree = getScriptedDialogue("g-arzt");
    expect(arztTree).toBeDefined();
    if (arztTree) {
      expect(Object.keys(arztTree.nodes).length).toBeGreaterThanOrEqual(8);
    }
  });

  it("guided mode steps through goals sequentially with feedback and model answers", () => {
    const scenario = {
      id: "guided-demo",
      title: "Gespräch",
      goals: [
        { id: "g1", text: "Begrüßung und Grund des Anrufs" },
        { id: "g2", text: "Termin vereinbaren" },
        { id: "g3", text: "Bedanken und verabschieden" },
      ],
      redemittel: ["s_bitte", "s_tel"],
      persona: {
        name: "Frau Müller",
        role: "Sekretärin",
        register: "Sie" as const,
        traits: ["freundlich"],
        speakingStyle: "spricht ruhig",
        opening: "Praxis Dr. Schmidt, Müller, guten Tag.",
      },
    };

    const step0 = runGuidedTurn(scenario, 0, "Guten Tag, ich rufe an wegen eines Termins.");
    expect(step0.completedGoalId).toBe("g1");
    expect(step0.nextStepIndex).toBe(1);
    expect(step0.isFinished).toBe(false);

    const step1 = runGuidedTurn(scenario, 1, "Passt Ihnen Donnerstag um 10 Uhr?");
    expect(step1.completedGoalId).toBe("g2");
    expect(step1.nextStepIndex).toBe(2);

    const step2 = runGuidedTurn(scenario, 2, "Vielen Dank für Ihre Hilfe, auf Wiederhören.");
    expect(step2.completedGoalId).toBe("g3");
    expect(step2.isFinished).toBe(true);
  });

  it("guided mode never praises and needs a whole sentence before moving on", () => {
    const scenario = {
      goals: [
        { id: "g1", text: "Grüßen" },
        { id: "g2", text: "Fragen" },
      ],
    };
    const short = runGuidedTurn(scenario, 0, "Hallo");
    expect(short.completedGoalId).toBeUndefined();
    expect(short.nextStepIndex).toBe(0);
    expect(short.partnerFeedback).not.toMatch(/gut|super|perfekt|richtig/i);
    const full = runGuidedTurn(scenario, 0, "Guten Tag, ich habe eine Frage.");
    expect(full.completedGoalId).toBe("g1");
    expect(full.partnerFeedback).not.toMatch(/gut|super|perfekt|richtig/i);
  });

  it("reports whether the learner's message matched an intent", () => {
    const tree = getScriptedDialogue("b-a1-baecker");
    if (!tree) throw new Error("missing dialogue");
    expect(executeScriptedTurn(tree, "start", "Ich möchte zwei Brötchen, bitte.").matched).toBe(true);
    expect(executeScriptedTurn(tree, "start", "Das Wetter ist schön.").matched).toBe(false);
  });
});
