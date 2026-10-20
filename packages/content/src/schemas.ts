// Schemas for the files under content/ and for the compiled chunks. They are built from the @dt/core schemas
// (contracts v1) and add only what the legacy content needs but v1 cannot express yet; every such field names its
// change request (docs/plan/contract-changes.md). Source files are strict: unknown keys are errors (typos).

import {
  ChapterSchema as CoreChapterSchema,
  ScenarioSchema as CoreScenarioSchema,
  TopicSchema as CoreTopicSchema,
  VocabEntrySchema as CoreVocabEntrySchema,
  LevelSchema,
  SourceRefSchema,
} from "@dt/core";
import { z } from "zod";

const id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/, "must be a non-empty id (letters, digits, _ . : -)");

// ---------- Vocabulary ----------

export const VocabEntrySchema = CoreVocabEntrySchema.extend({
  /** Noun without a singular (legacy "Pl", shown as "nur Plural"); `plural` stays unset. CCR-006. */
  pluralOnly: z.literal(true).optional(),
}).strict();

const words = z.array(VocabEntrySchema);

/** content/levels/<level>/vocab.json: the core word list per chapter (legacy wortschatz.js VOC_RAW). */
export const VocabFileSchema = z
  .object({
    level: LevelSchema,
    source: SourceRefSchema,
    chapters: z.record(z.string(), words),
  })
  .strict();

// ---------- Chapters ----------

const CoreModuleSchema = CoreChapterSchema.shape.modules.element;
const CoreReadingSchema = CoreModuleSchema.shape.reading.unwrap();
const CoreGrammarPointSchema = CoreChapterSchema.shape.grammar.element;

export const ReadingSchema = CoreReadingSchema.extend({
  questions: z.array(CoreReadingSchema.shape.questions.element.strict()),
}).strict();

export const ModuleSchema = CoreModuleSchema.extend({
  /** Module title from the chapter plan (legacy KURS m[i][0]). CCR-006. */
  title: z.string(),
  /** What the learner does in the module (legacy KURS m[i][1]). CCR-006. */
  goal: z.string(),
  words,
  reading: ReadingSchema.optional(),
}).strict();

export const GrammarPointSchema = CoreGrammarPointSchema.extend({
  practice: z.array(
    CoreGrammarPointSchema.shape.practice.element
      .extend({ generatorIdx: z.array(z.number().int().nonnegative()).optional() })
      .strict(),
  ),
}).strict();

const ChapterBaseSchema = CoreChapterSchema.omit({ vocabulary: true }).extend({
  id: z.string().regex(/^(A1|A2|B1|B2|C1|C2)-[1-9]\d*$/, 'must look like "B2-3" (level, hyphen, number)'),
  number: z.number().int().positive(),
  intro: CoreChapterSchema.shape.intro.extend({ words }).strict(),
  modules: z.array(ModuleSchema),
  grammar: z.array(GrammarPointSchema),
  portrait: CoreChapterSchema.shape.portrait.unwrap().strict().optional(),
  film: CoreChapterSchema.shape.film.unwrap().extend({ words }).strict().optional(),
  strategy: CoreChapterSchema.shape.strategy.unwrap().strict().optional(),
});

/**
 * content/levels/<level>/chapters/<level>-<NN>.json. `vocabulary` is not stored here: the compiler builds it like the
 * legacy app did (vocab.json list first, then new words from intro, modules and film; see vocab.ts).
 */
export const ChapterSourceSchema = ChapterBaseSchema.strict();

/** Compiled chapter (chunk `chapter/<id>`): a v1 `Chapter` plus the CCR-006 fields. */
export const CompiledChapterSchema = ChapterBaseSchema.extend({ vocabulary: words }).strict();

/** content/levels/<level>/level.json */
export const LevelFileSchema = z
  .object({
    level: LevelSchema,
    title: z.string(),
    /** Textbook the chapter plan follows (structure only). */
    book: z.string().optional(),
    source: SourceRefSchema,
  })
  .strict();

// ---------- Topics ----------

export const TopicEntrySchema = CoreTopicSchema.extend({
  id,
  /** Legacy level "G" ("Basis"): stored as level B1 with basis: true. CCR-004. */
  basis: z.literal(true).optional(),
  /** Topic practised with a dedicated engine instead of generators (legacy `special`). CCR-004. */
  special: z.enum(["kasus", "pron"]).optional(),
}).strict();

export const TopicCategorySchema = z.object({ id, title: z.string() }).strict();

