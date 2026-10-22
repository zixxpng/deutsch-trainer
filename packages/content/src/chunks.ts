// Compiled content: the chunks the app loads, their schemas, the manifest and the single-file bundle.
// One chunk per level and chapter for course data, plus small global chunks. Every item carries its `source`.

import type { Level } from "@dt/core";
import { LevelSchema, SourceRefSchema } from "@dt/core";
import { z } from "zod";
import {
  CompiledChapterSchema,
  DailyQuestionSchema,
  ExamBandsFileSchema,
  ExamSchema,
  GrammarGroupSchema,
  GrammarPageSchema,
  RedemittelCategorySchema,
  RedemittelSchema,
  ScenarioGroupSchema,
  ScenarioSchema,
  ScenarioV1Schema,
  TopicCategorySchema,
  TopicEntrySchema,
  VocabEntrySchema,
} from "./schemas.js";

/** Version of the compiled format (manifest and chunk shapes). Bump on breaking changes. */
export const CONTENT_FORMAT = 1;

const sourced = { source: SourceRefSchema };

export const ChapterSummarySchema = z
  .object({
    id: z.string(),
    number: z.number(),
    title: z.string(),
    themes: z.string(),
    /** Grammar point titles, for the chapter list. */
    grammar: z.array(z.string()),
    /** Topics practised in the chapter, for progress (legacy chTopics). */
    topicIds: z.array(z.string()),
  })
  .strict();

export const LevelsChunkSchema = z
  .object({
    levels: z.array(
      z
        .object({
          level: LevelSchema,
          title: z.string(),
          book: z.string().optional(),
          chapters: z.array(ChapterSummarySchema),
          ...sourced,
        })
        .strict(),
    ),
  })
  .strict();

export const TopicsChunkSchema = z
  .object({
    categories: z.array(TopicCategorySchema.extend(sourced).strict()),
    topics: z.array(TopicEntrySchema.extend(sourced).strict()),
  })
  .strict();

export const GrammarChunkSchema = z
  .object({
    groups: z.array(GrammarGroupSchema.extend({ pages: z.array(GrammarPageSchema.extend(sourced).strict()) }).strict()),
  })
  .strict();

export const RedemittelChunkSchema = z
  .object({
    categories: z.array(RedemittelCategorySchema.extend(sourced).strict()),
    /** Position = legacy index (favourites were keyed by it). */
    items: z.array(RedemittelSchema.extend(sourced).strict()),
  })
  .strict();

export const VocabChunkEntrySchema = VocabEntrySchema.extend({
  /** "<chapter id>#<index>", the legacy VOC id. */
  id: z.string(),
  chapterId: z.string(),
  ...sourced,
}).strict();

export const VocabChunkSchema = z.object({ level: LevelSchema, entries: z.array(VocabChunkEntrySchema) }).strict();

export const ScenariosChunkSchema = z.object({ level: LevelSchema, scenarios: z.array(ScenarioSchema) }).strict();

export const ScenarioMetaChunkSchema = z
  .object({
    groups: z.array(ScenarioGroupSchema.extend(sourced).strict()),
    dailyQuestions: z.array(DailyQuestionSchema.extend(sourced).strict()),
  })
  .strict();

export const ExamsChunkSchema = z.object({ exams: z.array(ExamSchema), bands: ExamBandsFileSchema }).strict();

export type ChapterSummary = z.infer<typeof ChapterSummarySchema>;
export type LevelsChunk = z.infer<typeof LevelsChunkSchema>;
export type TopicsChunk = z.infer<typeof TopicsChunkSchema>;
export type GrammarChunk = z.infer<typeof GrammarChunkSchema>;
export type RedemittelChunk = z.infer<typeof RedemittelChunkSchema>;
export type VocabChunkEntry = z.infer<typeof VocabChunkEntrySchema>;
export type VocabChunk = z.infer<typeof VocabChunkSchema>;
export type ScenariosChunk = z.infer<typeof ScenariosChunkSchema>;
export type ScenarioMetaChunk = z.infer<typeof ScenarioMetaChunkSchema>;
export type ExamsChunk = z.infer<typeof ExamsChunkSchema>;
export type CompiledChapterChunk = z.infer<typeof CompiledChapterSchema>;

/** Chunk ids. Chapter ids look like "B2-3". */
export type ChunkId =
  | "levels"
  | "topics"
  | "grammar"
  | "redemittel"
  | "exams"
  | "scenarios/meta"
  | `chapter/${string}`
  | `vocab/${Level}`
  | `scenarios/${Level}`;

/** The data type behind a chunk id. */
export type ChunkData<I extends ChunkId> = I extends "levels"
  ? LevelsChunk
  : I extends "topics"
    ? TopicsChunk
    : I extends "grammar"
      ? GrammarChunk
      : I extends "redemittel"
        ? RedemittelChunk
        : I extends "exams"
          ? ExamsChunk
          : I extends "scenarios/meta"
            ? ScenarioMetaChunk
            : I extends `vocab/${string}`
              ? VocabChunk
              : I extends `scenarios/${string}`
                ? ScenariosChunk
                : I extends `chapter/${string}`
                  ? CompiledChapterChunk
                  : never;

/** Schema for a chunk id (used by tests, the compiler's self-check and optional runtime validation). */
export function chunkSchema(chunkId: string): z.ZodTypeAny {
  switch (chunkId) {
    case "levels":
      return LevelsChunkSchema;
    case "topics":
      return TopicsChunkSchema;
    case "grammar":
      return GrammarChunkSchema;
    case "redemittel":
      return RedemittelChunkSchema;
    case "exams":
      return ExamsChunkSchema;
    case "scenarios/meta":
      return ScenarioMetaChunkSchema;
  }
  if (chunkId.startsWith("chapter/")) return CompiledChapterSchema;
  if (chunkId.startsWith("vocab/")) return VocabChunkSchema;
  if (chunkId.startsWith("scenarios/")) return ScenariosChunkSchema;
  throw new Error(`unknown chunk id "${chunkId}"`);
}

export const chapterChunkId = (chapterId: string): `chapter/${string}` => `chapter/${chapterId}`;

export const ManifestEntrySchema = z
  .object({
    /** Path relative to the manifest, with a content hash in the name (cache-safe). */
    file: z.string(),
    /** SHA-256 of the file bytes, hex. */
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
    bytes: z.number().int().nonnegative(),
  })
  .strict();

export const ContentManifestSchema = z
  .object({
    format: z.literal(CONTENT_FORMAT),
    /** Short hash over all chunks: changes whenever any content changes. */
    version: z.string(),
    chunks: z.record(z.string(), ManifestEntrySchema),
  })
  .strict();

export type ManifestEntry = z.infer<typeof ManifestEntrySchema>;
export type ContentManifest = z.infer<typeof ContentManifestSchema>;

/** Everything in one object: what the single-file build embeds (see README "Single-file build"). */
export interface ContentBundle {
  manifest: ContentManifest;
  chunks: Record<string, unknown>;
}
