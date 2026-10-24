import { ExerciseSchema, type SourceRef } from "@dt/core";
import { describe, expect, it } from "vitest";
import { buildExercises, pickGlossary, toVocab } from "../src/articles/exercises.js";
import { type NounCandidate, findNouns } from "../src/articles/nouns.js";
import { EASY } from "./fixtures.js";

const source: SourceRef = {
  kind: "external",
  license: "CC-BY-SA",
  attribution: "Test",
  sourceUrl: "https://example.org/wiki/Test",
};

const glossary = pickGlossary(findNouns(EASY), "A2");
const input = { articleId: "t-1", text: EASY, level: "A2" as const, glossary, source };

describe("glossary", () => {
  it("keeps nouns with a proven gender or a meaning, longest and most frequent first", () => {
    const lemmas = glossary.map((n) => n.lemma);
    expect(lemmas).toContain("Zeitung");
    expect(lemmas).not.toContain("Händler");
    expect(glossary.every((n) => n.gender)).toBe(true);
    const nouns: NounCandidate[] = [
      { lemma: "Haus", count: 9, example: "" },
      { lemma: "Bedeutung", gender: "f", count: 1, example: "" },
      { lemma: "Ungefähr", meaning: "about", count: 1, example: "" },
    ];
    expect(pickGlossary(nouns, "B1").map((n) => n.lemma)).toEqual(["Bedeutung", "Ungefähr"]);
    expect(pickGlossary(nouns, "B1", 1)).toHaveLength(1);
  });

  it("turns a candidate into a vocab entry", () => {
    expect(
      toVocab(
        { lemma: "Zeitung", gender: "f", count: 2, example: "Lina liest die Zeitung.", plural: "Zeitungen" },
        "A2",
      ),
    ).toEqual({
      lemma: "Zeitung",
      kind: "N",
      article: "die",
      plural: "Zeitungen",
      definition: "",
      example: "Lina liest die Zeitung.",
      level: "A2",
    });
  });
});

describe("exercises", () => {
  const items = buildExercises(input);

  it("are valid, deterministic and keyed per article", () => {
    expect(items.length).toBeGreaterThanOrEqual(4);
    for (const ex of items) {
      expect(ExerciseSchema.safeParse(ex).success).toBe(true);
      expect(ex.key.startsWith("lesen.t-1.")).toBe(true);
      expect(ex.explanation).not.toContain("**");
    }
    expect(new Set(items.map((x) => x.key)).size).toBe(items.length);
    expect(buildExercises(input)).toEqual(items);
  });

  it("ask for articles only with the proven article as the answer", () => {
    const arts = items.filter((x) => x.kind === "choice");
    expect(arts.length).toBeGreaterThan(0);
    for (const ex of arts) {
      if (ex.kind !== "choice") continue;
      const lemma = ex.sentence?.replace("___ ", "") ?? "";
      const noun = glossary.find((n) => n.lemma === lemma);
      expect(ex.answer).toBe({ m: "der", f: "die", n: "das" }[noun?.gender ?? "m"]);
    }
    const zeitung = arts.find((x) => x.kind === "choice" && x.sentence === "___ Zeitung");
    if (zeitung) expect(zeitung.explanation).toContain("-ung");
  });

  it("offer word choices whose distractors the determiner rules out", () => {
    const gaps = items.filter((x) => x.kind === "gap");
    expect(gaps.length).toBeGreaterThan(0);
    for (const ex of gaps) {
      if (ex.kind !== "gap") continue;
      const answer = ex.answers[0]?.[0] ?? "";
      const g = glossary.find((n) => n.lemma === answer)?.gender;
      expect(ex.sentence).toContain("___");
      expect(ex.options).toContain(answer);
      for (const o of ex.options ?? [])
        if (o !== answer) expect(glossary.find((n) => n.lemma === o)?.gender).not.toBe(g);
    }
  });

  it("give the first word of a word-order task", () => {
    const tiles = items.find((x) => x.kind === "tiles");
    expect(tiles).toBeDefined();
    if (tiles?.kind !== "tiles") return;
    expect(tiles.pre).toMatch(/^\p{Lu}/u);
    expect(tiles.post).toMatch(/[.!?]/);
    expect(tiles.tiles.length).toBeGreaterThanOrEqual(3);
    expect(EASY).toContain(`${tiles.pre} ${tiles.tiles.join(" ")}${tiles.post}`);
  });

  it("make nothing up when the text proves nothing", () => {
    expect(
      buildExercises({
        ...input,
        text: "Hallo, wie geht's, sagte sie leise und lachte, weil es schön war, so",
        glossary: [],
      }),
    ).toEqual([]);
  });
});
