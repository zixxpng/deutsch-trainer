// Zod schemas for contracts validation

import { z } from "zod";

export const LevelSchema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);
export const SkillSchema = z.enum(["grammatik", "wortschatz", "lesen", "hoeren", "schreiben", "sprechen"]);
export const HelperLangSchema = z.enum(["en", "ar", "tr", "uk", "ru", "fa", "fr", "es", "pl", "ro", "it", "pt"]);
export const FeatureIdSchema = z.enum([
  "heute",
  "onboarding",
  "kurs",
  "ueben",
  "grammatik",
  "karteikarten",
  "lesen",
  "hoeren",
  "sprechen",
  "pruefung",
  "profil",
  "feedback",
]);

export const LicenseSchema = z.enum([
  "proprietary-own",
  "CC0",
  "CC-BY",
  "CC-BY-SA",
  "CC-BY-NC",
  "PD",
  "link-only",
  "user-owned",
]);

/** External items must name attribution and source URL; generated items must name the model (CLAUDE.md §7). */
export const SourceRefSchema = z
  .object({
    kind: z.enum(["original", "generated", "external", "user"]),
    license: LicenseSchema,
    attribution: z.string().optional(),
    sourceUrl: z.string().optional(),
    generatedBy: z.string().optional(),
    reviewed: z.boolean().optional(),
  })
  .superRefine((s, ctx) => {
    if (s.kind === "external") {
      if (!s.attribution)
        ctx.addIssue({ code: "custom", path: ["attribution"], message: "external items need attribution" });
      if (!s.sourceUrl) ctx.addIssue({ code: "custom", path: ["sourceUrl"], message: "external items need sourceUrl" });
    }
    if (s.kind === "generated" && !s.generatedBy) {
      ctx.addIssue({ code: "custom", path: ["generatedBy"], message: "generated items need generatedBy" });
    }
  });

export const ErrorTagSchema = z.enum([
  "KASUS.AKK_DAT",
  "KASUS.GENITIV",
  "KASUS.PRAEPOSITION",
  "GENUS",
  "ENDUNG.ARTIKEL",
  "ENDUNG.ADJEKTIV",
  "ENDUNG.NOMEN",
  "VERB.KONJUGATION",
  "VERB.TEMPUS",
  "VERB.HILFSVERB",
  "VERB.PARTIZIP",
  "VERB.KONJUNKTIV",
  "VERB.PASSIV",
  "VERB.TRENNBAR",
  "VERB.REFLEXIV",
  "WORTSTELLUNG.V2",
  "WORTSTELLUNG.VERBENDE",
  "WORTSTELLUNG.MITTELFELD",
  "WORTSTELLUNG.FRAGE",
  "PRAEPOSITION",
  "REKTION",
  "KONNEKTOR",
  "PRONOMEN",
  "NEGATION",
  "WORTWAHL",
  "KOLLOKATION",
  "REGISTER",
  "RECHTSCHREIBUNG",
  "GROSS_KLEIN",
  "ZEICHENSETZUNG",
  "INHALT",
  "SONSTIGES",
]);

export const SeveritySchema = z.enum(["minor", "major"]);

export const VocabEntrySchema = z.object({
  lemma: z.string(),
  kind: z.enum(["N", "V", "Adj", "Adv", "A", "P", "K"]),
  article: z.enum(["der", "die", "das"]).optional(),
  plural: z.string().nullable().optional(),
  definition: z.string(),
  example: z.string().optional(),
  level: LevelSchema.optional(),
});

export const ExerciseBaseSchema = z.object({
  id: z.string(),
  key: z.string(),
  topicId: z.string(),
  level: LevelSchema,
  skill: SkillSchema,
  prompt: z.string(),
  explanation: z.string(),
  refId: z.string().optional(),
  lemmaHint: z.string().optional(),
  tags: z.array(z.string()).optional(),
  source: SourceRefSchema,
});

// Placeholder until WS-02 defines the ported Kasus engine data (CCR-002).
export const KasusPhraseSchema = z.record(z.string(), z.unknown());

