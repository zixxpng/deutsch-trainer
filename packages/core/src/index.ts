// @dt/core — Shared contracts v1.0.0
// Frozen after Gate 0; changes go through docs/plan/contract-changes.md.

export type { Level, Skill, HelperLang, FeatureId, Rng, SourceRef } from "./types.js";
export type { ErrorTag, Severity } from "./taxonomy.js";
export type {
  ExerciseBase,
  Exercise,
  PresentationMode,
  Generator,
  Topic,
  Chapter,
  Module,
  Reading,
  VocabEntry,
  GrammarRef,
  RedemittelCategory,
  Redemittel,
  KasusPhrase,
} from "./content.js";
export type { Scenario } from "./scenario.js";
export type { Article, ReadabilityMetrics } from "./article.js";
export type {
  YouTubeChannel,
  VideoItem,
  DailyListening,
  ListeningFeedback,
  ListeningItem,
} from "./listening.js";
export type {
  CardTemplate,
  Note,
  Card,
  Deck,
  AnkiFormat,
  AnkiNoteType,
  AnkiImportPreview,
  AnkiFieldMapping,
  AnkiImportOptions,
  AnkiImportResult,
} from "./flashcards.js";
export type { RubricId, GradeTask, GradeError, GradeResult, Grader } from "./grading.js";
export type { LearningEvent, TopicRating, LearnerState } from "./learner.js";
export type { CardState, Scheduler } from "./srs.js";
export type {
  BuildTarget,
  NativeBridge,
  ChatMessage,
  StreamEvent,
  AIErrorCode,
  Usage,
  AIProviderConfig,
  AIClient,
  ProgressStore,
  BackupService,
  Lexicon,
  LexEntry,
} from "./platform.js";
export type { FeatureManifest, PlanContext, PlanItem, PlanProvider, SearchHit } from "./feature.js";
export type { CoachState, CoachResult, DailyFeed, SourceAdapter, BackupFile } from "./formats.js";

export { LEVELS } from "./types.js";
export { ERROR_TAGS } from "./taxonomy.js";
export { createRng } from "./rng.js";
export { createUuid } from "./uuid.js";
export { isLevel, levelIndex, compareLevels, nextLevel, prevLevel } from "./levels.js";

// Zod schemas
export {
  LevelSchema,
  SkillSchema,
  HelperLangSchema,
  FeatureIdSchema,
  ErrorTagSchema,
  SeveritySchema,
  LicenseSchema,
  SourceRefSchema,
  VocabEntrySchema,
  KasusPhraseSchema,
  RubricIdSchema,
  ExerciseBaseSchema,
  ExerciseSchema,
  ChapterSchema,
  TopicSchema,
  ScenarioSchema,
  ArticleSchema,
  YouTubeChannelSchema,
  VideoItemSchema,
  ListeningItemSchema,
  CardTemplateSchema,
  NoteSchema,
  CardStateSchema,
  LearningEventSchema,
  GradeErrorSchema,
  GradeResultSchema,
  CoachResultSchema,
  DailyFeedSchema,
  BackupFileSchema,
} from "./schemas.js";
