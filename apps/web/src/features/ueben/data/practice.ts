// The practice runtime shared by Üben, Kurs and Heute (WS-02): content, the ported generators, the adaptive engine
// and the learner's progress. Loaded once per visit, on the first page that needs it.
//
// State is derived from the event log (D9): `engine.replay(events)`. Two things are not in the log and are kept as
// settings next to it, as the legacy app kept them in localStorage: the recently drawn keys (`seen`, legacy
// `kt4-seen`) and the deck positions of the banks (legacy `kt4-decks`).

import type { DeckStates, GeneratorSet, KasusSettings, TopicsChunk, VocabSourceEntry } from "@dt/content";
import { type LearningEvent, type Rng, createRng } from "@dt/core";
import type { Engine, EngineState, EngineTopic, KasusSessionMode, LeitnerReview, Tier } from "@dt/engine/light";
import { z } from "zod";
import { contentSource } from "./content.js";
import type * as Kit from "./kit.js";
import { type PracticeStorage, practiceStorage } from "./storage.js";

/** Legacy Kasus defaults (DEF in legacy 20-state.js; same as DEFAULT_KASUS_SETTINGS in @dt/content, tested). */
export const DEFAULT_KASUS_SETTINGS: KasusSettings = {
  cases: { N: true, A: true, D: true, G: true },
  dets: { der: true, ein: true, null: true },
  ctx: { wohnen: true, uni: true, amt: true, job: true, text: true },
  traps: false,
};

export type TopicEntry = TopicsChunk["topics"][number];
export type HubTier = Extract<Tier, "G" | "B2" | "C1">;

export interface PracticeSettings {
  kasus: KasusSettings;
  /** Kasus trainer: show the case and its trigger, show the noun's gender (legacy `showCase`, `showGender`). */
  showCase: boolean;
  showGender: boolean;
  kmode: KasusSessionMode;
  /** "Laut-Modus" (legacy `st.speak`). */
  speak: boolean;
  /** Level filter of the hub and Gemischt (legacy `st.hubLv`). */
  hubTier: HubTier | null;
}

/** Where the learner practised last (Heute: "weiter üben"). */
export interface LastPractice {
  topicId: string;
  sub?: number[] | undefined;
  from?: string | undefined;
  ts: number;
}

export const SETTINGS_KEY = "ueben.settings";
export const DECKS_KEY = "ueben.decks";
export const SEEN_KEY = "ueben.seen";
export const LAST_KEY = "ueben.last";
export const COURSE_KEY = "kurs.settings";

/** Kurs: the level shown and the chapter opened last (legacy `st.kursLv`, `st.lastCh`). */
export interface CourseSettings {
  level: "A1" | "A2" | "B1" | "B2" | "C1";
  lastChapter: string | null;
}
const CourseSchema = z.object({
  level: z.enum(["A1", "A2", "B1", "B2", "C1"]).catch("B2"),
  lastChapter: z.string().nullable().catch(null),
});
export const parseCourse = (value: unknown): CourseSettings => {
  const parsed = CourseSchema.safeParse(typeof value === "object" && value !== null ? value : {});
  return parsed.success ? parsed.data : { level: "B2", lastChapter: null };
};

const flags = <K extends string>(keys: readonly [K, ...K[]]) =>
  z.object(Object.fromEntries(keys.map((k) => [k, z.boolean()])) as Record<K, z.ZodBoolean>);

const SettingsSchema = z.object({
  kasus: z
    .object({
      cases: flags(["N", "A", "D", "G"]),
      dets: flags(["der", "ein", "null"]),
      ctx: flags(["wohnen", "uni", "amt", "job", "text"]),
      traps: z.boolean(),
    })
    .catch(DEFAULT_KASUS_SETTINGS),
  showCase: z.boolean().catch(true),
  showGender: z.boolean().catch(true),
  kmode: z.enum(["auto", "tap", "type", "case", "spot", "speak", "mine"]).catch("auto"),
  speak: z.boolean().catch(false),
  hubTier: z.enum(["G", "B2", "C1"]).nullable().catch(null),
});

export const DEFAULT_SETTINGS: PracticeSettings = {
  kasus: DEFAULT_KASUS_SETTINGS,
  showCase: true,
  showGender: true,
  kmode: "auto",
  speak: false,
  hubTier: null,
};

const DeckStatesSchema = z.record(
  z.string(),
  z.object({ n: z.number().int().nonnegative(), q: z.array(z.number().int()), last: z.number().int().optional() }),
);
const SeenSchema = z.record(z.string(), z.array(z.string()));
const LastSchema = z.object({
  topicId: z.string(),
  sub: z.array(z.number()).optional(),
  from: z.string().optional(),
  ts: z.number(),
});

export function parseSettings(value: unknown): PracticeSettings {
  if (typeof value !== "object" || value === null) return DEFAULT_SETTINGS;
  const parsed = SettingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...value });
  return parsed.success ? (parsed.data as PracticeSettings) : DEFAULT_SETTINGS;
}

export const parseLast = (value: unknown): LastPractice | null => {
  const parsed = LastSchema.safeParse(value);
  return parsed.success ? (parsed.data as LastPractice) : null;
};

