import { describe, expect, it } from "vitest";
import { GoldFileSchema, evaluateGold, formatReport, toGradeTask } from "../src/eval/index.js";
import { createGrader } from "../src/index.js";

const file = {
  version: 1,
  name: "mini",
  description: "test",
  source: { kind: "original", license: "proprietary-own" },
  tasks: [
    {
      id: "a1-x",
      level: "A1",
      type: "exact",
      prompt: "p",
      context: "Ich ___ müde.",
      expected: ["bin"],
      alternatives: ["war"],
      lemmaHint: "sein",
      answers: [
        { answer: "bin", verdict: "correct", tags: [], category: "exact" },
        { answer: "bist", verdict: "wrong", tags: ["VERB.KONJUGATION"], category: "ending" },
      ],
    },
    {
      id: "b1-t",
      level: "B1",
      type: "tiles",
      prompt: "p",
      expected: [["Ich", "bin", "müde"]],
      answers: [{ answer: "Ich müde bin", verdict: "wrong", tags: ["WORTSTELLUNG.V2"], category: "word-order" }],
    },
    {
      id: "b2-r",
      level: "B2",
      type: "rewrite",
      prompt: "p",
      source: "Ich bin müde.",
      instruction: "Perfekt",
      expected: ["Ich bin müde gewesen."],
      target: "Perfekt",
      answers: [{ answer: "Ich bin müde gewesen.", verdict: "correct", tags: [], category: "exact" }],
    },
    {
      id: "c1-d",
      level: "C1",
      type: "dictation",
      prompt: "p",
      expected: ["Ich bin müde."],
      options: { swiss: true },
      answers: [{ answer: "Ich bin müde.", verdict: "partial", tags: ["RECHTSCHREIBUNG"], category: "typo" }],
    },
  ],
};

describe("gold-set schema", () => {
  it("accepts a valid file and maps tasks to GradeTasks", () => {
    const parsed = GoldFileSchema.parse(file);
    expect(toGradeTask(parsed.tasks[0] as never)).toMatchObject({
      type: "exact",
      accepted: ["bin", "war"],
      lemmaHint: "sein",
      context: "Ich ___ müde.",
    });
    expect(toGradeTask(parsed.tasks[1] as never)).toMatchObject({ type: "tiles", accepted: [["Ich", "bin", "müde"]] });
    expect(toGradeTask(parsed.tasks[2] as never)).toMatchObject({ type: "rewrite", models: ["Ich bin müde gewesen."] });
    expect(toGradeTask(parsed.tasks[3] as never)).toEqual({ type: "dictation", transcript: "Ich bin müde." });
  });

  it("rejects inconsistent items", () => {
    const bad = (patch: (f: typeof file) => void) => {
      const copy = structuredClone(file);
      patch(copy);
      return GoldFileSchema.safeParse(copy).success;
    };
    expect(bad(() => {})).toBe(true);
    const answer = (f: typeof file, t: number, a: number) =>
      f.tasks[t]?.answers[a] as { tags: string[]; category: string };
    const task = (f: typeof file, t: number) => f.tasks[t] as { id: string };
    expect(bad((f) => answer(f, 0, 0).tags.push("GENUS"))).toBe(false);
    expect(
      bad((f) => {
        answer(f, 0, 1).tags = [];
      }),
    ).toBe(false);
    expect(
      bad((f) => {
        answer(f, 0, 1).tags = ["GENUS", "GENUS"];
      }),
    ).toBe(false);
    expect(
      bad((f) => {
        task(f, 1).id = "a1-x";
      }),
    ).toBe(false);
    expect(
      bad((f) => {
        task(f, 1).id = "c1-t";
      }),
    ).toBe(false);
    expect(
      bad((f) =>
        (f.tasks[0]?.answers as unknown[]).push({ answer: "bin", verdict: "correct", tags: [], category: "exact" }),
      ),
    ).toBe(false);
    expect(
      bad((f) => {
        answer(f, 0, 0).category = "nope";
      }),
    ).toBe(false);
  });

  it("computes the report", async () => {
    const report = await evaluateGold(GoldFileSchema.parse(file), createGrader(), (t) => ({
      level: t.level,
      swissSpelling: t.options?.swiss,
    }));
    expect(report.items).toBe(5);
    expect(report.verdictAccuracy.ok).toBe(4);
    expect(report.falseAccept.ok).toBe(1);
    expect(report.falseWrong.rate).toBe(0);
    expect(report.byType.dictation?.rate).toBe(0);
    expect(formatReport(report)).toContain("Verdict accuracy: 80.0 % (4/5)");
  });
});
