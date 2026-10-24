import type { SourceRef } from "@dt/core";
import { ExerciseSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import {
  blockSegments,
  clearMarks,
  extend,
  fromCharMarks,
  markAt,
  phraseOf,
  selfTest,
  sentenceAround,
  setMark,
  tokenize,
} from "../src/articles/marks.js";
import { parseStudyNote } from "../src/articles/obsidian.js";

const SOURCE: SourceRef = { kind: "user", license: "user-owned", attribution: "Eigener Text" };

describe("tokens and blocks", () => {
  it("numbers words across blocks and skips the heading marker", () => {
    const doc = tokenize("## Ein Titel\n\nDer U-Bahn-Fahrer kommt um 8.30 Uhr.\n\n  \n\nEnde.");
    expect(doc.blocks.map((b) => [b.heading, b.from, b.to])).toEqual([
      [true, 0, 2],
      [false, 2, 8],
      [false, 8, 9],
    ]);
    expect(doc.tokens.map((t) => t.text)).toEqual([
      "Ein",
      "Titel",
      "Der",
      "U-Bahn-Fahrer",
      "kommt",
      "um",
      "8.30",
      "Uhr",
      "Ende",
    ]);
    expect(doc.text.slice(doc.blocks[0]?.start, doc.blocks[0]?.end)).toBe("Ein Titel");
  });
});

describe("highlights", () => {
  const doc = tokenize("Seit Anbeginn haben Denker den Drang verspürt. Sie wollten mehr.\n\nNeuer Absatz hier.");

  it("adds, replaces, finds and clears highlights", () => {
    let marks = setMark([], { from: 5, to: 5, category: "nomen" });
    marks = setMark(marks, { from: 1, to: 1, category: "nomen" });
    expect(marks.map((m) => m.from)).toEqual([1, 5]);
    // An overlapping highlight replaces the old one; reversed ranges are put in order.
    marks = setMark(marks, { from: 6, to: 4, category: "wendung" });
    expect(marks).toEqual([
      { from: 1, to: 1, category: "nomen" },
      { from: 4, to: 6, category: "wendung" },
    ]);
    expect(markAt(marks, 5)?.category).toBe("wendung");
    expect(markAt(marks, 2)).toBeUndefined();
    expect(phraseOf(doc, 4, 6)).toBe("den Drang verspürt");
    expect(clearMarks(marks, 6)).toEqual([{ from: 1, to: 1, category: "nomen" }]);
  });

  it("grows and shrinks a selection inside its block", () => {
    expect(extend(doc, { from: 5, to: 5 }, "start", 1)).toEqual({ from: 4, to: 5 });
    expect(extend(doc, { from: 5, to: 5 }, "end", 1)).toEqual({ from: 5, to: 6 });
    expect(extend(doc, { from: 4, to: 6 }, "start", -1)).toEqual({ from: 5, to: 6 });
    expect(extend(doc, { from: 0, to: 0 }, "start", 1)).toEqual({ from: 0, to: 0 });
    // The last word of the first block (9, "mehr") does not grow into the next block.
    expect(extend(doc, { from: 9, to: 9 }, "end", 1)).toEqual({ from: 9, to: 9 });
    expect(extend(doc, { from: 5, to: 5 }, "end", -1)).toEqual({ from: 5, to: 5 });
  });

  it("renders a block as gaps, words and highlight groups", () => {
    const marks = [{ from: 4, to: 6, category: "wendung" as const }];
    const segs = blockSegments(doc, 0, marks);
    const flat = segs.map((s) =>
      s.kind === "mark"
        ? `[${s.pieces.map((p) => (p.kind === "word" ? p.token.text : p.text)).join("")}]`
        : s.kind === "word"
          ? s.token.text
          : s.text,
    );
    expect(flat.join("")).toBe("Seit Anbeginn haben Denker [den Drang verspürt]. Sie wollten mehr.");
    expect(blockSegments(doc, 9, marks)).toEqual([]);
  });

  it("finds the sentence around a word", () => {
    expect(sentenceAround(doc, 8)?.text).toBe("Sie wollten mehr.");
    expect(sentenceAround(doc, 1)?.text).toBe("Seit Anbeginn haben Denker den Drang verspürt.");
    expect(sentenceAround(doc, 99)).toBeUndefined();
  });

  it("turns a study note's character highlights into token highlights", () => {
    const note = parseStudyNote(
      'Er <mark class="hltr-green">hat es geschafft</mark>, <mark class="hltr-orange">Ruhe</mark> zu fin<mark>den</mark>.',
      "x",
    );
    const d = tokenize(note.text);
    expect(fromCharMarks(d, note.marks)).toEqual([
      { from: 1, to: 3, category: "verb" },
      { from: 4, to: 4, category: "nomen" },
      { from: 6, to: 6, category: "wichtig" },
    ]);
    expect(fromCharMarks(d, [{ start: 900, end: 950, category: "nomen" }])).toEqual([]);
  });
});

describe("Selbsttest", () => {
  const text =
    "Die Denker haben den Drang verspürt. Sie wollten die Welt ergründen. Die Strömungen waren stark. " +
    "Kant hat eine Synthese vollbracht. Die Vernunft hat Grenzen. Das bleibt unverzichtbar.";
  const doc = tokenize(text);
  const find = (w: string) => doc.tokens.findIndex((t) => t.text === w);
  const marks = ["verspürt", "ergründen", "Strömungen", "Kant", "vollbracht", "Vernunft", "unverzichtbar"].map((w) => ({
    from: find(w),
    to: find(w),
    category: (/^\p{Lu}/u.test(w) ? "nomen" : "verb") as "nomen" | "verb",
  }));

  it("gaps each highlight in its sentence: typed from the note's base form, chosen otherwise", () => {
    const items = selfTest({
      articleId: "x",
      doc,
      marks,
      level: "B2",
      source: SOURCE,
      entries: [{ term: "verspüren", meaning: "to feel" }],
    });
    expect(items).toHaveLength(7);
    for (const ex of items) expect(() => ExerciseSchema.parse(ex)).not.toThrow();
    const typed = items.find((e) => e.kind === "gap" && e.lemmaHint);
    expect(typed).toMatchObject({
      sentence: "Die Denker haben den Drang ___.",
      answers: [["verspürt"]],
      lemmaHint: "verspüren",
      explanation: "Im Text: „Die Denker haben den Drang verspürt.“ verspüren: to feel",
    });
    const chosen = items.find((e) => e.kind === "gap" && e.sentence === "Die ___ waren stark.");
    expect(chosen && "options" in chosen && chosen.options).toEqual([
      "Strömungen",
      expect.any(String),
      expect.any(String),
    ]);
    // Distractors are highlights of the same kind.
    expect(chosen && "options" in chosen && chosen.options?.slice(1).every((o) => /^\p{Lu}/u.test(o))).toBe(true);
    // The same input gives the same test; another round another order.
    expect(selfTest({ articleId: "x", doc, marks, level: "B2", source: SOURCE })).toEqual(
      selfTest({ articleId: "x", doc, marks, level: "B2", source: SOURCE }),
    );
    expect(selfTest({ articleId: "x", doc, marks, level: "B2", source: SOURCE, max: 2 })).toHaveLength(2);
  });

  it("asks for a choice when the note's term is the word from the text", () => {
    const items = selfTest({
      articleId: "x",
      doc,
      marks,
      level: "B2",
      source: SOURCE,
      entries: [{ term: "Vernunft (die)", meaning: "reason" }],
    });
    const vernunft = items.find((e) => e.kind === "gap" && e.sentence === "Die ___ hat Grenzen.");
    expect(vernunft).toBeDefined();
    expect(vernunft?.lemmaHint).toBeUndefined();
    expect(vernunft && "options" in vernunft && vernunft.options?.[0]).toBe("Vernunft");
  });

  it("skips highlights that cannot become a fair item", () => {
    // Two highlights only, no notes: not enough distractors.
    expect(selfTest({ articleId: "x", doc, marks: marks.slice(0, 2), level: "B2", source: SOURCE })).toEqual([]);
  });
});
