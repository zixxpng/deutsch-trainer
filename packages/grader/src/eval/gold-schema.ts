// Zod schema for the deterministic gold set in evals/grader/gold-deterministic.json.
// One task holds the prompt, the expected answer(s), accepted alternatives and several learner answers;
// every learner answer is one gold item with its expected verdict and error tags.

import { ErrorTagSchema, LevelSchema, SourceRefSchema } from "@dt/core";
import type { GradeTask } from "@dt/core";
import { z } from "zod";

export const GOLD_CATEGORIES = [
  "exact",
  "normalisation",
  "variant",
  "capitalisation",
  "typo",
  "umlaut",
  "eszett",
  "ending",
  "gender",
  "case",
  "plural",
  "wrong-word",
  "missing-word",
  "extra-word",
  "word-order",
  "word-order-ok",
  "separable",
  "dass-das",
  "seit-seid",
  "homophone",
  "punctuation",
  "auxiliary",
  "participle",
  "tense",
  "mood",
  "pronoun",
  "negation",
  "preposition",
  "connector",
  "reflexive",
  "collocation",
  "passive",
  "empty",
  "unchanged",
  "instruction",
] as const;

export const GoldCategorySchema = z.enum(GOLD_CATEGORIES);
export const GoldVerdictSchema = z.enum(["correct", "acceptable", "partial", "wrong"]);

export const GoldAnswerSchema = z
  .object({
    answer: z.string(),
    verdict: GoldVerdictSchema,
    /** Expected error tags as a set; empty for correct and acceptable answers. */
    tags: z.array(ErrorTagSchema),
    category: GoldCategorySchema,
    note: z.string().optional(),
  })
  .superRefine((a, ctx) => {
    const positive = a.verdict === "correct" || a.verdict === "acceptable";
    if (positive && a.tags.length > 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "correct/acceptable answers carry no tags" });
    }
    if (!positive && a.tags.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "partial/wrong answers need at least one tag" });
    }
    if (new Set(a.tags).size !== a.tags.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "tags must be unique" });
    }
  });

const base = {
  id: z.string().regex(/^(a1|a2|b1|b2|c1)-[a-z0-9-]+$/),
  level: LevelSchema,
  prompt: z.string().min(1),
  options: z.object({ swiss: z.boolean().optional() }).strict().optional(),
  answers: z.array(GoldAnswerSchema).min(1),
};

const nonEmpty = z.string().trim().min(1);

export const GoldExactTaskSchema = z
  .object({
    ...base,
    type: z.literal("exact"),
    /** The sentence with "___" for the gap(s); passed to the grader as optional context. */
    context: z.string().optional(),
    expected: z.array(nonEmpty).min(1),
    alternatives: z.array(nonEmpty).optional(),
    lemmaHint: z.string().optional(),
    voc: z.boolean().optional(),
  })
  .strict();

export const GoldTilesTaskSchema = z
  .object({
    ...base,
    type: z.literal("tiles"),
    expected: z.array(z.array(nonEmpty).min(1)).min(1),
    alternatives: z.array(z.array(nonEmpty).min(1)).optional(),
  })
  .strict();

export const GoldRewriteTaskSchema = z
  .object({
    ...base,
    type: z.literal("rewrite"),
    source: nonEmpty,
    instruction: nonEmpty,
    expected: z.array(nonEmpty).min(1),
    alternatives: z.array(nonEmpty).optional(),
    target: z.string().optional(),
  })
  .strict();

export const GoldDictationTaskSchema = z
  .object({
    ...base,
    type: z.literal("dictation"),
    expected: z.array(nonEmpty).length(1),
  })
  .strict();

export const GoldTaskSchema = z.discriminatedUnion("type", [
  GoldExactTaskSchema,
  GoldTilesTaskSchema,
  GoldRewriteTaskSchema,
  GoldDictationTaskSchema,
]);

export const GoldFileSchema = z
  .object({
    version: z.literal(1),
    name: z.string(),
    description: z.string(),
    source: SourceRefSchema,
    tasks: z.array(GoldTaskSchema).min(1),
  })
  .superRefine((file, ctx) => {
    const ids = new Set<string>();
    for (const task of file.tasks) {
      if (ids.has(task.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate task id ${task.id}` });
      ids.add(task.id);
      const answers = new Set<string>();
      for (const a of task.answers) {
        if (answers.has(a.answer)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate answer "${a.answer}" in ${task.id}` });
        }
        answers.add(a.answer);
      }
      if (!task.id.startsWith(task.level.toLowerCase())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `task ${task.id} does not match level ${task.level}` });
      }
    }
  });

export type GoldAnswer = z.infer<typeof GoldAnswerSchema>;
export type GoldTask = z.infer<typeof GoldTaskSchema>;
export type GoldFile = z.infer<typeof GoldFileSchema>;

/** Optional task fields the grader reads beyond the v1 contract (requested in CCR-030). */
export interface TaskExtras {
  context?: string | undefined;
}

/** Maps a gold task to the `GradeTask` the grader receives. */
export function toGradeTask(task: GoldTask): GradeTask & TaskExtras {
  switch (task.type) {
    case "exact": {
      const t: GradeTask & TaskExtras = {
        type: "exact",
        exerciseId: task.id,
        accepted: [...task.expected, ...(task.alternatives ?? [])],
        lemmaHint: task.lemmaHint,
        voc: task.voc,
      };
      if (task.context !== undefined) t.context = task.context;
      return t;
    }
    case "tiles":
      return { type: "tiles", exerciseId: task.id, accepted: [...task.expected, ...(task.alternatives ?? [])] };
    case "rewrite":
      return {
        type: "rewrite",
        exerciseId: task.id,
        source: task.source,
        instruction: task.instruction,
        models: [...task.expected, ...(task.alternatives ?? [])],
        target: task.target,
      };
    case "dictation":
      return { type: "dictation", transcript: task.expected[0] ?? "" };
  }
}
