// Deterministic gold set (evals/grader/gold-deterministic.json) — runs on every `pnpm test` and in CI.
// GOLD_VERBOSE=1 lists tag mismatches; GOLD_FILTER=<task id part> prints every result of matching tasks.

import { describe, expect, it } from "vitest";
import gold from "../../../evals/grader/gold-deterministic.json";
import { GoldFileSchema, evaluateGold, formatReport, toGradeTask } from "../src/eval/index.js";
import { createGrader } from "../src/index.js";

const file = GoldFileSchema.parse(gold);
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

describe("deterministic gold set", async () => {
  const grader = createGrader();
  const report = await evaluateGold(file, grader, (task) => ({
    level: task.level,
    swissSpelling: task.options?.swiss,
  }));
  const failures = report.results.filter((r) => !r.verdictOk);

  if (env.GOLD_FILTER) {
    for (const task of file.tasks.filter((t) => t.id.includes(env.GOLD_FILTER ?? ""))) {
      for (const a of task.answers) {
        const r = await grader.grade(toGradeTask(task), a.answer, {
          level: task.level,
          swissSpelling: task.options?.swiss,
        });
        console.info(`${task.id} «${a.answer}» expected ${a.verdict} [${a.tags}] → ${r.verdict} (${r.confidence})`);
        for (const e of r.errors)
          console.info(
            `    ${e.tag} ${e.severity} [${e.start},${e.end}] «${e.text}» → ${e.suggestion ?? ""}: ${e.message}`,
          );
      }
    }
  }

  it("has at least 400 items across A1–C1", () => {
    expect(report.items).toBeGreaterThanOrEqual(400);
    expect(Object.keys(report.byLevel).sort()).toEqual(["A1", "A2", "B1", "B2", "C1"]);
  });

  it("reaches the verdict accuracy target (≥ 98 %)", () => {
    console.info(formatReport(report));
    const show = (r: (typeof report.results)[number]) =>
      `  ${r.taskId} «${r.answer}»: expected ${r.expectedVerdict} [${r.expectedTags}] got ${r.actualVerdict} [${r.actualTags}]`;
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
});
