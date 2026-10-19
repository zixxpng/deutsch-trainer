// @dt/grader/eval — gold-set schema and evaluation runner (WS-03 task 3.10).

export {
  GOLD_CATEGORIES,
  GoldAnswerSchema,
  GoldCategorySchema,
  GoldDictationTaskSchema,
  GoldExactTaskSchema,
  GoldFileSchema,
  GoldRewriteTaskSchema,
  GoldTaskSchema,
  GoldTilesTaskSchema,
  GoldVerdictSchema,
  toGradeTask,
} from "./gold-schema.js";
export type { GoldAnswer, GoldFile, GoldTask, TaskExtras } from "./gold-schema.js";
export { evaluateGold, formatReport } from "./metrics.js";
export type { GoldItemResult, GoldReport, GradeContextFor, Rate } from "./metrics.js";
