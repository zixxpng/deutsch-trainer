# Shared contracts (v1)

WS-00 implements everything here in `packages/core` (types + Zod schemas, exported as `@dt/core`) and the
interfaces in `packages/platform` and `packages/ai` (with stubs). After Gate 0 these are frozen; changes go through `contract-changes.md`.
The code below is the specification; field names are binding, comments explain intent.

Implementation notes (v1.0.0): the TypeScript in `packages/core` writes every optional property as `?: T | undefined`,
because the repository compiles with `exactOptionalPropertyTypes` and Zod infers optional fields that way; without it,
data parsed by a schema would not be assignable to the contract type. `packages/core/test/schema-types.check.ts`
asserts that every schema and its type match in both directions.

## 1. Basics

```ts
export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export type Skill = "grammatik" | "wortschatz" | "lesen" | "hoeren" | "schreiben" | "sprechen";

/** Language for explanations and glosses (UI stays German). */
export type HelperLang = "en" | "ar" | "tr" | "uk" | "ru" | "fa" | "fr" | "es" | "pl" | "ro" | "it" | "pt";

export type FeatureId =
  | "heute" | "onboarding" | "kurs" | "ueben" | "grammatik" | "karteikarten"
  | "lesen" | "hoeren" | "sprechen" | "pruefung" | "profil" | "feedback";

/** Seeded random generator; generators must use this, never Math.random. */
export interface Rng { next(): number; int(maxExclusive: number): number; pick<T>(a: readonly T[]): T; shuffle<T>(a: T[]): T[] }
export declare function createRng(seed: string | number): Rng;

/** Where a piece of content comes from. Required on everything external.
 *  The schema enforces: kind "external" needs attribution and sourceUrl; kind "generated" needs generatedBy (CCR-003). */
export interface SourceRef {
  kind: "original" | "generated" | "external" | "user";   // "user" = imported by the learner (e.g. an Anki deck), never leaves the device
  license: "proprietary-own" | "CC0" | "CC-BY" | "CC-BY-SA" | "CC-BY-NC" | "PD" | "link-only" | "user-owned";
  attribution?: string;           // e.g. "Klexikon, Autoren: …, CC BY-SA 4.0"
  sourceUrl?: string;
  generatedBy?: string;           // model id, when kind = "generated"
  reviewed?: boolean;
}
```

## 2. Error taxonomy

Shared by the grader, role-play coaching, the learner model and the Fehlerheft. Each tag has a German label,
a short explanation and an optional grammar reference ID (stored in `packages/core/src/taxonomy.ts`).

```ts
export type ErrorTag =
  | "KASUS.AKK_DAT" | "KASUS.GENITIV" | "KASUS.PRAEPOSITION"
  | "GENUS"
  | "ENDUNG.ARTIKEL" | "ENDUNG.ADJEKTIV" | "ENDUNG.NOMEN"          // incl. n-Deklination, Dativ Plural
  | "VERB.KONJUGATION" | "VERB.TEMPUS" | "VERB.HILFSVERB" | "VERB.PARTIZIP"
  | "VERB.KONJUNKTIV" | "VERB.PASSIV" | "VERB.TRENNBAR" | "VERB.REFLEXIV"
  | "WORTSTELLUNG.V2" | "WORTSTELLUNG.VERBENDE" | "WORTSTELLUNG.MITTELFELD" | "WORTSTELLUNG.FRAGE"
  | "PRAEPOSITION" | "REKTION" | "KONNEKTOR" | "PRONOMEN" | "NEGATION"
  | "WORTWAHL" | "KOLLOKATION" | "REGISTER"
  | "RECHTSCHREIBUNG" | "GROSS_KLEIN" | "ZEICHENSETZUNG"
  | "INHALT"          // task not fulfilled, off topic, missing point
  | "SONSTIGES";

export type Severity = "minor" | "major";
```

## 3. Content

