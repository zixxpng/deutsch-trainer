// Valid fixtures for every contract. Typed with the contract types, so they also check the TypeScript side.
// People and texts are fictional.

import type {
  Article,
  BackupFile,
  CardState,
  Chapter,
  CoachResult,
  DailyFeed,
  Exercise,
  GradeResult,
  LearningEvent,
  ListeningItem,
  Note,
  Scenario,
  SourceRef,
  Topic,
  VideoItem,
  YouTubeChannel,
} from "../src/index.js";

export const ownSource: SourceRef = { kind: "original", license: "proprietary-own" };

export const externalSource: SourceRef = {
  kind: "external",
  license: "CC-BY-SA",
  attribution: "Klexikon, Autorinnen und Autoren, CC BY-SA 4.0",
  sourceUrl: "https://klexikon.zum.de/wiki/Fahrrad",
};

const base = {
  topicId: "passiv",
  level: "B2",
  skill: "grammatik",
  prompt: "Ergänze die richtige Form.",
  explanation: "Vorgangspassiv: werden + Partizip II.",
  source: ownSource,
} as const;

export const exercises: Record<Exercise["kind"], Exercise> = {
  choice: {
    ...base,
    id: "b2.passiv.choice#1",
    key: "b2.passiv.choice.1",
    kind: "choice",
    sentence: "Das Haus ___ gerade renoviert.",
    options: ["wird", "ist", "hat"],
    answer: "wird",
  },
  gap: {
    ...base,
    id: "b2.passiv.gap#1",
    key: "b2.passiv.gap.1",
    kind: "gap",
    sentence: "Der Brief ___ gestern ___.",
    answers: [["wurde"], ["geschrieben"]],
    lemmaHint: "schreiben",
  },
  tiles: {
    ...base,
    id: "b2.passiv.tiles#1",
    key: "b2.passiv.tiles.1",
    kind: "tiles",
    pre: "Die Straße",
    post: ".",
    tiles: ["wird", "morgen", "gesperrt"],
    decoys: ["hat"],
    alternatives: [["wird", "gesperrt", "morgen"]],
  },
  rewrite: {
    ...base,
    id: "b2.passiv.rewrite#1",
    key: "b2.passiv.rewrite.1",
    kind: "rewrite",
    original: "Man repariert die Heizung.",
    instruction: "Forme ins Passiv um.",
    models: ["Die Heizung wird repariert."],
    target: "Passiv Präsens",
  },
  open: {
    ...base,
    id: "b2.forum#1",
    key: "b2.forum.1",
    skill: "schreiben",
    kind: "open",
    question: "Schreib einen Forumsbeitrag zum Thema Homeoffice.",
    rubricId: "forum-b2",
    minWords: 80,
    maxWords: 150,
  },
  dictation: {
    ...base,
    id: "b2.diktat#1",
    key: "b2.diktat.1",
    skill: "hoeren",
    kind: "dictation",
    audioId: "audio-diktat-1",
    transcript: "Morgen wird die Brücke geöffnet.",
  },
  kasus: {
    ...base,
    id: "b2.kasus#1",
    key: "b2.kasus.1",
    topicId: "kasus",
    kind: "kasus",
    phrase: { det: "ein", noun: "Nachbar", case: "dat" },
  },
};

export const topic: Topic = {
  id: "passiv",
  level: "B2",
  category: "Verben",
  title: "Passiv",
  subtitle: "Vorgangs- und Zustandspassiv",
  rule: "werden + Partizip II",
  generators: ["b2.passiv.choice", "b2.passiv.gap"],
};

