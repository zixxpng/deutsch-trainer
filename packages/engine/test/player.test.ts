// Player helpers: every model answer is graded right in every presentation the item allows, distractors are wrong,
// solutions and hints match the legacy views, and the Kasus mode checks agree with the grader.

import type { KasusPhraseData } from "@dt/content";
import { type Exercise, type PresentationMode, createRng } from "@dt/core";
import { createGrader } from "@dt/grader";
import { describe, expect, it } from "vitest";
import {
  KASUS_CASES,
  displayOptions,
  expectedAnswer,
  fillGap,
  finalVerdict,
  gradeTaskFor,
  hasTwoParts,
  kasusAccepted,
  kasusPhraseSegments,
  kasusSolution,
  kasusSpotWords,
  kasusTapAnswer,
  kasusTapWords,
  kasusTapWrong,
  kasusTypedOk,
  kasusTypedWrong,
  segmentsText,
  sentenceParts,
  solutionSegments,
  spotAnswer,
  typeHint,
  typedVariants,
  wordDiff,
  writeTask,
} from "../src/player.js";
import { PORT_INPUT, makePort } from "./legacy/twin.js";

const { set, engine } = makePort();
const grader = createGrader();
const ctx = { level: "B2" as const };

const presentations = (ex: Exercise): PresentationMode[] =>
  (ex.tags ?? []).filter((t) => t.startsWith("mode:")).map((t) => t.slice(5) as PresentationMode);

function modelAnswer(ex: Exercise, p: PresentationMode): string {
  if (p === "tiles" && ex.kind === "tiles") return ex.tiles.join(" ");
  if (p === "write") return writeTask(ex)?.models[0] ?? "";
  if (p === "type") return typedVariants(ex)[0] ?? "";
  return expectedAnswer(ex);
}

