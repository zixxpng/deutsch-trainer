import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { executeScriptedTurn, getScriptedDialogue, hasScriptedDialogue, runGuidedTurn } from "@dt/ai";
import { createMemoryHistory } from "@tanstack/react-router";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAppRouter } from "../src/features/registry.js";
import {
  briefingPhrases,
  dailyQuestionFor,
  freeTalkScenario,
  initialsOf,
  offlineHints,
  resolveGaps,
} from "../src/features/sprechen/data/extras.js";
import { loadAllScenarios, searchScenarios } from "../src/features/sprechen/data/useScenarios.js";
import { joinDictation } from "../src/features/sprechen/session/useDictation.js";

const pub = resolve(import.meta.dirname, "../public/content");

describe("sprechen feature", () => {
  const originalFetch = globalThis.fetch;

  beforeAll(() => {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const idx = url.indexOf("/content/");
      if (idx !== -1) {
        const rel =
          url
            .slice(idx + "/content/".length)
            .split("?")[0]
            ?.split("#")[0] ?? "";
        const filePath = resolve(pub, rel);
        try {
          const text = readFileSync(filePath, "utf8");
          return new Response(text, { status: 200, headers: { "Content-Type": "application/json" } });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      }
      return originalFetch(input, init);
    }) as typeof fetch;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it("resolves /sprechen and /sprechen/$scenarioId in app router", async () => {
    const router = createAppRouter({
      history: createMemoryHistory({ initialEntries: ["/sprechen", "/sprechen/b-a1-baecker"] }),
    });
    await router.load();
    expect(router.state.location.pathname).toBe("/sprechen/b-a1-baecker");
    expect(router.state.matches.at(-1)?.routeId).toBe("/sprechen/$scenarioId");
  });

  it("loads scenarios chunk and validates v2 schema properties", async () => {
    const scenarios = await loadAllScenarios();
    expect(scenarios.length).toBeGreaterThanOrEqual(150);

    const baecker = scenarios.find((s) => s.id === "b-a1-baecker");
    expect(baecker).toBeDefined();
    expect(baecker?.level).toBe("A1");
    expect(baecker?.group).toBe("alltag");
    expect(baecker?.learnerRole).toBe("Kunde / Kundin");
    expect(baecker?.persona?.name).toBe("Frau Becker");
    expect(baecker?.persona?.role).toBe("Bäckereifachverkäuferin");
    expect(baecker?.persona?.register).toBe("Sie");
    expect(baecker?.goals.length).toBeGreaterThanOrEqual(3);
  });

  it("searches scenarios by title, role, and situation", async () => {
    const hits = await searchScenarios("Bäcker");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.title).toContain("Bäcker");
    expect(hits[0]?.href).toBe("/sprechen/b-a1-baecker");
    expect(hits[0]?.kind).toBe("scenario");

    const arztHits = await searchScenarios("Arzt");
    expect(arztHits.some((h) => h.href.includes("arzt"))).toBe(true);
  });

  it("runs offline scripted dialogue turn with branching and goal completion", () => {
    expect(hasScriptedDialogue("b-a1-baecker")).toBe(true);
    const tree = getScriptedDialogue("b-a1-baecker");
    expect(tree).toBeDefined();
    if (!tree) return;

    const res = executeScriptedTurn(tree, "start", "Guten Morgen, ich möchte bitte zwei Brötchen.");
    expect(res.nextNodeId).toBe("which_rolls");
    expect(res.partnerMessage.toLowerCase()).toContain("brötchen");
    expect(res.goalsCompleted).toContain("g1");
  });

  it("runs offline guided mode for any scenario", () => {
    const sampleScenario = {
      goals: [
        { id: "g1", text: "Begrüßung und Anliegen nennen" },
        { id: "g2", text: "Nach Preis fragen" },
      ],
      persona: {
        name: "Verkäufer",
        role: "Verkäufer",
        register: "Sie" as const,
      },
    };

    const turn1 = runGuidedTurn(sampleScenario, 0, "Guten Tag, ich suche ein Buch.");
    expect(turn1.completedGoalId).toBe("g1");
    expect(turn1.nextStepIndex).toBe(1);
    expect(turn1.isFinished).toBe(false);

    const turn2 = runGuidedTurn(sampleScenario, 1, "Wie viel kostet dieses Buch?");
    expect(turn2.completedGoalId).toBe("g2");
    expect(turn2.nextStepIndex).toBe(1);
    expect(turn2.isFinished).toBe(true);
  });

  it("builds free conversations with Lena at the chosen level", () => {
    const s = freeTalkScenario("reisen", "A2", null);
    expect(s?.id).toBe("frei-reisen");
    expect(s?.level).toBe("A2");
    expect(s?.persona?.register).toBe("du");
    expect(s?.goals.length).toBeGreaterThanOrEqual(3);
    expect(freeTalkScenario("unbekannt", "B1", null)).toBeUndefined();
    const daily = { id: "dq-0", question: "Was hast du heute gelernt?", level: "B1" as const };
    expect(freeTalkScenario("tagesfrage", "B1", daily)?.persona?.opening).toBe(daily.question);
  });

  it("picks the same question all day and another one the next day", () => {
    const qs = [0, 1, 2].map((i) => ({ id: `dq-${i}`, question: `Frage ${i}`, level: "B1" as const }));
    const morning = dailyQuestionFor(qs, new Date(2026, 9, 22, 8));
    expect(dailyQuestionFor(qs, new Date(2026, 9, 22, 22))).toBe(morning);
    expect(dailyQuestionFor(qs, new Date(2026, 9, 23, 8))).not.toBe(morning);
    expect(dailyQuestionFor([], new Date())).toBeNull();
  });

  it("offers Redemittel as offline tips, with practice gaps resolved", () => {
    expect(resolveGaps("Ich bin [der|die|das] Meinung, dass …")).toBe("Ich bin der Meinung, dass …");
    const redemittel = {
      items: [
        { categoryId: "s_bitte", text: "Könnten Sie mir [bitte|bitten] helfen?" },
        { categoryId: "s_bitte", text: "Ich hätte gern ein Brot." },
        { categoryId: "s_other", text: "Nicht passend." },
      ],
    };
    const hints = offlineHints({ redemittel: ["s_bitte"], example: "Guten Morgen!" }, redemittel, 0, true);
    expect(hints).toEqual(["Guten Morgen!", "Könnten Sie mir bitte helfen?", "Ich hätte gern ein Brot."]);
    expect(offlineHints({ redemittel: ["s_bitte"] }, null, 0, false)).toEqual([]);
  });

  it("briefingPhrases lists the example first, then the scenario's Redemittel once each", () => {
    const redemittel = {
      items: [
        { categoryId: "s_bitte", text: "Könnten Sie mir bitte [helfen|hilft]?" },
        { categoryId: "s_other", text: "Das passt nicht." },
        { categoryId: "s_bitte", text: "Ich hätte gern ein Brot." },
        { categoryId: "s_bitte", text: "Könnten Sie mir bitte helfen?" },
      ],
    };
    expect(briefingPhrases({ redemittel: ["s_bitte"], example: "Guten Morgen!" }, redemittel)).toEqual([
      "Guten Morgen!",
      "Könnten Sie mir bitte helfen?",
      "Ich hätte gern ein Brot.",
    ]);
    expect(briefingPhrases({ redemittel: ["s_bitte"] }, redemittel, 1)).toEqual(["Könnten Sie mir bitte helfen?"]);
    expect(briefingPhrases({ redemittel: ["s_bitte"] }, null)).toEqual([]);
  });

  it("initialsOf drops a title and keeps at most two letters", () => {
    expect(initialsOf("Frau Becker")).toBe("B");
    expect(initialsOf("Herr Krause")).toBe("K");
    expect(initialsOf("Lukas")).toBe("L");
    expect(initialsOf("Anna Roth")).toBe("AR");
    expect(initialsOf("")).toBe("");
  });

  it("joinDictation appends spoken words to what is already typed", () => {
    expect(joinDictation("", "guten tag")).toBe("Guten tag");
    expect(joinDictation("Ich möchte ", " zwei Brötchen")).toBe("Ich möchte zwei Brötchen");
    expect(joinDictation("Hallo", "  ")).toBe("Hallo");
  });
});
