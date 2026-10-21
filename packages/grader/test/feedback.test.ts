import type { GradeError, GradeResult, GradeTask } from "@dt/core";
import { describe, expect, it } from "vitest";
import {
  APPEAL_SCORE,
  answerHighlights,
  canAppeal,
  expectedAnswers,
  gradeSync,
  rubricView,
  selfAppeal,
  wordDiff,
} from "../src/index.js";

const err = (start: number, end: number, severity: GradeError["severity"] = "major"): GradeError => ({
  start,
  end,
  text: "",
  tag: severity === "major" ? "WORTWAHL" : "RECHTSCHREIBUNG",
  severity,
  message: "m",
});

const marks = (answer: string, errors: GradeError[]) =>
  answerHighlights(answer, errors).segments.map((s) => (s.kind === "mark" ? `[${s.text}|${s.errors}]` : s.text));

describe("answerHighlights", () => {
  it("keeps the answer intact and marks each finding", () => {
    const answer = "Ich trinke keinen Kaffe.";
    const h = answerHighlights(answer, [err(18, 23, "minor")]);
    expect(h.segments.map((s) => s.text).join("")).toBe(answer);
    expect(marks(answer, [err(18, 23, "minor")])).toEqual(["Ich trinke keinen ", "[Kaffe|0]", "."]);
    expect(h.numbers).toEqual([1]);
  });

  it("numbers findings in reading order and merges overlaps", () => {
    const answer = "der neue Film";
    const errors = [err(4, 8), err(0, 3, "minor"), err(0, 8)];
    const h = answerHighlights(answer, errors);
    expect(h.order).toEqual([1, 2, 0]);
    expect(h.numbers).toEqual([3, 1, 2]);
    const [first] = h.segments;
    expect(first).toMatchObject({ kind: "mark", start: 0, end: 8, errors: [1, 2, 0], severity: "major" });
    expect(h.segments.map((s) => s.text)).toEqual(["der neue", " Film"]);
  });

  it("gives a missing word its own insertion point", () => {
    const answer = "Ich lerne Deutsch weil ich lerne.";
    expect(marks(answer, [err(17, 17, "minor")])).toEqual(["Ich lerne Deutsch", "[|0]", " weil ich lerne."]);
    // two findings at the same insertion point share it
    expect(marks("ab", [err(1, 1), err(1, 1)])).toEqual(["a", "[|0,1]", "b"]);
    // an insertion point at the start of a marked word joins it
    expect(marks("ab cd", [err(3, 3), err(3, 5)])).toEqual(["ab ", "[cd|0,1]"]);
  });

  it("clamps spans outside the answer", () => {
    expect(marks("abc", [err(-4, 99)])).toEqual(["[abc|0]"]);
    expect(marks("abc", [err(Number.NaN, 2)])).toEqual(["[ab|0]", "c"]);
    expect(marks("", [err(0, 0)])).toEqual(["[|0]"]);
  });
});

const ops = (from: string, to: string) =>
  wordDiff(from, to).map((t) => (t.op === "equal" ? t.text : t.op === "delete" ? `-${t.text}` : `+${t.text}`));

describe("wordDiff", () => {
  it("is empty of changes for the same text, ignoring quote styles", () => {
    // equal tokens show the corrected version's spelling
    expect(ops('Er sagt "ja".', "Er sagt „ja“.")).toEqual(["Er", "sagt", "„", "ja", "“", "."]);
  });

  it("shows a moved word as deleted and inserted", () => {
    expect(ops("dass er kommt morgen.", "dass er morgen kommt.")).toEqual([
      "dass",
      "er",
      "-kommt",
      "morgen",
      "+kommt",
      ".",
    ]);
  });

  it("puts deletions before insertions and marks the changed ending", () => {
    const d = wordDiff("kleine", "kleinen");
    expect(d.map((t) => t.op)).toEqual(["delete", "insert"]);
    expect(d[1]?.changed).toEqual([6, 7]);
    // the replacement stands apart from the deleted word, even at the start
    expect(d.map((t) => t.space)).toEqual(["", " "]);
    expect(wordDiff("Ich gehe", "Heute gehe").map((t) => t.space)).toEqual(["", " ", " "]);
    expect(wordDiff("ab.", "ab!").map((t) => t.space)).toEqual(["", "", ""]);
    expect(wordDiff("Kaffe", "Kaffee")[1]?.changed).toEqual([5, 6]);
    // unrelated words: no partial highlight
    expect(wordDiff("den", "einem")[1]?.changed).toBeUndefined();
    // letters only removed: nothing to highlight in the new word
    expect(wordDiff("Kinnder", "Kinder")[1]?.changed).toBeUndefined();
  });

  it("keeps punctuation tight and inserts a missing comma", () => {
    const d = wordDiff("Deutsch weil ich", "Deutsch, weil ich");
    expect(d.map((t) => [t.op, t.text, t.space])).toEqual([
      ["equal", "Deutsch", ""],
      ["insert", ",", ""],
      ["equal", "weil", " "],
      ["equal", "ich", " "],
    ]);
  });

  it("handles empty strings", () => {
    expect(ops("", "dem")).toEqual(["+dem"]);
    expect(ops("den", "")).toEqual(["-den"]);
  });
});