```ts
export interface ExerciseBase {
  id: string;                 // unique, e.g. "b2.konj2.k2b#12"
  key: string;                // stable progress key; never changes after release
  topicId: string;            // e.g. "konj2"
  level: Level;
  skill: Skill;
  prompt: string;             // German instruction, e.g. "Ergänze im Konjunktiv II."
  explanation: string;        // why the answer is right (German, short)
  refId?: string;             // grammar page
  lemmaHint?: string;         // base form shown when the learner must type, e.g. "verstehen"
  tags?: string[];
  source: SourceRef;
}

export type Exercise =
  | (ExerciseBase & { kind: "choice"; sentence?: string; options: string[]; answer: string })
  | (ExerciseBase & { kind: "gap"; sentence: string /* "___" per gap */; answers: string[][] /* per gap: accepted forms */; options?: string[] })
  | (ExerciseBase & { kind: "tiles"; pre: string; post: string; tiles: string[]; decoys?: string[]; alternatives?: string[][] })
  | (ExerciseBase & { kind: "rewrite"; original: string /* sentence to rewrite (CCR-001) */; instruction: string; models: string[] /* accepted model answers */; target?: string /* structure, e.g. "Passiv Perfekt" */ })
  | (ExerciseBase & { kind: "open"; question: string; rubricId: RubricId; minWords?: number; maxWords?: number })
  | (ExerciseBase & { kind: "dictation"; audioId: string; transcript: string })
  | (ExerciseBase & { kind: "kasus"; phrase: KasusPhrase /* ported Kasus engine data */ });

/** Ported Kasus engine data. Open placeholder until WS-02 ports the engine and requests the real shape (CCR-002). */
export type KasusPhrase = Record<string, unknown>;

/** How an exercise is presented; the adaptive engine chooses. */
export type PresentationMode = "choose" | "type" | "write" | "tiles" | "speak-aloud";

export interface Generator {
  id: string; topicId: string; level: Level;
  /** Deterministic for a given rng state. */
  make(rng: Rng): Exercise;
  /** For banks: rebuild a specific item for spaced repetition. */
  byIndex?(i: number, rng: Rng): Exercise | null;
}

export interface Topic {
  id: string; level: Level; category: string; title: string; subtitle: string;
  rule: string; refId?: string; generators: string[]; hidden?: boolean;
}

export interface Chapter {
  id: string;                 // "B2-3", "A1-5"
  level: Level; number: number; title: string; themes: string;
  intro: { summary: string; words: VocabEntry[] };
  modules: Module[];
  grammar: { title: string; refId?: string; practice: { topicId: string; generatorIdx?: number[] }[] }[];
  vocabulary: VocabEntry[];
  portrait?: { title: string; summary: string };
  film?: { title: string; summary: string; words: VocabEntry[] };
  exam?: string;              // which exam parts this chapter prepares
  strategy?: { title: string; tip: string };
  redemittel: string[];       // category ids
  source: SourceRef;
}

export interface Module {
  skills: ("L" | "H" | "S" | "W")[];
  summary: string;
  words: VocabEntry[];
  redemittel: string[];
  scenarioIds: string[];
  everyday?: string;
  reading?: Reading;
  listeningIds?: string[];
}

export interface Reading { title: string; text: string; questions: { q: string; answer: string; distractors: string[] }[] }

export interface VocabEntry {
  lemma: string;              // "die Initiativbewerbung", "sich durchkämpfen"
  kind: "N" | "V" | "Adj" | "Adv" | "A" /* Ausdruck */ | "P" /* Präposition */ | "K" /* Konnektor */;
  article?: "der" | "die" | "das";
  plural?: string | null;     // null = no plural, undefined = unknown
  definition: string;         // simple German definition
  example?: string;
  level?: Level;
}

export interface GrammarRef { id: string; group: string; level: Level; title: string; keywords: string; short: string; examples?: string[]; bodyHtml: string }

export interface RedemittelCategory { id: string; side: "S" | "W"; title: string; description: string }
export interface Redemittel { categoryId: string; text: string /* with [right|wrong|wrong] gaps for practice */ }
```

