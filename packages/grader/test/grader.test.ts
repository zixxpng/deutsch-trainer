// Grader contract: every result validates against @dt/core's GradeResultSchema; spans are in learner coordinates.

import { GradeResultSchema } from "@dt/core";
import type { GradeTask, Grader } from "@dt/core";
import { describe, expect, it } from "vitest";
import { createGrader, gradeSync, requiredStartOf } from "../src/index.js";
import { confidenceOf, scoreOf, srsRating, verdictOf } from "../src/verdict.js";

const grader: Grader = createGrader();
const exact: GradeTask = { type: "exact", exerciseId: "x", accepted: ["den neuen Film"] };
const rewrite: GradeTask = {
  type: "rewrite",
  exerciseId: "r",
  source: "Ich gehe ins Kino.",
  instruction: "Beginne mit „Heute“.",
  models: ["Heute gehe ich ins Kino."],
};

describe("Grader contract", () => {
  it("is a Grader whose results validate against GradeResultSchema", async () => {
    const tasks: [GradeTask, string][] = [
      [exact, "den neuen Film"],
      [exact, "der neue film"],
      [exact, ""],
      [rewrite, "Heute ich gehe ins Kino."],
      [{ type: "tiles", exerciseId: "t", accepted: [["Ich", "wohne", "in", "Berlin"]] }, "In Berlin wohne ich"],
      [{ type: "dictation", transcript: "Ich heiße Lina." }, "ich heisse Lina"],
      [{ type: "open", question: "Wie war dein Wochenende?", rubricId: "message-a2", level: "A2" }, "Es war schön."],
      [{ type: "chat-turn", scenarioId: "s", history: [], level: "B1" }, "Hallo!"],
    ];
    for (const [task, answer] of tasks) {
      const res = await grader.grade(task, answer, { level: "B1", helperLang: "en" });
      expect(() => GradeResultSchema.parse(res)).not.toThrow();
      expect(res.score).toBeGreaterThanOrEqual(0);
      expect(res.score).toBeLessThanOrEqual(1);
      expect(res.confidence).toBeGreaterThanOrEqual(0);
      expect(res.confidence).toBeLessThanOrEqual(1);
      for (const e of res.errors) {
        expect(e.text).toBe(answer.slice(e.start, e.end));
        expect(e.message.length).toBeGreaterThan(0);
        expect(e.helper?.length).toBeGreaterThan(0);
      }
    }
  });

  it("reports spans in the learner's original text", () => {
    const answer = "  „den neuen film“";
    const res = gradeSync(exact, answer, { level: "A2" });
    expect(res.verdict).toBe("partial");
    const err = res.errors[0];
    expect(err?.tag).toBe("GROSS_KLEIN");
    expect(answer.slice(err?.start, err?.end)).toBe("film");
    expect(err?.suggestion).toBe("Film");
    expect(err?.refId).toBeUndefined();
  });

  it("uses layer exact for matches and rules otherwise", () => {
    expect(gradeSync(exact, "den neuen Film", { level: "A2" })).toMatchObject({
      verdict: "correct",
      layer: "exact",
      confidence: 1,
    });
    expect(gradeSync(exact, "Den neuen Film.", { level: "A2" })).toMatchObject({ verdict: "correct", layer: "exact" });
    expect(gradeSync(exact, "dem neuen Film", { level: "A2" })).toMatchObject({
      verdict: "wrong",
      layer: "rules",
      corrected: "den neuen Film",
      srsRating: 1,
    });
  });

  it("rates fast correct answers in hard modes as easy", () => {
    expect(gradeSync(exact, "den neuen Film", { level: "A2", durationMs: 2000, mode: "type" }).srsRating).toBe(4);
    expect(gradeSync(exact, "den neuen Film", { level: "A2", durationMs: 9000, mode: "type" }).srsRating).toBe(3);
    expect(gradeSync(exact, "den neuen Film", { level: "A2", durationMs: 2000, mode: "choose" }).srsRating).toBe(3);
  });

  it("checks rewrite instructions and unchanged sentences", () => {
    expect(gradeSync(rewrite, "Ich gehe ins Kino.", { level: "A2" }).errors.map((e) => e.tag)).toEqual(["INHALT"]);
    const ignored = gradeSync(rewrite, "Ich gehe heute ins Kino.", { level: "A2" });
    expect(ignored.errors.map((e) => e.tag)).toEqual(["INHALT"]);
    expect(ignored.errors[0]?.message).toBe("Beginne den Satz mit „Heute“.");
    expect(requiredStartOf("Beginne den Satz mit „Ich glaube, dass …“.")).toEqual(["ich", "glaube", "dass"]);
    expect(requiredStartOf("Schreib den Satz im Perfekt.")).toBeUndefined();
  });

  it("is honest about rewrites that differ a lot from the model", () => {
    const res = gradeSync(rewrite, "Heute schaue ich einen Film im Kino an.", { level: "A2" });
    expect(res.verdict).toBe("wrong");
    expect(res.confidence).toBeLessThan(0.7);
    expect(res.explanation).toContain("Vergleiche selbst");
  });

  it("returns a neutral self-assessment result for open tasks without AI", () => {
    const res = gradeSync({ type: "open", question: "?", rubricId: "essay-b2", level: "B2" }, "Text.", { level: "B2" });
    expect(res).toMatchObject({ verdict: "partial", confidence: 0.3, errors: [] });
    expect(
      gradeSync({ type: "open", question: "?", rubricId: "essay-b2", level: "B2" }, " ", { level: "B2" }).verdict,
    ).toBe("wrong");
  });

  it("reads fixed text around tiles (CCR-030) and reports spans in the tiles answer", () => {
    const task = {
      type: "tiles",
      exerciseId: "t",
      accepted: [["ich", "krank", "bin"]],
      pre: "Ich bleibe zu Hause, weil",
    } as GradeTask;
    const answer = "ich bin krank";
    const res = gradeSync(task, answer, { level: "A2" });
    expect(res.verdict).toBe("wrong");
    expect(res.errors[0]?.tag).toBe("WORTSTELLUNG.VERBENDE");
    expect(res.errors[0]?.text).toBe("bin");
    expect(answer.slice(res.errors[0]?.start, res.errors[0]?.end)).toBe("bin");
    expect(gradeSync(task, "ich krank bin", { level: "A2" }).verdict).toBe("correct");
  });

  it("honours the Swiss spelling option from the grader options", () => {
    const swiss = createGrader({ swissSpelling: true });
    return swiss
      .grade({ type: "exact", exerciseId: "s", accepted: ["Straße"] }, "Strasse", { level: "A1" })
      .then((r) => expect(r.verdict).toBe("correct"));
  });
});

describe("verdict helpers", () => {
  const minor = { severity: "minor", confidence: 0.8 } as never;
  const major = { severity: "major", confidence: 0.5 } as never;
  it("derives verdict, score and confidence", () => {
    expect(verdictOf([], 0)).toBe("correct");
    expect(verdictOf([], 1)).toBe("acceptable");
    expect(verdictOf([minor], 0)).toBe("partial");
    expect(verdictOf([minor, major], 0)).toBe("wrong");
    expect(scoreOf("partial", [minor, minor], 3, 3)).toBe(0.8);
    expect(scoreOf("wrong", [major], 2, 4)).toBe(0.25);
    expect(scoreOf("wrong", [major], 0, 0)).toBe(0);
    expect(scoreOf("acceptable", [], 1, 1)).toBe(0.9);
    expect(confidenceOf("wrong", [minor, major], 1, false)).toBe(0.5);
    expect(confidenceOf("acceptable", [], 0.8, false)).toBe(0.8);
    expect(srsRating("partial", { expectedWords: 1 })).toBe(2);
    expect(srsRating("acceptable", { expectedWords: 1, durationMs: 100, mode: "type" })).toBe(3);
  });
});