export const chapter: Chapter = {
  id: "B2-1",
  level: "B2",
  number: 1,
  title: "Zuhause",
  themes: "Wohnen, Nachbarschaft",
  intro: {
    summary: "Über Wohnformen sprechen.",
    words: [{ lemma: "die Nachbarschaft", kind: "N", article: "die", plural: null, definition: "die Leute nebenan" }],
  },
  modules: [
    {
      skills: ["L", "S"],
      summary: "Eine Wohngemeinschaft stellt sich vor.",
      words: [],
      redemittel: ["meinung"],
      scenarioIds: ["sc-wg"],
      reading: {
        title: "Leben in der WG",
        text: "Amira und Jonas teilen sich eine Küche.",
        questions: [{ q: "Was teilen sie sich?", answer: "eine Küche", distractors: ["ein Auto", "ein Bad"] }],
      },
    },
  ],
  grammar: [{ title: "Passiv", refId: "passiv", practice: [{ topicId: "passiv", generatorIdx: [0, 1] }] }],
  vocabulary: [{ lemma: "umziehen", kind: "V", definition: "die Wohnung wechseln", example: "Wir ziehen im Mai um." }],
  redemittel: ["meinung"],
  source: ownSource,
};

export const scenario: Scenario = {
  id: "sc-heizung",
  level: "B1",
  group: "alltag",
  type: "dialog",
  title: "Die Heizung ist kaputt",
  situation: "Deine Heizung funktioniert seit zwei Tagen nicht.",
  learnerRole: "Du bist Mieterin und rufst die Hausverwaltung an.",
  persona: {
    name: "Frau Okafor",
    role: "Hausverwaltung",
    register: "Sie",
    traits: ["freundlich", "etwas gestresst"],
    speakingStyle: "kurze Sätze",
    hiddenAgenda: "will die Reparatur auf nächste Woche schieben",
    opening: "Hausverwaltung Okafor, guten Tag.",
  },
  goals: [
    { id: "g1", text: "Das Problem beschreiben" },
    { id: "g2", text: "Einen Termin vereinbaren" },
  ],
  stages: [{ id: "s1", goalIds: ["g1"], complication: "Der Techniker ist krank." }],
  levelConstraints: "B1: Präsens, Perfekt, Modalverben",
  redemittel: ["beschwerde"],
  source: ownSource,
};

export const article: Article = {
  id: "a1b2c3",
  date: "2026-10-19",
  tier: "full",
  source: { name: "Klexikon", url: "https://klexikon.zum.de/wiki/Fahrrad" },
  license: "CC-BY-SA",
  attribution: "Klexikon, CC BY-SA 4.0",
  title: "Fahrrad",
  teaser: "Ein Fahrrad hat meistens zwei Räder.",
  text: "Ein Fahrrad hat meistens zwei Räder. Man tritt in die Pedale.",
  wordCount: 12,
  readingMinutes: 1,
  level: "A2",
  levelConfidence: 0.8,
  metrics: { wst: 3.1, avgSentenceLen: 6, rareWordShare: 0.05, subordinateRate: 0 },
  topics: ["verkehr"],
  glossary: [{ lemma: "das Pedal", kind: "N", article: "das", plural: "Pedale", definition: "Teil zum Treten" }],
  exercises: [exercises.gap],
  questions: [{ id: "q1", kind: "truefalse", q: "Ein Fahrrad hat drei Räder.", answer: "falsch" }],
  origin: "device",
  fetchedAt: "2026-10-19T06:00:00Z",
};

export const channel: YouTubeChannel = {
  channelId: "UCfictional0000000000000",
  name: "Deutsch im Alltag",
  levels: ["A2", "B1"],
  kinds: ["learner", "vlog"],
  topics: ["alltag"],
  variety: "AT",
  playlists: [{ id: "PLfictional", title: "Einkaufen", level: "A2" }],
  notes: "langsam gesprochen, mit Untertiteln",
};

export const video: VideoItem = {
  videoId: "abc123xyz00",
  channelId: channel.channelId,
  title: "Auf dem Markt",
  publishedAt: "2026-10-18T10:00:00Z",
  level: "A2",
  embeddable: true,
  source: {
    kind: "external",
    license: "link-only",
    attribution: "Deutsch im Alltag",
    sourceUrl: "https://www.youtube.com/watch?v=abc123xyz00",
  },
};