### Scenario (role-play) v2

```ts
export interface Scenario {
  id: string; level: Level; group: "alltag" | "beruf" | "studium" | "pruefung" | "kapitel" | "frei";
  chapterId?: string;
  type: "dialog" | "monolog" | "text";
  title: string;
  situation: string;                   // shown to the learner
  learnerRole: string;                 // "Du bist Mieterin und rufst an …"
  persona?: {                          // used in the AI prompt; not shown in the UI (keeps the partner's agenda a surprise)
    name: string; role: string; register: "du" | "Sie";
    traits: string[];                  // "freundlich", "etwas gestresst"
    speakingStyle: string;             // "kurze Sätze, umgangssprachlich, sächsisch angehaucht"
    hiddenAgenda?: string;             // "will die Reparatur auf nächste Woche schieben"
    opening: string;
  };
  goals: { id: string; text: string }[];      // learner checklist; coach marks progress
  stages?: { id: string; goalIds: string[]; complication?: string }[];
  levelConstraints?: string;           // e.g. "A2: max. 12 Wörter pro Satz, nur Präsens und Perfekt"
  targetVocab?: string[];
  redemittel: string[];
  grammarFocus?: string;
  minWords?: number;
  model?: string;                      // model answer (monolog/text)
  example?: string;                    // example opening line (dialog)
  source: SourceRef;
}
```

### Article (daily reading)

```ts
export interface Article {
  id: string;                          // hash of canonical URL
  date: string;                        // ISO date of selection
  tier: "full" | "teaser";             // full text (open license) or headline + teaser + link
  source: { name: string; url: string; feed?: string };
  license: SourceRef["license"]; attribution: string;
  title: string; teaser: string;
  text?: string;                       // only when tier = "full"; markdown, sanitised
  wordCount: number; readingMinutes: number;
  level: Level; levelConfidence: number; metrics: ReadabilityMetrics;
  topics: string[];
  glossary: VocabEntry[];                // from the lexicon (deterministic)
  exercises: Exercise[];                 // deterministic: gap-fill, grammar in context, word order (only for tier "full")
  questions?: { id: string; kind: "choice" | "truefalse" | "open"; q: string; options?: string[]; answer?: string }[];  // AI, optional, generated on the device
  writingPrompt?: string; discussionQuestion?: string;
  origin: "device" | "feed";             // built on the device or taken from the static daily feed
  fetchedAt: string; generatedBy?: string;
}
export interface ReadabilityMetrics { wst: number /* Wiener Sachtextformel */; avgSentenceLen: number; rareWordShare: number; subordinateRate: number }
```

### Listening

```ts
/** Curated German YouTube channel (bundled catalog in content/listening/channels.yaml). */
export interface YouTubeChannel {
  channelId: string;                   // "UC…"
  name: string;
  levels: [Level, Level];              // typical range, e.g. ["A2", "B1"]
  kinds: ("news" | "explainer" | "interview" | "vlog" | "series" | "kids" | "podcast" | "learner")[];
  topics: string[];
  variety: "DE" | "AT" | "CH";
  playlists?: { id: string; title: string; level?: Level }[];
  notes?: string;                      // e.g. "langsam gesprochen, mit Untertiteln"
}

export interface VideoItem {
  videoId: string; channelId: string; title: string; description?: string;
  publishedAt: string; durationSec?: number;   // duration only when known (YouTube Data API); null from RSS
  level: Level;                        // channel level, refined by learner feedback
  embeddable?: boolean;                // from oEmbed or the Data API when checked
  thumbnail?: string;
  source: SourceRef;                   // license "link-only"
}

/** The day's selection; deterministic for (date, device seed, learner level, history). */
export interface DailyListening {
  date: string;
  items: { slot: "main" | "easier" | "challenge" | "interest"; video: VideoItem }[];
}

export interface ListeningFeedback { videoId: string; date: string; comprehension: 1 | 2 | 3 | 4 | 5; difficulty: "zu leicht" | "passt" | "zu schwer"; minutes: number }

/** Own audio exercises (optional, secondary): scripts written for the platform. */
export interface ListeningItem {
  id: string; title: string; level: Level; topics: string[];
  script: { speaker: string; text: string }[];
  audio?: { url: string; durationSec: number; timestamps?: { start: number; end: number; text: string }[] };  // pre-generated pack; otherwise browser TTS
  tasks: Exercise[];
  source: SourceRef;
}
```