describe("grading the model answer", () => {
  const generic = PORT_INPUT.topics.filter((t) => !t.special);

  it("every model answer is right in every presentation of every topic", async () => {
    let checked = 0;
    const problems: string[] = [];
    for (const t of generic) {
      for (const ex of set.sample(t.id, 25, `player-${t.id}`)) {
        for (const p of presentations(ex)) {
          const task = gradeTaskFor(ex, p);
          if (p === "speak-aloud") {
            expect(task).toBeNull();
            continue;
          }
          if (!task) {
            problems.push(`${ex.key} ${p}: no task`);
            continue;
          }
          const answer = modelAnswer(ex, p);
          const res = finalVerdict(p, await grader.grade(task, answer, ctx), p === "choose" ? true : undefined);
          checked++;
          if (res.verdict !== "correct" && res.verdict !== "acceptable")
            problems.push(`${ex.key} ${p}: "${answer}" → ${res.verdict}`);
        }
      }
    }
    expect(problems).toEqual([]);
    expect(checked).toBeGreaterThan(2000);
  });

  it("a distractor picked in the choose mode is wrong, whatever the grader thinks of it", async () => {
    let checked = 0;
    for (const t of generic.slice(0, 40)) {
      for (const ex of set.sample(t.id, 5, `distractor-${t.id}`)) {
        if (ex.kind !== "choice" && !(ex.kind === "gap" && ex.options)) continue;
        const options = ex.kind === "choice" ? ex.options : (ex.options ?? []);
        const wrong = options.find((o) => o !== expectedAnswer(ex));
        if (!wrong) continue;
        const task = gradeTaskFor(ex, "choose");
        if (!task) throw new Error("no task");
        const res = finalVerdict("choose", await grader.grade(task, wrong, ctx), false);
        expect(res.verdict).toBe("wrong");
        expect(res.score).toBeLessThanOrEqual(0.45);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(50);
  });

  it("partial tiles count as wrong; other presentations keep the grader's verdict", () => {
    const base = {
      verdict: "partial" as const,
      score: 0.8,
      layer: "rules" as const,
      errors: [],
      confidence: 0.9,
      srsRating: 2 as const,
    };
    expect(finalVerdict("tiles", base).verdict).toBe("wrong");
    expect(finalVerdict("type", base).verdict).toBe("partial");
    expect(finalVerdict("write", base).verdict).toBe("partial");
    expect(finalVerdict("choose", base, true).verdict).toBe("correct");
    expect(finalVerdict("choose", base).verdict).toBe("partial");
  });

  it("the self-assessed Laut-Modus has no grader task, and a mismatched kind none either", () => {
    const ex = set.draw("perf", createRng(1));
    expect(gradeTaskFor(ex, "speak-aloud")).toBeNull();
    const choice = set.draw("neg", createRng(1));
    expect(gradeTaskFor(choice, "tiles")).toBeNull();
    expect(gradeTaskFor(choice, "write")).toBeNull();
  });
});

describe("display", () => {
  it("shuffles options for display without losing any", () => {
    const ex = set.sample("neg", 20, "options").find((x) => x.kind === "choice" && x.options.length > 2);
    if (ex?.kind !== "choice") throw new Error("expected a choice item");
    const shown = displayOptions(ex, createRng(9));
    expect([...shown].sort()).toEqual([...ex.options].sort());
    expect(ex.options[0]).toBe(ex.answer); // delivered answer-first, untouched
    const tiles = set.draw("ws", createRng(1));
    expect(displayOptions(tiles, createRng(1))).toEqual([]);
  });

  it("splits a sentence at its gaps", () => {
    expect(sentenceParts("Ich ___ dich ___.")).toEqual(["Ich ", null, " dich ", null, "."]);
    expect(sentenceParts("___ Patient")).toEqual([null, " Patient"]);
  });

  it("fills gaps like legacy fillGap", () => {
    expect(fillGap("Berlin ist viel ___ als Freiberg.", "größer")).toEqual([
      { text: "Berlin ist viel " },
      { text: "größer", hl: true },
      { text: " als Freiberg." },
    ]);
    expect(segmentsText(fillGap("___ Patient", "der"))).toBe("Der Patient");
    expect(fillGap("___ Patient", "der")[0]).toEqual({ text: "Der", hl: true });
    expect(segmentsText(fillGap("Ich ___ dich ___.", "rufe … an"))).toBe("Ich rufe dich an.");
    expect(segmentsText(fillGap("Er kommt ___ morgen.", "–"))).toBe("Er kommt morgen.");
    expect(segmentsText(fillGap("Ich ___ und ___ .", "lese"))).toBe("Ich lese und .");
  });

  it("builds the solution of every kind", () => {
    const tiles: Exercise = {
      id: "t",
      key: "t",
      topicId: "x",
      level: "B2",
      skill: "grammatik",
      prompt: "",
      explanation: "",
      source: { kind: "original", license: "proprietary-own" },
      kind: "tiles",
      pre: "Lisa",
      post: ".",
      tiles: ["hat", "angerufen"],
    };
    expect(segmentsText(solutionSegments(tiles))).toBe("Lisa hat angerufen.");
    const full = set.sample("mf", 1, "full")[0] as Exercise;
    expect(solutionSegments(full)).toEqual([{ text: expectedAnswer(full), hl: true }]);
    const rewrite: Exercise = { ...tiles, kind: "rewrite", original: "a", instruction: "b", models: ["Satz."] };
    expect(solutionSegments(rewrite)).toEqual([{ text: "Satz.", hl: true }]);
    expect(writeTask(rewrite)).toEqual({ original: "a", instruction: "b", models: ["Satz."] });
    const question: Exercise = {
      ...tiles,
      kind: "choice",
      sentence: "„Er soll reich sein.“",
      options: ["a"],
      answer: "a",
    };
    expect(solutionSegments(question)).toEqual([{ text: "a", hl: true }]);
    const open: Exercise = { ...tiles, kind: "open", question: "?", rubricId: "short-answer" };
    expect(solutionSegments(open)).toEqual([]);
  });

  it("gives the typing help: base form, or the first letters", () => {
    const base = set.sample("komp", 1, "hint")[0] as Exercise;
    expect(typeHint({ ...base, lemmaHint: "groß" })).toEqual({ text: "groß", soft: false });
    const noHint = { ...base, lemmaHint: undefined } as Exercise;
    if (noHint.kind !== "gap") throw new Error("expected gap");
    const ex: Exercise = { ...noHint, answers: [["habe"], ["gesehen"]] };
    expect(typeHint(ex)).toEqual({ text: "Beginnt mit: h… … g…", soft: true });
    expect(hasTwoParts(ex)).toBe(true);
    expect(typedVariants(ex)).toEqual(["habe gesehen"]);
    const voc: Exercise = { ...noHint, tags: ["voc"], answers: [["die Teilnahme"]] };
    expect(typeHint(voc).text).toBe("Beginnt mit: die T…");
  });

  it("combines accepted forms of several gaps", () => {
    const base = set.sample("komp", 1, "combo")[0] as Exercise;
    if (base.kind !== "gap") throw new Error("expected gap");
    const ex: Exercise = {
      ...base,
      answers: [
        ["a", "b"],
        ["c", "d"],
      ],
    };
    expect(typedVariants(ex)).toEqual(["a c", "a d", "b c", "b d"]);
    expect(typedVariants(ex, 3)).toHaveLength(3);
  });

  it("marks words that are not in the model answer (legacy wordDiff)", () => {
    expect(wordDiff("Ich schicke ihn den Professor.", "Ich schicke ihn dem Professor.")).toEqual([
      { word: "Ich", inModel: true },
      { word: "schicke", inModel: true },
      { word: "ihn", inModel: true },
      { word: "den", inModel: false },
      { word: "Professor.", inModel: true },
    ]);
  });
});

describe("Kasus modes", () => {
  const phrases: KasusPhraseData[] = [];
  const rng = createRng("kasus-player");
  for (let i = 0; i < 400; i++) {
    const draw = engine.selectNext(
      engine.openSession({ kind: "topic", topicId: "kasus", kasusMode: "tap" }, emptyState(), clock()),
      emptyState(),
      rng,
      clock(),
    );
    if (draw.type === "item" && draw.pick.exercise.kind === "kasus")
      phrases.push(draw.pick.exercise.phrase as unknown as KasusPhraseData);
  }

  it("tap: the right endings build an accepted phrase, which the grader accepts; a wrong one names its role", async () => {
    expect(phrases.length).toBe(400);
    for (const p of phrases) {
      const right = p.slots.map((s) => (s.fixed ? null : (s.ans?.[0] ?? null)));
      expect(
        kasusTapAnswer(
          p,
          right.map((c, i) => (p.slots[i]?.fixed ? "–" : c)),
        ),
      ).not.toBeNull();
      const answer = kasusTapAnswer(p, right) as string;
      expect(kasusAccepted(p)).toContain(answer);
      expect(kasusTapWrong(p, right)).toEqual([]);
      const res = await grader.grade({ type: "exact", exerciseId: "k", accepted: kasusAccepted(p) }, answer, ctx);
      expect(res.verdict).toBe("correct");

      const i = p.slots.findIndex((s) => !s.fixed && (s.opts ?? []).some((o) => !(s.ans ?? []).includes(o)));
      if (i < 0) continue;
      const slot = p.slots[i];
      const bad = (slot?.opts ?? []).find((o) => !(slot?.ans ?? []).includes(o)) as string;
      const wrong = [...right];
      wrong[i] = bad;
      expect(kasusTapWrong(p, wrong)).toEqual([slot?.role]);
    }
  });

  it("tap: shows a placeholder until every ending is chosen", () => {
    const p = phrases[0] as KasusPhraseData;
    const none = p.slots.map(() => null);
    expect(kasusTapAnswer(p, none)).toBeNull();
    const words = kasusTapWords(p, none);
    expect(words.some((w) => w.some((s) => s.text === "▢"))).toBe(true);
    expect(kasusTapWrong(p, none).length).toBeGreaterThan(0);
  });

  it("type: accepts the phrase in any case, names wrong words by role", async () => {
    for (const p of phrases.slice(0, 120)) {
      const model = p.answers[0] as string;
      expect(kasusTypedOk(p, capital(model))).toBe(true);
      expect(kasusTypedOk(p, model.replaceAll("e", "E"))).toBe(true);
      expect(kasusTypedOk(p, `${model}.`)).toBe(true);
      expect(kasusTypedWrong(p, model)).toEqual([]);
      const task = gradeTaskFor({ ...baseKasus(p) }, "type");
      if (!task) throw new Error("no task");
      expect((await grader.grade(task, p.leading ? capital(model) : model, ctx)).verdict).toBe("correct");
      const words = model.split(" ");
      const last = words.length - 1;
      words[last] = `${words[last]}xx`;
      expect(kasusTypedWrong(p, words.join(" "))).toEqual([p.roles[last]]);
      expect(kasusTypedWrong(p, `${model} extra`)).toEqual([]); // other word count: no role named
    }
  });

  it("solution, spot words and the case choice", () => {
    for (const p of phrases.slice(0, 80)) {
      expect(segmentsText(kasusSolution(p))).toBe(p.solution);
      expect(kasusPhraseSegments(p).some((s) => s.hl) || p.words[0]?.every((w) => w.length === 1)).toBe(true);
      const shown = kasusSpotWords(p, { alt: -1, word: null });
      expect(shown.join(" ").toLowerCase()).toBe((p.answers[0] as string).toLowerCase());
      const alt = p.tokens.findIndex((t) => t.alts.length > 0);
      if (alt >= 0) {
        const replaced = kasusSpotWords(p, { alt, word: p.tokens[alt]?.alts[0] ?? null });
        expect(replaced[alt]?.toLowerCase()).toBe(p.tokens[alt]?.alts[0]?.toLowerCase());
      }
      const task = gradeTaskFor(baseKasus(p), "choose");
      expect(task).toEqual({ type: "exact", exerciseId: "k", accepted: [p.caseName] });
    }
    expect(KASUS_CASES.map((c) => c.name)).toEqual(["Nominativ", "Akkusativ", "Dativ", "Genitiv"]);
    expect(spotAnswer(-1)).toBe("Alles richtig");
    expect(spotAnswer(1)).toBe("Wort 2");
  });

  it("a Kasus exercise's solution segments come from the phrase", () => {
    const p = phrases[1] as KasusPhraseData;
    expect(segmentsText(solutionSegments(baseKasus(p)))).toBe(p.solution);
    expect(gradeTaskFor(baseKasus(p), "write")).toBeNull();
  });
});

function baseKasus(p: KasusPhraseData): Exercise {
  return {
    id: "k",
    key: "k",
    topicId: "kasus",
    level: "B1",
    skill: "grammatik",
    prompt: "",
    explanation: "",
    source: { kind: "original", license: "proprietary-own" },
    kind: "kasus",
    phrase: p as unknown as Record<string, unknown>,
  };
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function emptyState() {
  return { version: 1 as const, ratings: {}, items: {}, seen: {}, placement: null };
}
function clock() {
  return { now: Date.UTC(2026, 9, 20, 10), tz: -120 };
}