/** content/topics.json (legacy topics.js: CATS, TOPICS with TMETA applied). */
export const TopicsFileSchema = z
  .object({
    source: SourceRefSchema,
    categories: z.array(TopicCategorySchema),
    topics: z.array(TopicEntrySchema),
  })
  .strict();

// ---------- Grammar reference ----------

/** Zod mirror of the v1 `GrammarRef` type (core has the type only; CCR-005 asks to move this schema there). */
export const GrammarRefSchema = z.object({
  id: z.string(),
  group: z.string(),
  level: LevelSchema,
  title: z.string(),
  keywords: z.string(),
  short: z.string(),
  examples: z.array(z.string()).optional(),
  bodyHtml: z.string(),
});

export const GrammarPageSchema = GrammarRefSchema.extend({
  id,
  /** Legacy level "G" ("Basis"). CCR-004. */
  basis: z.literal(true).optional(),
  /** Topics to practise this rule (legacy `t2`). CCR-005. */
  topicIds: z.array(z.string()).optional(),
  /** Where the rule appears in the course, e.g. "B2 · Kapitel 5" (legacy `src`). CCR-005. */
  bookChapter: z.string().optional(),
}).strict();

export const GrammarGroupSchema = z.object({ id, title: z.string() }).strict();

/** content/grammar/<n>-<group>.json: one group, its pages in display order. Files are read in name order. */
export const GrammarFileSchema = z
  .object({
    group: GrammarGroupSchema,
    source: SourceRefSchema,
    pages: z.array(GrammarPageSchema),
  })
  .strict();

// ---------- Redemittel ----------

/** Zod mirrors of the v1 `RedemittelCategory` and `Redemittel` types (CCR-005). */
export const RedemittelCategorySchema = z.object({
  id: z.string(),
  side: z.enum(["S", "W"]),
  title: z.string(),
  description: z.string(),
});
export const RedemittelSchema = z.object({ categoryId: z.string(), text: z.string() });

/**
 * content/redemittel/<n>-<name>.json. Files are read in name order and items keep their position: the legacy app
 * keys favourites by the global item index, so items are only ever appended.
 */
export const RedemittelFileSchema = z
  .object({
    source: SourceRefSchema,
    categories: z.array(RedemittelCategorySchema.extend({ id }).strict()),
    items: z.array(RedemittelSchema.strict()),
  })
  .strict();

// ---------- Scenarios (v1: the legacy shape with v2 field names where they match; WS-04 upgrades to v2) ----------

export const ScenarioV1Schema = z
  .object({
    id,
    level: LevelSchema,
    group: CoreScenarioSchema.shape.group,
    chapterId: z.string().optional(),
    type: CoreScenarioSchema.shape.type,
    title: z.string(),
    situation: z.string(),
    /** Who the partner is and how they behave (legacy `rolle`); v2 splits this into `persona`. */
    partnerRole: z.string().optional(),
    /** The partner's first line (legacy `start`); v2: `persona.opening`. */
    opening: z.string().optional(),
    /** Checklist for the learner (legacy `pts`); v2: `goals`. */
    points: z.array(z.string()),
    redemittel: z.array(z.string()),
    grammarFocus: z.string().optional(),
    minWords: z.number().int().nonnegative().optional(),
    model: z.string().optional(),
    example: z.string().optional(),
    source: SourceRefSchema,
  })
  .strict();

/** content/scenarios/<name>.json and content/scenarios/chapters/<level>-<NN>.json */
export const ScenarioFileSchema = z.object({ scenarios: z.array(ScenarioV1Schema) }).strict();

export const ScenarioGroupSchema = z
  .object({ id: CoreScenarioSchema.shape.group, title: z.string(), description: z.string() })
  .strict();

/** content/scenarios/groups.json (legacy SZGROUPS) */
export const ScenarioGroupsFileSchema = z
  .object({ source: SourceRefSchema, groups: z.array(ScenarioGroupSchema) })
  .strict();

export const DailyQuestionSchema = z
  .object({ level: LevelSchema, question: z.string(), grammarHint: z.string() })
  .strict();

/** content/scenarios/daily-questions.json (legacy TAGESFRAGEN, "Frage des Tages") */
export const DailyQuestionsFileSchema = z
  .object({ source: SourceRefSchema, questions: z.array(DailyQuestionSchema) })
  .strict();

// ---------- Exams (v1 definitions ported from 70-exam.js; WS-10 extends) ----------

const percent = z.number().min(0).max(100);

export const ExamPassRuleSchema = z
  .object({
    minScore: percent,
    /** Every area (topic category or Kasus skill) must reach this share. */
    minArea: percent,
    areas: z.enum(["category", "skill"]),
  })
  .strict();