### Flashcards

```ts
export type CardTemplate =
  | "vocab-de-meaning" | "vocab-meaning-de" | "article" | "plural" | "verb-forms"
  | "rektion" | "praeposition-kasus" | "adjective-ending" | "connector-order"
  | "nvv" | "redemittel-cloze" | "sentence-cloze" | "custom";

export interface Note {
  id: string; deckId: string; level?: Level;
  fields: Record<string, string>;      // e.g. { lemma: "Tisch", article: "der", plural: "Tische", meaning_en: "table" }
  templates: CardTemplate[];
  tags: string[]; source: SourceRef;
}
export interface Card { id: string /* noteId:template */; noteId: string; template: CardTemplate }
export interface Deck { id: string; title: string; level?: Level; kind: "system" | "chapter" | "grammar" | "personal" | "anki"; description?: string }

/** Anki import (packages/anki). */
export type AnkiFormat = "anki2" | "anki21" | "anki21b" | "colpkg" | "csv";
export interface AnkiNoteType { id: string; name: string; fields: string[]; templates: { name: string; front: string; back: string }[] }
export interface AnkiImportPreview {
  format: AnkiFormat; deckNames: string[]; noteTypes: AnkiNoteType[];
  noteCount: number; cardCount: number; mediaCount: number; mediaBytes: number;
  hasScheduling: boolean; hasFsrsState: boolean;
  sample: { noteTypeId: string; fields: string[] }[];   // first notes, HTML stripped, for the mapping screen
}
/** Which Anki field feeds which note field; chosen by the learner, pre-filled by heuristics. */
export interface AnkiFieldMapping {
  noteTypeId: string;
  map: Partial<Record<"lemma" | "article" | "plural" | "meaning" | "example" | "exampleMeaning" | "audio" | "image" | "notes", string>>;
  templates: CardTemplate[];           // which of our card templates to create
}
export interface AnkiImportOptions {
  mappings: AnkiFieldMapping[];
  keepScheduling: boolean;             // convert Anki review state to FSRS, or start fresh
  importMedia: "none" | "audio" | "all";
  enrichFromLexicon: boolean;          // fill missing article/plural/verb forms from WS-12
  targetDeckTitle: string;
}
export interface AnkiImportResult { deckId: string; notes: number; cards: number; media: number; skipped: { reason: string; count: number }[] }
```

## 4. Grading

