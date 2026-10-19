// Compile-time check that every Zod schema matches its contract type in both directions:
// parsed data is usable as the contract type, and a contract value is accepted by the schema's input type.
// Checked by `tsc --noEmit` (pnpm typecheck); there is nothing to run.

import type { z } from "zod";
import type {
  Article,
  BackupFile,
  CardState,
  Chapter,
  CoachResult,
  DailyFeed,
  Exercise,
  ExerciseBase,
  GradeError,
  GradeResult,
  LearningEvent,
  ListeningItem,
  Note,
  Scenario,
  SourceRef,
  Topic,
  VideoItem,
  VocabEntry,
  YouTubeChannel,
} from "../src/index.js";
import type {
  ArticleSchema,
  BackupFileSchema,
  CardStateSchema,
  ChapterSchema,
  CoachResultSchema,
  DailyFeedSchema,
  ExerciseBaseSchema,
  ExerciseSchema,
  GradeErrorSchema,
  GradeResultSchema,
  LearningEventSchema,
  ListeningItemSchema,
  NoteSchema,
  ScenarioSchema,
  SourceRefSchema,
  TopicSchema,
  VideoItemSchema,
  VocabEntrySchema,
  YouTubeChannelSchema,
} from "../src/schemas.js";

type Assert<T extends true> = T;
type Extends<A, B> = [A] extends [B] ? true : false;
type Matches<S extends z.ZodTypeAny, T> = Extends<z.infer<S>, T> extends true ? Extends<T, z.input<S>> : false;

export type SchemaTypeChecks = [
  Assert<Matches<typeof SourceRefSchema, SourceRef>>,
  Assert<Matches<typeof VocabEntrySchema, VocabEntry>>,
  Assert<Matches<typeof ExerciseBaseSchema, ExerciseBase>>,
  Assert<Matches<typeof ExerciseSchema, Exercise>>,
  Assert<Matches<typeof TopicSchema, Topic>>,
  Assert<Matches<typeof ChapterSchema, Chapter>>,
  Assert<Matches<typeof ScenarioSchema, Scenario>>,
  Assert<Matches<typeof ArticleSchema, Article>>,
  Assert<Matches<typeof YouTubeChannelSchema, YouTubeChannel>>,
  Assert<Matches<typeof VideoItemSchema, VideoItem>>,
  Assert<Matches<typeof ListeningItemSchema, ListeningItem>>,
  Assert<Matches<typeof NoteSchema, Note>>,
  Assert<Matches<typeof GradeErrorSchema, GradeError>>,
  Assert<Matches<typeof GradeResultSchema, GradeResult>>,
  Assert<Matches<typeof LearningEventSchema, LearningEvent>>,
  Assert<Matches<typeof CoachResultSchema, CoachResult>>,
  Assert<Matches<typeof CardStateSchema, CardState>>,
  Assert<Matches<typeof DailyFeedSchema, DailyFeed>>,
  Assert<Matches<typeof BackupFileSchema, BackupFile>>,
];
