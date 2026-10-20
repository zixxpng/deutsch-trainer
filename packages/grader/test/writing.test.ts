import type { GradeTask, RubricId } from "@dt/core";
import { GradeResultSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import { gradeSync } from "../src/grader.js";
import { RUBRICS, analyseWriting, rubricChecklist, writingTips } from "../src/writing/index.js";

const B2_TEXT = `Liebe Frau Okafor,

meiner Meinung nach ist Homeoffice sinnvoll, weil viele Menschen dadurch Zeit sparen. Einerseits wird die Umwelt
geschont, andererseits fehlt oft der Kontakt zu Kolleginnen, die man sonst täglich sieht. Es wäre deshalb gut, wenn
Firmen zwei Bürotage anbieten würden. Zum Beispiel könnte man montags gemeinsam planen, um die Woche gut zu beginnen.

Viele Grüße
Tomasz`;

describe("writing analysis", () => {
  it("counts words, sentences, connectors and structures", () => {
    const a = analyseWriting(B2_TEXT, {
      points: ["Vorteile von Homeoffice", "ein Vorschlag für Firmen", "Kosten für Strom"],
      redemittel: ["Meiner Meinung nach …", "Zum Beispiel …"],
    });
    expect(a.words).toBeGreaterThan(50);
    expect(a.sentences).toBe(5);
    expect(a.subordinators).toEqual(expect.arrayContaining(["weil", "wenn"]));
    expect(a.connectors).toEqual(expect.arrayContaining(["deshalb", "einerseits", "andererseits"]));
    expect(a.structures).toEqual(expect.arrayContaining(["konjunktiv2", "passiv", "relativsatz", "infinitivZu"]));
    expect(a.redemittel).toHaveLength(2);
    expect(a.greeting && a.closing && a.opinion && a.example && a.contrast).toBe(true);
    expect(a.pointsCovered).toEqual(["Vorteile von Homeoffice", "ein Vorschlag für Firmen"]);
    expect(a.pointsMissing).toEqual(["Kosten für Strom"]);
  });

  it("gives concrete tips for short, simple texts", () => {
    const a = analyseWriting("Ich bin müde. Ich gehe schlafen. Das ist gut.");
    const tips = writingTips(a, "B2", 150);
    expect(tips[0]).toContain("Für die Aufgabe brauchst du etwa 150");
    expect(tips.some((t) => t.includes("Nebensätze"))).toBe(true);
    expect(writingTips(analyseWriting("Ich bin Ana. Ich wohne in Graz."), "A1", 5)).toEqual([
      "Verbinde deine Sätze mit und, aber, dann oder weil.",
    ]);
  });

  it("has a checklist for every rubric", () => {
    const a = analyseWriting(B2_TEXT);
    for (const id of Object.keys(RUBRICS) as RubricId[]) {
      const list = rubricChecklist(id, a, 50);
      expect(list.length).toBe(RUBRICS[id].length);
      for (const r of list) {
        expect(r.score).toBeGreaterThanOrEqual(0);
        expect(r.score).toBeLessThanOrEqual(r.max);
        expect(r.comment.length).toBeGreaterThan(0);
      }
    }
  });

  it("grades open tasks with a rubric for self-assessment", () => {
    const task: GradeTask = {
      type: "open",
      question: "Was hältst du von Homeoffice?",
      rubricId: "forum-b2",
      level: "B2",
      points: ["Vorteile", "ein Vorschlag"],
    };
    const res = gradeSync(task, B2_TEXT, { level: "B2" });
    expect(() => GradeResultSchema.parse(res)).not.toThrow();
    expect(res.rubric?.map((r) => r.criterion)).toContain("Meinung und Beispiel");
    expect(res.confidence).toBeLessThan(0.7);
    expect(res.score).toBeGreaterThan(0.5);
    expect(res.explanation).toContain("Wörter");
    const empty = gradeSync(task, "", { level: "B2" });
    expect(empty.verdict).toBe("wrong");
  });
});