export const RubricIdSchema = z.enum([
  "short-answer",
  "message-a1",
  "message-a2",
  "letter-b1",
  "forum-b2",
  "essay-b2",
  "essay-c1",
  "chat-turn",
  "speaking-monolog",
]);

export const ExerciseChoiceSchema = ExerciseBaseSchema.extend({
  kind: z.literal("choice"),
  sentence: z.string().optional(),
  options: z.array(z.string()),
  answer: z.string(),
});

export const ExerciseGapSchema = ExerciseBaseSchema.extend({
  kind: z.literal("gap"),
  sentence: z.string(),
  answers: z.array(z.array(z.string())),
  options: z.array(z.string()).optional(),
});

export const ExerciseTilesSchema = ExerciseBaseSchema.extend({
  kind: z.literal("tiles"),
  pre: z.string(),
  post: z.string(),
  tiles: z.array(z.string()),
  decoys: z.array(z.string()).optional(),
  alternatives: z.array(z.array(z.string())).optional(),
});

export const ExerciseRewriteSchema = ExerciseBaseSchema.extend({
  kind: z.literal("rewrite"),
  original: z.string(),
  instruction: z.string(),
  models: z.array(z.string()),
  target: z.string().optional(),
});

export const ExerciseOpenSchema = ExerciseBaseSchema.extend({
  kind: z.literal("open"),
  question: z.string(),
  rubricId: RubricIdSchema,
  minWords: z.number().optional(),
  maxWords: z.number().optional(),
});

export const ExerciseDictationSchema = ExerciseBaseSchema.extend({
  kind: z.literal("dictation"),
  audioId: z.string(),
  transcript: z.string(),
});

export const ExerciseKasusSchema = ExerciseBaseSchema.extend({
  kind: z.literal("kasus"),
  phrase: KasusPhraseSchema,
});

export const ExerciseSchema = z.discriminatedUnion("kind", [
  ExerciseChoiceSchema,
  ExerciseGapSchema,
  ExerciseTilesSchema,
  ExerciseRewriteSchema,
  ExerciseOpenSchema,
  ExerciseDictationSchema,
  ExerciseKasusSchema,
]);

export const TopicSchema = z.object({
  id: z.string(),
  level: LevelSchema,
  category: z.string(),
  title: z.string(),
  subtitle: z.string(),
  rule: z.string(),
  refId: z.string().optional(),
  generators: z.array(z.string()),
  hidden: z.boolean().optional(),
});

export const ReadingQuestionSchema = z.object({
  q: z.string(),
  answer: z.string(),
  distractors: z.array(z.string()),
});

export const ReadingSchema = z.object({
  title: z.string(),
  text: z.string(),
  questions: z.array(ReadingQuestionSchema),
});

export const ModuleSchema = z.object({
  skills: z.array(z.enum(["L", "H", "S", "W"])),
  summary: z.string(),
  words: z.array(VocabEntrySchema),
  redemittel: z.array(z.string()),
  scenarioIds: z.array(z.string()),
  everyday: z.string().optional(),
  reading: ReadingSchema.optional(),
  listeningIds: z.array(z.string()).optional(),
});

export const ChapterSchema = z.object({
  id: z.string(),
  level: LevelSchema,
  number: z.number(),
  title: z.string(),
  themes: z.string(),
  intro: z.object({
    summary: z.string(),
    words: z.array(VocabEntrySchema),
  }),
  modules: z.array(ModuleSchema),
  grammar: z.array(
    z.object({
      title: z.string(),
      refId: z.string().optional(),
      practice: z.array(
        z.object({
          topicId: z.string(),
          generatorIdx: z.array(z.number()).optional(),
        }),
      ),
    }),
  ),
  vocabulary: z.array(VocabEntrySchema),
  portrait: z.object({ title: z.string(), summary: z.string() }).optional(),
  film: z
    .object({
      title: z.string(),
      summary: z.string(),
      words: z.array(VocabEntrySchema),
    })
    .optional(),
  exam: z.string().optional(),
  strategy: z.object({ title: z.string(), tip: z.string() }).optional(),
  redemittel: z.array(z.string()),
  source: SourceRefSchema,
});