```ts
export type RubricId =
  | "short-answer"                      // reading/listening open question
  | "message-a1" | "message-a2" | "letter-b1" | "forum-b2" | "essay-b2" | "essay-c1"
  | "chat-turn" | "speaking-monolog";

export type GradeTask =
  | { type: "exact"; exerciseId: string; accepted: string[]; lemmaHint?: string; voc?: boolean }
  | { type: "tiles"; exerciseId: string; accepted: string[][] }
  | { type: "rewrite"; exerciseId: string; source: string; instruction: string; models: string[]; target?: string }
  | { type: "open"; exerciseId?: string; question: string; context?: string; rubricId: RubricId; level: Level; points?: string[] }
  | { type: "dictation"; transcript: string }
  | { type: "chat-turn"; scenarioId: string; history: ChatMessage[]; level: Level };

export interface GradeError {
  start: number; end: number;          // character span in the learner's answer
  text: string; suggestion?: string;
  tag: ErrorTag; severity: Severity;
  message: string;                     // simple German
  helper?: string;                     // same in the helper language, if requested
  refId?: string;
}

export interface GradeResult {
  verdict: "correct" | "acceptable" | "partial" | "wrong";
  score: number;                       // 0..1
  layer: "exact" | "rules" | "languagetool" | "ai";
  errors: GradeError[];
  corrected?: string;
  explanation?: string;
  rubric?: { criterion: string; score: number; max: number; comment: string }[];
  cefr?: Level;
  confidence: number;                  // 0..1; below 0.7 the UI offers "Meine Antwort stimmt auch"
  srsRating: 1 | 2 | 3 | 4;            // FSRS: Again, Hard, Good, Easy
}

export interface Grader {
  grade(task: GradeTask, answer: string, ctx: { level: Level; helperLang?: HelperLang; ai?: AIClient /* undefined = no AI */; languageTool?: boolean }): Promise<GradeResult>;
}
```

Verdict meaning: `correct` = matches an accepted answer; `acceptable` = different but right (validated by rules or AI);
`partial` = right apart from minor errors (typo, capitalisation, punctuation); `wrong` = a major error.

## 5. Learning events and learner state

```ts
export interface LearningEvent {
  id: string;                          // UUID v7 (time-ordered); makes sync idempotent
  ts: number;                          // ms epoch
  feature: FeatureId;
  skill: Skill;
  itemKey?: string;                    // exercise key, card id, article id, scenario id, listening id
  topicId?: string;
  level?: Level;
  mode?: PresentationMode | "review" | "quiz" | "chat" | "essay" | "mock-exam" | "placement";
  difficulty?: number;                 // engine's difficulty estimate at the time
  outcome: { verdict: GradeResult["verdict"]; score: number; errors?: ErrorTag[] };
  durationMs?: number;
  meta?: Record<string, string | number | boolean>;
}

export interface TopicRating { r: number; n: number; updated: number }

export interface LearnerState {
  version: 1;
  ratings: Record<string, TopicRating>;                  // topic id → Elo
  skills: Record<Skill, { r: number; n: number; cefr: Level | null; confidence: number }>;
  errorProfile: Partial<Record<ErrorTag, number>>;       // decayed counts
  srs: Record<string, CardState>;                        // item key or card id → FSRS state
  streak: { days: number; lastDay: string; freezes: number };
  placement?: { date: string; level: Level; perSkill: Partial<Record<Skill, Level>> };
}
```

## 6. Spaced repetition

```ts
export interface CardState {
  due: number; stability: number; difficulty: number;
  elapsedDays: number; scheduledDays: number;
  reps: number; lapses: number;
  state: "new" | "learning" | "review" | "relearning";
  last?: number;
}
export interface Scheduler {
  next(state: CardState | null, rating: 1 | 2 | 3 | 4, now: number): CardState;
  retrievability(state: CardState, now: number): number;
  isDue(state: CardState, now: number): boolean;
}
```

## 7. Platform adapters (`packages/platform`, `packages/ai`)