describe("rubricView", () => {
  const task: GradeTask = {
    type: "open",
    question: "Schreib eine Nachricht an Amina.",
    rubricId: "message-a2",
    level: "A2",
    points: ["Party", "Uhrzeit"],
  };

  it("separates measured criteria from self-assessed ones", () => {
    const result = gradeSync(task, "Liebe Amina, am Samstag mache ich eine Party. Viele Grüße, Tomasz", {
      level: "A2",
    });
    const view = rubricView(result, task);
    expect(view.map((r) => r.kind)).toEqual(["measured", "measured", "measured", "measured", "self"]);
    expect(view[4]?.criterion).toBe("Sprache");
  });

  it("treats every criterion as measured when an AI scored it or the task is unknown", () => {
    const result = gradeSync(task, "Liebe Amina, bis bald!", { level: "A2" });
    expect(rubricView({ ...result, layer: "ai" }, task).every((r) => r.kind === "measured")).toBe(true);
    expect(rubricView(result).every((r) => r.kind === "measured")).toBe(true);
    expect(rubricView({ ...result, rubric: undefined }, task)).toEqual([]);
  });
});

describe("appeal", () => {
  const task: GradeTask = { type: "exact", exerciseId: "a1.kasus#3", accepted: ["dem"] };
  const wrong: GradeResult = gradeSync(task, "den", { level: "A1" });

  it("is offered for closed tasks the grader did not accept", () => {
    expect(canAppeal(wrong, task)).toBe(true);
    expect(canAppeal(wrong)).toBe(true);
    expect(canAppeal(gradeSync(task, "dem", { level: "A1" }), task)).toBe(false);
    expect(
      canAppeal(
        { ...wrong, verdict: "partial" },
        { type: "open", question: "?", rubricId: "short-answer", level: "A1" },
      ),
    ).toBe(false);
  });

  it("counts the answer as acceptable with a flag and keeps the original verdict", () => {
    const e = selfAppeal(wrong, "den", task);
    expect(e).toMatchObject({
      kind: "self-accept",
      exerciseId: "a1.kasus#3",
      taskType: "exact",
      answer: "den",
      original: { verdict: "wrong", score: 0, layer: "rules" },
      outcome: { verdict: "acceptable", score: APPEAL_SCORE, errors: [] },
      srsRating: 3,
      meta: { appeal: "self", originalVerdict: "wrong", originalScore: 0 },
    });
    expect(e.original.tags.length).toBeGreaterThan(0);
    expect(selfAppeal(wrong, "den").taskType).toBe("exact");
    expect(selfAppeal(wrong, "x", { type: "dictation", transcript: "x" }).exerciseId).toBeUndefined();
  });

  it("lists the expected answers of each closed task", () => {
    expect(expectedAnswers(task)).toEqual(["dem"]);
    expect(expectedAnswers({ type: "tiles", exerciseId: "t", accepted: [["Ich", "gehe"]] })).toEqual(["Ich gehe"]);
    expect(expectedAnswers({ type: "rewrite", exerciseId: "r", source: "a", instruction: "b", models: ["c"] })).toEqual(
      ["c"],
    );
    expect(expectedAnswers({ type: "dictation", transcript: "Guten Tag." })).toEqual(["Guten Tag."]);
    expect(expectedAnswers({ type: "open", question: "?", rubricId: "short-answer", level: "A1" })).toEqual([]);
  });
});