export const ScenarioSchema = z.object({
  id: z.string(),
  level: LevelSchema,
  group: z.enum(["alltag", "beruf", "studium", "pruefung", "kapitel", "frei"]),
  chapterId: z.string().optional(),
  type: z.enum(["dialog", "monolog", "text"]),
  title: z.string(),
  situation: z.string(),
  learnerRole: z.string(),
  persona: z
    .object({
      name: z.string(),
      role: z.string(),
      register: z.enum(["du", "Sie"]),
      traits: z.array(z.string()),
      speakingStyle: z.string(),
      hiddenAgenda: z.string().optional(),
      opening: z.string(),
    })
    .optional(),
  goals: z.array(z.object({ id: z.string(), text: z.string() })),
  stages: z
    .array(
      z.object({
        id: z.string(),
        goalIds: z.array(z.string()),
        complication: z.string().optional(),
      }),
    )
    .optional(),
  levelConstraints: z.string().optional(),
  targetVocab: z.array(z.string()).optional(),
  redemittel: z.array(z.string()),
  grammarFocus: z.string().optional(),
  minWords: z.number().optional(),
  model: z.string().optional(),
  example: z.string().optional(),
  source: SourceRefSchema,
});

export const ReadabilityMetricsSchema = z.object({
  wst: z.number(),
  avgSentenceLen: z.number(),
  rareWordShare: z.number(),
  subordinateRate: z.number(),
});

export const ArticleSchema = z.object({
  id: z.string(),
  date: z.string(),
  tier: z.enum(["full", "teaser"]),
  source: z.object({
    name: z.string(),
    url: z.string(),
    feed: z.string().optional(),
  }),
  license: LicenseSchema,
  attribution: z.string(),
  title: z.string(),
  teaser: z.string(),
  text: z.string().optional(),
  wordCount: z.number(),
  readingMinutes: z.number(),
  level: LevelSchema,
  levelConfidence: z.number(),
  metrics: ReadabilityMetricsSchema,
  topics: z.array(z.string()),
  glossary: z.array(VocabEntrySchema),
  exercises: z.array(ExerciseSchema),
  questions: z
    .array(
      z.object({
        id: z.string(),
        kind: z.enum(["choice", "truefalse", "open"]),
        q: z.string(),
        options: z.array(z.string()).optional(),
        answer: z.string().optional(),
      }),
    )
    .optional(),
  writingPrompt: z.string().optional(),
  discussionQuestion: z.string().optional(),
  origin: z.enum(["device", "feed"]),
  fetchedAt: z.string(),
  generatedBy: z.string().optional(),
});

export const YouTubeChannelSchema = z.object({
  channelId: z.string(),
  name: z.string(),
  levels: z.tuple([LevelSchema, LevelSchema]),
  kinds: z.array(z.enum(["news", "explainer", "interview", "vlog", "series", "kids", "podcast", "learner"])),
  topics: z.array(z.string()),
  variety: z.enum(["DE", "AT", "CH"]),
  playlists: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        level: LevelSchema.optional(),
      }),
    )
    .optional(),
  notes: z.string().optional(),
});

export const VideoItemSchema = z.object({
  videoId: z.string(),
  channelId: z.string(),
  title: z.string(),
  description: z.string().optional(),
  publishedAt: z.string(),
  durationSec: z.number().optional(),
  level: LevelSchema,
  embeddable: z.boolean().optional(),
  thumbnail: z.string().optional(),
  source: SourceRefSchema,
});

export const ListeningItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  level: LevelSchema,
  topics: z.array(z.string()),
  script: z.array(
    z.object({
      speaker: z.string(),
      text: z.string(),
    }),
  ),
  audio: z
    .object({
      url: z.string(),
      durationSec: z.number(),
      timestamps: z
        .array(
          z.object({
            start: z.number(),
            end: z.number(),
            text: z.string(),
          }),
        )
        .optional(),
    })
    .optional(),
  tasks: z.array(ExerciseSchema),
  source: SourceRefSchema,
});