```ts
export type BuildTarget = "app-desktop" | "app-android" | "web" | "single-file" | "claude-artifact";

/** Differences between builds live behind this bridge. */
export interface NativeBridge {
  target: BuildTarget;
  /** fetch that ignores CORS in the apps (Tauri http plugin) and is plain fetch on the web. */
  fetch(url: string, init?: { method?: string; headers?: Record<string, string>; body?: string; timeoutMs?: number }): Promise<{ status: number; text(): Promise<string>; json<T>(): Promise<T> }>;
  canFetchCrossOrigin(url: string): boolean;          // false on the web for sources without CORS
  openExternal(url: string): Promise<void>;           // YouTube app, original article
  pickFile(accept: string[]): Promise<File | null>;
  saveFile(name: string, data: Blob): Promise<boolean>;
  backupFolder?: { choose(): Promise<string | null>; write(name: string, data: Blob): Promise<void> };  // apps only
  secureStore: { get(key: string): Promise<string | null>; set(key: string, value: string): Promise<void>; remove(key: string): Promise<void> };
}

export interface ChatMessage { role: "system" | "user" | "assistant"; content: string }
export type StreamEvent = { type: "delta"; text: string } | { type: "done"; usage?: Usage } | { type: "error"; code: AIErrorCode; message: string };
export type AIErrorCode = "not_configured" | "rate_limited" | "auth" | "network" | "bad_output" | "unavailable";
export interface Usage { inputTokens?: number; outputTokens?: number; model: string; provider: string }

export interface AIProviderConfig {
  id: string;                          // "ollama", "lmstudio", "openrouter", "groq", "cerebras", "mistral", "custom-1", "claude-artifact", "chrome-translator"
  kind: "openai-compatible" | "ollama" | "claude-sample" | "chrome-translator";
  baseUrl?: string;                    // e.g. "http://localhost:11434", "https://openrouter.ai/api/v1"
  model?: string;
  keyRef?: string;                     // reference into NativeBridge.secureStore, never the key itself
  roles: ("chat" | "json" | "translate")[];   // what this provider is used for
  webCompatible: boolean;              // usable from the web build (CORS)
}

export interface AIClient {
  configured(): boolean;
  provider(): AIProviderConfig | null;
  stream(messages: ChatMessage[], opts?: { temperature?: number; maxTokens?: number; signal?: AbortSignal }): AsyncIterable<StreamEvent>;
  /** JSON output validated against a Zod schema; repairs or retries once, then throws "bad_output". */
  json<T>(messages: ChatMessage[], schema: unknown /* ZodType<T> */, opts?: { temperature?: number; maxTokens?: number; signal?: AbortSignal }): Promise<T>;
  translate?(text: string, to: HelperLang): Promise<string>;
}

export interface ProgressStore {
  append(e: LearningEvent | LearningEvent[]): Promise<void>;
  query(q: { since?: number; feature?: FeatureId; itemKey?: string; limit?: number }): Promise<LearningEvent[]>;
  state(): Promise<LearnerState>;                     // derived, cached
  subscribe(cb: (s: LearnerState) => void): () => void;
}

export interface BackupService {
  create(opts: { includeKeys: boolean; includeMedia: boolean }): Promise<Blob>;    // BackupFile (section 9) as JSON or zip
  restore(file: File, mode: "replace" | "merge"): Promise<{ events: number; cards: number }>;
  lastBackupAt(): Promise<number | null>;
}

export interface Lexicon {
  lookup(form: string): Promise<LexEntry[]>;          // inflected forms resolve to lemmas
}
export interface LexEntry {
  lemma: string; pos: "noun" | "verb" | "adj" | "adv" | "prep" | "conj" | "pron" | "other";
  gender?: "m" | "f" | "n"; plural?: string | null; genitive?: string;
  verb?: { present3: string; preterite: string; participle: string; aux: "haben" | "sein" | "both"; separable?: string; reflexive?: boolean };
  governs?: string[];                                  // "auf + A"
  ipa?: string; glosses: Partial<Record<HelperLang, string[]>>; examples?: { de: string; en?: string }[];
  frequencyRank?: number; level?: Level; source: SourceRef;
}
```

## 8. Feature manifest and Heute plan

```ts
export interface FeatureManifest {
  id: FeatureId;
  nav?: { label: string; icon: string; order: number; placement: "tab" | "rail" | "menu" };
  routes: unknown[];                                      // TanStack Router route objects for this feature
  planProviders?: PlanProvider[];                         // contribute items to the Heute plan
  search?: (q: string) => Promise<SearchHit[]>;           // global search (⌘K)
}
export interface PlanContext { state: LearnerState; level: Level; minutes: number; today: string; interests: string[] }
export interface PlanItem {
  key: string; feature: FeatureId; skill: Skill; title: string; subtitle: string;
  minutes: number; priority: number; href: string; done: boolean;
}
export type PlanProvider = (ctx: PlanContext) => Promise<PlanItem[]>;
export interface SearchHit { title: string; subtitle?: string; href: string; kind: string }
```