export interface Practice {
  readonly topics: readonly TopicEntry[];
  readonly categories: TopicsChunk["categories"];
  readonly storage: PracticeStorage;
  readonly set: GeneratorSet;
  topic(id: string): TopicEntry | undefined;
  engine(): Engine<LeitnerReview>;
  state(): EngineState;
  settings(): PracticeSettings;
  last(): LastPractice | null;
  /** Version that changes on every state or settings change (for React). */
  version(): number;
  subscribe(cb: () => void): () => void;
  /** A new random stream for a session (seeded; generators never use Math.random). */
  rng(): Rng;
  /** Records an answer: appends the event, takes the engine state, keeps seen keys and deck positions. */
  commit(event: LearningEvent | null, state: EngineState): Promise<void>;
  /** Appends events the engine does not own (reading quiz) and keeps them in the log. */
  appendEvents(events: LearningEvent[]): Promise<void>;
  updateSettings(patch: Partial<PracticeSettings>): Promise<void>;
  setLast(last: Omit<LastPractice, "ts">): Promise<void>;
  course(): CourseSettings;
  setCourse(patch: Partial<CourseSettings>): Promise<void>;
  /** Every event of the log (reading results, today's work). */
  events(): readonly LearningEvent[];
}

function seedNumber(): number {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return a[0] ?? Date.now();
}

/** Builds the runtime from loaded parts (exported for tests). */
export function createPractice(input: {
  kit: typeof Kit;
  topics: TopicsChunk;
  vocabulary: readonly VocabSourceEntry[];
  storage: PracticeStorage;
  events: LearningEvent[];
  settings: unknown;
  decks: unknown;
  seen: unknown;
  last: unknown;
  course?: unknown;
}): Practice {
  const topics = input.topics.topics;
  const engineTopics: readonly EngineTopic[] = topics;
  let settings = parseSettings(input.settings);
  const decks = DeckStatesSchema.safeParse(input.decks);
  const { createGenerators, createEngine, createItemSource } = input.kit;
  const set = createGenerators({
    topics,
    vocabulary: input.vocabulary,
    ...(decks.success ? { decks: decks.data as DeckStates } : {}),
    kasus: settings.kasus,
  });
  const build = () =>
    createEngine({ topics: engineTopics, items: createItemSource(set, engineTopics, settings.kasus) });
  let engine = build();
  const log = [...input.events];
  const seen = SeenSchema.safeParse(input.seen);
  let state: EngineState = { ...engine.replay(log), seen: seen.success ? seen.data : {} };
  let last = parseLast(input.last);
  let course = parseCourse(input.course);
  let version = 0;
  const listeners = new Set<() => void>();
  const changed = () => {
    version++;
    for (const cb of listeners) cb();
  };
  const byId = new Map(topics.map((t) => [t.id, t]));

  return {
    topics,
    categories: input.topics.categories,
    storage: input.storage,
    set,
    topic: (id) => byId.get(id),
    engine: () => engine,
    state: () => state,
    settings: () => settings,
    last: () => last,
    version: () => version,
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    rng: () => createRng(seedNumber()),
    async commit(event, next) {
      state = next;
      if (event) log.push(event);
      changed();
      await Promise.all([
        event ? input.storage.append(event) : Promise.resolve(),
        input.storage.setSetting(SEEN_KEY, next.seen),
        input.storage.setSetting(DECKS_KEY, set.decks.toJSON()),
      ]);
    },
    async appendEvents(events) {
      log.push(...events);
      state = events.reduce((s, e) => engine.applyEvent(s, e), state);
      changed();
      await input.storage.append(events);
    },
    async updateSettings(patch) {
      const kasusChanged = patch.kasus !== undefined && patch.kasus !== settings.kasus;
      settings = { ...settings, ...patch };
      if (kasusChanged) engine = build();
      changed();
      await input.storage.setSetting(SETTINGS_KEY, settings);
    },
    course: () => course,
    async setCourse(patch) {
      course = { ...course, ...patch };
      changed();
      await input.storage.setSetting(COURSE_KEY, course);
    },
    async setLast(next) {
      last = { ...next, ts: Date.now() };
      changed();
      await input.storage.setSetting(LAST_KEY, last);
    },
    events: () => log,
  };
}

let loading: Promise<Practice> | null = null;

/** The runtime for this visit; loads content and progress on the first call. */
export function loadPractice(): Promise<Practice> {
  if (!loading) {
    const pending = (async () => {
      const content = contentSource();
      const [kit, topics, b2, c1, storage] = await Promise.all([
        import("./kit.js"),
        content.load("topics"),
        content.load("vocab/B2"),
        content.load("vocab/C1"),
        practiceStorage(),
      ]);
      const [events, settings, decks, seen, last, course] = await Promise.all([
        storage.events(),
        storage.getSetting(SETTINGS_KEY),
        storage.getSetting(DECKS_KEY),
        storage.getSetting(SEEN_KEY),
        storage.getSetting(LAST_KEY),
        storage.getSetting(COURSE_KEY),
      ]);
      return createPractice({
        kit,
        topics,
        vocabulary: [...b2.entries, ...c1.entries],
        storage,
        events,
        settings,
        decks,
        seen,
        last,
        course,
      });
    })();
    // A failed load (offline before the first visit, a storage error) is not cached: "Erneut versuchen" retries.
    pending.catch(() => {
      if (loading === pending) loading = null;
    });
    loading = pending;
  }
  return loading;
}