export const CardTemplateSchema = z.enum([
  "vocab-de-meaning",
  "vocab-meaning-de",
  "article",
  "plural",
  "verb-forms",
  "rektion",
  "praeposition-kasus",
  "adjective-ending",
  "connector-order",
  "nvv",
  "redemittel-cloze",
  "sentence-cloze",
  "custom",
]);

export const NoteSchema = z.object({
  id: z.string(),
  deckId: z.string(),
  level: LevelSchema.optional(),
  fields: z.record(z.string()),
  templates: z.array(CardTemplateSchema),
  tags: z.array(z.string()),
  source: SourceRefSchema,
});

export const GradeErrorSchema = z.object({
  start: z.number(),
  end: z.number(),
  text: z.string(),
  suggestion: z.string().optional(),
  tag: ErrorTagSchema,
  severity: SeveritySchema,
  message: z.string(),
  helper: z.string().optional(),
  refId: z.string().optional(),
});

export const GradeResultSchema = z.object({
  verdict: z.enum(["correct", "acceptable", "partial", "wrong"]),
  score: z.number(),
  layer: z.enum(["exact", "rules", "languagetool", "ai"]),
  errors: z.array(GradeErrorSchema),
  corrected: z.string().optional(),
  explanation: z.string().optional(),
  rubric: z
    .array(
      z.object({
        criterion: z.string(),
        score: z.number(),
        max: z.number(),
        comment: z.string(),
      }),
    )
    .optional(),
  cefr: LevelSchema.optional(),
  confidence: z.number(),
  srsRating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
});

export const LearningEventSchema = z.object({
  id: z.string(),
  ts: z.number(),
  feature: FeatureIdSchema,
  skill: SkillSchema,
  itemKey: z.string().optional(),
  topicId: z.string().optional(),
  level: LevelSchema.optional(),
  mode: z
    .union([
      z.enum(["choose", "type", "write", "tiles", "speak-aloud"]),
      z.enum(["review", "quiz", "chat", "essay", "mock-exam", "placement"]),
    ])
    .optional(),
  difficulty: z.number().optional(),
  outcome: z.object({
    verdict: z.enum(["correct", "acceptable", "partial", "wrong"]),
    score: z.number(),
    errors: z.array(ErrorTagSchema).optional(),
  }),
  durationMs: z.number().optional(),
  meta: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export const CoachResultSchema = z.object({
  corrections: z.array(GradeErrorSchema),
  naturalAlternative: z.string().optional(),
  goalsDone: z.array(z.string()),
  stageId: z.string().optional(),
  hints: z.array(z.string()),
});

export const DailyFeedSchema = z.object({
  version: z.literal(1),
  date: z.string(),
  generatedAt: z.string(),
  articles: z.array(ArticleSchema),
  videos: z.array(VideoItemSchema),
  catalogVersion: z.string(),
});

export const CardStateSchema = z.object({
  due: z.number(),
  stability: z.number(),
  difficulty: z.number(),
  elapsedDays: z.number(),
  scheduledDays: z.number(),
  reps: z.number(),
  lapses: z.number(),
  state: z.enum(["new", "learning", "review", "relearning"]),
  last: z.number().optional(),
});

export const BackupFileSchema = z.object({
  app: z.literal("deutsch-trainer"),
  version: z.literal(2),
  createdAt: z.string(),
  device: z.string(),
  events: z.array(LearningEventSchema),
  cards: z.object({
    notes: z.array(NoteSchema),
    states: z.record(CardStateSchema),
  }),
  settings: z.record(z.unknown()),
  history: z.object({
    listening: z.array(
      z.object({
        videoId: z.string(),
        date: z.string(),
        comprehension: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
        difficulty: z.enum(["zu leicht", "passt", "zu schwer"]),
        minutes: z.number(),
      }),
    ),
    articlesRead: z.array(z.string()),
    scenarios: z.record(z.unknown()),
  }),
  keys: z.record(z.string()).optional(),
  mediaIndex: z
    .array(
      z.object({
        id: z.string(),
        bytes: z.number(),
      }),
    )
    .optional(),
});
