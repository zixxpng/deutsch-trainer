// Deterministic gold set (evals/grader/gold-deterministic.json) — runs on every `pnpm test` and in CI.
// Two runs: L0–L2 only, and L0–L3 with the fixture lexicon (the 3.4 acceptance targets apply to both).
// GOLD_VERBOSE=1 lists tag mismatches; GOLD_FILTER=<task id part> prints every result of matching tasks.

import { describe, expect, it } from "vitest";
import gold from "../../../evals/grader/gold-deterministic.json";
import { GoldFileSchema, type GoldReport, evaluateGold, formatReport, toGradeTask } from "../src/eval/index.js";
import { createGrader } from "../src/index.js";
import { createFixtureLexicon } from "./fixtures/lexicon.js";

const file = GoldFileSchema.parse(gold);
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

const show = (r: GoldReport["results"][number]) =>
  `  ${r.taskId} «${r.answer}»: expected ${r.expectedVerdict} [${r.expectedTags}] got ${r.actualVerdict} [${r.actualTags}]`;

for (const withLexicon of [false, true]) {
  describe(`deterministic gold set (${withLexicon ? "L0–L3 with lexicon" : "L0–L2"})`, async () => {
    const grader = createGrader(withLexicon ? { lexicon: createFixtureLexicon() } : {});
    const ctxOf = (task: (typeof file.tasks)[number]) => ({ level: task.level, swissSpelling: task.options?.swiss });
    const report = await evaluateGold(file, grader, ctxOf);
    const failures = report.results.filter((r) => !r.verdictOk);

    if (env.GOLD_FILTER && withLexicon) {
      for (const task of file.tasks.filter((t) => t.id.includes(env.GOLD_FILTER ?? ""))) {
        for (const a of task.answers) {
          const r = await grader.grade(toGradeTask(task), a.answer, ctxOf(task));
          console.info(`${task.id} «${a.answer}» expected ${a.verdict} [${a.tags}] → ${r.verdict} (${r.confidence})`);
          for (const e of r.errors) {
            console.info(
              `    ${e.tag} ${e.severity} [${e.start},${e.end}] «${e.text}» → ${e.suggestion ?? ""}: ${e.message}`,
            );
          }
        }
      }
    }

    it("has at least 400 items across A1–C1", () => {
      expect(report.items).toBeGreaterThanOrEqual(400);
      expect(Object.keys(report.byLevel).sort()).toEqual(["A1", "A2", "B1", "B2", "C1"]);
    });

    it("reaches the verdict accuracy target (≥ 98 %)", () => {
      console.info(`${withLexicon ? "L0–L3" : "L0–L2"}\n${formatReport(report)}`);
      if (failures.length) console.info(`Verdict mismatches:\n${failures.map(show).join("\n")}`);
      if (env.GOLD_VERBOSE) {
        const tags = report.results.filter((r) => r.verdictOk && !r.tagsOk);
        console.info(`Tag mismatches:\n${tags.map(show).join("\n")}`);
      }
      expect(report.verdictAccuracy.rate).toBeGreaterThanOrEqual(0.98);
    });

    it("never marks more than 1 % of correct answers wrong", () => {
      expect(report.falseWrong.rate).toBeLessThanOrEqual(0.01);
    });

    if (withLexicon) {
      it("names the error correctly for most wrong answers (tag accuracy ≥ 95 %)", () => {
        expect(report.tagExact.rate).toBeGreaterThanOrEqual(0.95);
      });
    }
  });
}