export const listeningItem: ListeningItem = {
  id: "hoeren-markt",
  title: "Auf dem Wochenmarkt",
  level: "A2",
  topics: ["einkaufen"],
  script: [
    { speaker: "Lena", text: "Was kosten die Äpfel?" },
    { speaker: "Händler", text: "Zwei Euro das Kilo." },
  ],
  audio: {
    url: "audio/markt.mp3",
    durationSec: 20,
    timestamps: [{ start: 0, end: 2.5, text: "Was kosten die Äpfel?" }],
  },
  tasks: [exercises.choice],
  source: { kind: "generated", license: "proprietary-own", generatedBy: "fixture-model", reviewed: true },
};

export const note: Note = {
  id: "note-tisch",
  deckId: "deck-a1",
  level: "A1",
  fields: { lemma: "Tisch", article: "der", plural: "Tische", meaning_en: "table" },
  templates: ["vocab-de-meaning", "article", "plural"],
  tags: ["a1", "wohnen"],
  source: ownSource,
};

export const gradeResult: GradeResult = {
  verdict: "partial",
  score: 0.8,
  layer: "rules",
  errors: [
    {
      start: 4,
      end: 10,
      text: "strasse",
      suggestion: "Straße",
      tag: "GROSS_KLEIN",
      severity: "minor",
      message: "Nomen schreibt man groß.",
      refId: "rechtschreibung",
    },
  ],
  corrected: "Die Straße wird gesperrt.",
  rubric: [{ criterion: "Sprache", score: 3, max: 4, comment: "Kleine Fehler." }],
  cefr: "B1",
  confidence: 0.9,
  srsRating: 2,
};

export const learningEvent: LearningEvent = {
  id: "019a0000-0000-7000-8000-000000000001",
  ts: 1_760_000_000_000,
  feature: "ueben",
  skill: "grammatik",
  itemKey: "b2.passiv.gap.1",
  topicId: "passiv",
  level: "B2",
  mode: "type",
  difficulty: 1050,
  outcome: { verdict: "wrong", score: 0, errors: ["VERB.PASSIV"] },
  durationMs: 4200,
  meta: { hinted: true, attempt: 2, source: "round" },
};

export const coachResult: CoachResult = {
  corrections: gradeResult.errors,
  naturalAlternative: "Könnten Sie bitte heute noch jemanden schicken?",
  goalsDone: ["g1"],
  stageId: "s1",
  hints: ["Frag nach einem Termin.", "Sag, dass es dringend ist.", "Bedank dich."],
};

export const cardState: CardState = {
  due: 1_760_086_400_000,
  stability: 3.2,
  difficulty: 5.1,
  elapsedDays: 1,
  scheduledDays: 3,
  reps: 2,
  lapses: 0,
  state: "review",
  last: 1_760_000_000_000,
};

export const dailyFeed: DailyFeed = {
  version: 1,
  date: "2026-10-19",
  generatedAt: "2026-10-19T05:00:00Z",
  articles: [article],
  videos: [video],
  catalogVersion: "2026-10-01",
};

export const backupFile: BackupFile = {
  app: "deutsch-trainer",
  version: 2,
  createdAt: "2026-10-19T12:00:00Z",
  device: "Laptop",
  events: [learningEvent],
  cards: { notes: [note], states: { "note-tisch:article": cardState } },
  settings: { theme: "light", minutes: 15 },
  history: {
    listening: [{ videoId: video.videoId, date: "2026-10-19", comprehension: 4, difficulty: "passt", minutes: 6 }],
    articlesRead: [article.id],
    scenarios: { "sc-heizung": { done: true } },
  },
  mediaIndex: [{ id: "audio-1", bytes: 2048 }],
};