## 9. AI tasks, daily content and backup formats

### AI tasks (`packages/ai/tasks`)

Typed functions on top of `AIClient`. Prompts are versioned in `packages/ai/prompts/<feature>/`. Each task has a no-AI
fallback in the calling feature.

| Task | Owner | Input | Output |
| --- | --- | --- | --- |
| `roleplayTurn` (stream) | WS-04 | `{ scenario: Scenario, messages: ChatMessage[], level, state: CoachState, difficulty }` | streamed partner reply |
| `roleplayCoach` (json) | WS-04 | `{ scenario, messages, level, helperLang?, mode: "turn" \| "session" }` | `CoachResult` |
| `gradeOpen` (json) | WS-03 | `{ task: GradeTask, answer, level, helperLang? }` | `GradeResult` |
| `explain` (json) | WS-03 | `{ exercise: Exercise, answer, helperLang? }` | `{ explanation: string }` |
| `articleQuestions` (json) | WS-05 | `{ article: Article (text), level }` | `Article["questions"]` |
| `summaryFeedback` (json) | WS-05, WS-06 | `{ context: string (article text or video title/description), summary, level }` | `GradeResult` |
| `translate` | WS-09 | `{ text, to: HelperLang }` | `string` (Chrome Translator API first, AI provider second, cached) |

```ts
export interface CoachState { goalsDone: string[]; stageId?: string; summary?: string }
export interface CoachResult {
  corrections: GradeError[];
  naturalAlternative?: string;          // how a native speaker would say it, at the learner's level
  goalsDone: string[];                  // goal ids achieved so far
  stageId?: string;
  hints: string[];                      // 3 possible next replies at the learner's level
}
```

### Daily feed (optional static JSON, `pipelines/daily-feed`)

Published by the GitHub Action to GitHub Pages at `data/daily/<yyyy-mm-dd>.json` and `data/daily/latest.json`.
The web build uses it for sources it can't fetch itself; the apps can build the same content on the device.

```ts
export interface DailyFeed {
  version: 1;
  date: string;
  generatedAt: string;
  articles: Article[];                  // tier "full" with text + deterministic exercises; tier "teaser" without text
  videos: VideoItem[];                  // new uploads from catalog channels (last 14 days) + refreshed archive sample
  catalogVersion: string;               // channel catalog revision used
}
```

### Source adapters (`packages/daily`)

```ts
export interface SourceAdapter {
  id: string; name: string;
  tier: "full" | "teaser";
  license: SourceRef["license"];
  cors: boolean;                         // can the web build fetch it directly?
  levels: Level[];
  fetchCandidates(date: string, bridge: NativeBridge): Promise<{ title: string; url: string; teaser?: string; published?: string }[]>;
  fetchFull?(url: string, bridge: NativeBridge): Promise<{ text: string; attribution: string }>;   // tier "full" only
}
```

### Backup file

```ts
export interface BackupFile {
  app: "deutsch-trainer"; version: 2; createdAt: string; device: string;
  events: LearningEvent[];
  cards: { notes: Note[]; states: Record<string, CardState> };
  settings: Record<string, unknown>;
  history: { listening: ListeningFeedback[]; articlesRead: string[]; scenarios: Record<string, unknown> };
  keys?: Record<string, string>;        // only if the learner opted in
  mediaIndex?: { id: string; bytes: number }[];   // media travel in a zip next to backup.json
}
```

Legacy backups (version 1 text from the current app) are imported by WS-02's legacy importer.

## 10. Versioning

`@dt/core` starts at 1.0.0 when Gate 0 passes. Additive changes bump the minor version, breaking changes the major
version; every change is listed in `contract-changes.md` with the affected workstreams.