export const GrammarCheckExamSchema = z
  .object({
    id,
    kind: z.literal("grammar-check"),
    title: z.string(),
    description: z.string(),
    /** localStorage key of the legacy result history (for the legacy import). */
    legacyHistoryKey: z.string(),
    /** Topics included: visible, generator-based, non-vocabulary topics of these tiers ("basis" = basis: true). */
    tiers: z.array(z.enum(["basis", "B2", "C1"])).min(1),
    /** Items per topic; topics not listed get `defaultWeight`. */
    topicWeights: z.record(z.string(), z.number().int().positive()),
    defaultWeight: z.number().int().positive(),
    /** Extra items from other pools, e.g. 4 Kasus exam items. */
    extras: z.array(
      z.object({ pool: z.enum(["kasus-exam", "pronouns"]), topicId: z.string(), count: z.number().int() }).strict(),
    ),
    pass: ExamPassRuleSchema,
    source: SourceRefSchema,
  })
  .strict();

export const KasusExamTokenSchema = z
  .object({
    base: z.string(),
    answers: z.array(z.string()).min(1),
    /** Scored skill; tokens without one are shown but not scored. */
    skill: z.string().optional(),
  })
  .strict();

export const KasusExamItemSchema = z
  .object({
    id,
    part: z.string(),
    /** Items of one group never appear in the same exam. */
    group: z.string().optional(),
    text: z.string(),
    note: z.string().optional(),
    tokens: z.array(KasusExamTokenSchema).min(1),
    explanation: z.string(),
  })
  .strict();

export const KasusExamSchema = z
  .object({
    id,
    kind: z.literal("kasus"),
    title: z.string(),
    description: z.string(),
    legacyHistoryKey: z.string(),
    /** Items drawn per part. */
    quota: z.record(z.string(), z.number().int().positive()),
    skills: z.record(
      z.string(),
      z.object({ title: z.string(), tip: z.string(), train: z.string(), ref: z.string() }).strict(),
    ),
    items: z.array(KasusExamItemSchema),
    pass: ExamPassRuleSchema,
    source: SourceRefSchema,
  })
  .strict();

/** content/exams/<name>.json */
export const ExamSchema = z.discriminatedUnion("kind", [GrammarCheckExamSchema, KasusExamSchema]);

export const ExamBandSchema = z
  .object({ minScore: percent, minArea: percent.optional(), title: z.string(), text: z.string() })
  .strict();

/** content/exams/bands.json: result bands, checked from the first; the last should have minScore 0. */
export const ExamBandsFileSchema = z
  .object({ source: SourceRefSchema, bands: z.array(ExamBandSchema).min(1) })
  .strict();

// ---------- Inferred types ----------

export type VocabEntry = z.infer<typeof VocabEntrySchema>;
export type VocabFile = z.infer<typeof VocabFileSchema>;
export type ChapterModule = z.infer<typeof ModuleSchema>;
export type ChapterSource = z.infer<typeof ChapterSourceSchema>;
export type CompiledChapter = z.infer<typeof CompiledChapterSchema>;
export type LevelFile = z.infer<typeof LevelFileSchema>;
export type TopicEntry = z.infer<typeof TopicEntrySchema>;
export type TopicCategory = z.infer<typeof TopicCategorySchema>;
export type TopicsFile = z.infer<typeof TopicsFileSchema>;
export type GrammarPage = z.infer<typeof GrammarPageSchema>;
export type GrammarGroup = z.infer<typeof GrammarGroupSchema>;
export type GrammarFile = z.infer<typeof GrammarFileSchema>;
export type RedemittelFile = z.infer<typeof RedemittelFileSchema>;
export type ScenarioV1 = z.infer<typeof ScenarioV1Schema>;
export type ScenarioFile = z.infer<typeof ScenarioFileSchema>;
export type ScenarioGroup = z.infer<typeof ScenarioGroupSchema>;
export type ScenarioGroupsFile = z.infer<typeof ScenarioGroupsFileSchema>;
export type DailyQuestion = z.infer<typeof DailyQuestionSchema>;
export type DailyQuestionsFile = z.infer<typeof DailyQuestionsFileSchema>;
export type GrammarCheckExam = z.infer<typeof GrammarCheckExamSchema>;
export type KasusExam = z.infer<typeof KasusExamSchema>;
export type KasusExamItem = z.infer<typeof KasusExamItemSchema>;
export type Exam = z.infer<typeof ExamSchema>;
export type ExamBand = z.infer<typeof ExamBandSchema>;
export type ExamBandsFile = z.infer<typeof ExamBandsFileSchema>;
