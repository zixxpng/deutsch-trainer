// Runs a gold file through a grader and computes the evaluation metrics (WS-03 task 3.10).

import type { ErrorTag, GradeResult, Grader, Level } from "@dt/core";
import type { GoldAnswer, GoldFile, GoldTask } from "./gold-schema.js";
import { toGradeTask } from "./gold-schema.js";

export interface GoldItemResult {
  taskId: string;
  level: Level;
  type: GoldTask["type"];
  category: GoldAnswer["category"];
  answer: string;
  expectedVerdict: GoldAnswer["verdict"];
  actualVerdict: GradeResult["verdict"];
  expectedTags: ErrorTag[];
  actualTags: ErrorTag[];
  verdictOk: boolean;
  tagsOk: boolean;
  confidence: number;
}

export interface Rate {
  ok: number;
  total: number;
  rate: number;
}

export interface GoldReport {
  items: number;
  /** Share of items whose verdict matches exactly. */
  verdictAccuracy: Rate;
  /** Correct or acceptable answers graded "wrong" (the north-star metric). */
  falseWrong: Rate;
  /** Correct or acceptable answers graded "partial" or "wrong". */
  falseDowngrade: Rate;
  /** Partial or wrong answers graded "correct" or "acceptable". */
  falseAccept: Rate;
  /** Items with expected tags whose produced tag set equals the expected set. */
  tagExact: Rate;
  /** Items with expected tags where every expected tag was produced. */
  tagRecall: Rate;
  byLevel: Record<string, Rate>;
  byType: Record<string, Rate>;
  byCategory: Record<string, Rate>;
  results: GoldItemResult[];
}

const rate = (ok: number, total: number): Rate => ({ ok, total, rate: total === 0 ? 1 : ok / total });

function bump(map: Map<string, [number, number]>, key: string, ok: boolean): void {
  const cur = map.get(key) ?? [0, 0];
  map.set(key, [cur[0] + (ok ? 1 : 0), cur[1] + 1]);
}

const toRates = (map: Map<string, [number, number]>): Record<string, Rate> =>
  Object.fromEntries([...map.entries()].sort().map(([k, [ok, total]]) => [k, rate(ok, total)]));

export type GradeContextFor = (task: GoldTask) => Parameters<Grader["grade"]>[2];

export async function evaluateGold<G extends Grader>(
  file: GoldFile,
  grader: G,
  contextFor: (task: GoldTask) => Parameters<G["grade"]>[2],
): Promise<GoldReport> {
  const results: GoldItemResult[] = [];
  for (const task of file.tasks) {
    const gradeTask = toGradeTask(task);
    for (const item of task.answers) {
      const res = await grader.grade(gradeTask, item.answer, contextFor(task));
      const actualTags = [...new Set(res.errors.map((e) => e.tag))].sort();
      const expectedTags = [...item.tags].sort();
      results.push({
        taskId: task.id,
        level: task.level,
        type: task.type,
        category: item.category,
        answer: item.answer,
        expectedVerdict: item.verdict,
        actualVerdict: res.verdict,
        expectedTags,
        actualTags,
        verdictOk: res.verdict === item.verdict,
        tagsOk: expectedTags.length === actualTags.length && expectedTags.every((t, i) => actualTags[i] === t),
        confidence: res.confidence,
      });
    }
  }

  const positive = results.filter((r) => r.expectedVerdict === "correct" || r.expectedVerdict === "acceptable");
  const negative = results.filter((r) => r.expectedVerdict === "partial" || r.expectedVerdict === "wrong");
  const tagged = results.filter((r) => r.expectedTags.length > 0);
  const byLevel = new Map<string, [number, number]>();
  const byType = new Map<string, [number, number]>();
  const byCategory = new Map<string, [number, number]>();
  for (const r of results) {
    bump(byLevel, r.level, r.verdictOk);
    bump(byType, r.type, r.verdictOk);
    bump(byCategory, r.category, r.verdictOk);
  }

  return {
    items: results.length,
    verdictAccuracy: rate(results.filter((r) => r.verdictOk).length, results.length),
    falseWrong: rate(positive.filter((r) => r.actualVerdict === "wrong").length, positive.length),
    falseDowngrade: rate(
      positive.filter((r) => r.actualVerdict === "partial" || r.actualVerdict === "wrong").length,
      positive.length,
    ),
    falseAccept: rate(
      negative.filter((r) => r.actualVerdict === "correct" || r.actualVerdict === "acceptable").length,
      negative.length,
    ),
    tagExact: rate(tagged.filter((r) => r.tagsOk).length, tagged.length),
    tagRecall: rate(tagged.filter((r) => r.expectedTags.every((t) => r.actualTags.includes(t))).length, tagged.length),
    byLevel: toRates(byLevel),
    byType: toRates(byType),
    byCategory: toRates(byCategory),
    results,
  };
}

const pct = (r: Rate) => `${(100 * r.rate).toFixed(1)} % (${r.ok}/${r.total})`;

/** Plain-text summary for test output and pull request descriptions. */
export function formatReport(report: GoldReport): string {
  const lines = [
    `Gold items: ${report.items}`,
    `Verdict accuracy: ${pct(report.verdictAccuracy)}`,
    `False "wrong" on correct/acceptable answers: ${pct(report.falseWrong)}`,
    `Any downgrade of correct/acceptable answers: ${pct(report.falseDowngrade)}`,
    `False accept of partial/wrong answers: ${pct(report.falseAccept)}`,
    `Tag accuracy (exact set): ${pct(report.tagExact)}`,
    `Tag recall: ${pct(report.tagRecall)}`,
    `By level: ${Object.entries(report.byLevel)
      .map(([k, r]) => `${k} ${(100 * r.rate).toFixed(1)}`)
      .join(", ")}`,
    `By type: ${Object.entries(report.byType)
      .map(([k, r]) => `${k} ${(100 * r.rate).toFixed(1)}`)
      .join(", ")}`,
  ];
  return lines.join("\n");
}
