// Generator registry: the ids in content/topics.json → ported generators returning @dt/core Exercises.
// Ids (lane 2a's scheme): "bank:<bank id>", "vocab:<scope>", otherwise the legacy function name. The two topics with
// their own engine have no generators in topics.json (`special`); their generators are listed in SPECIAL_GENERATORS.

import { type Exercise, type Generator, type Level, type Rng, type Skill, createRng } from "@dt/core";
import { bankDraw, bankItem } from "./bank.js";
import { BANKS, gPron, pronounItem } from "./banks.js";
import { type ExerciseMeta, kasusExercise, toExercise } from "./exercise.js";
import { DEFAULT_KASUS_SETTINGS, type KasusSettings, gMine, genKasus, kasusKey, mineItem } from "./kasus.js";
import {
  gDaWo,
  gIQ,
  gKA,
  gMF,
  gNSconn,
  gNStiles,
  gNeg,
  gNom,
  gPA,
  gRel,
  gVP,
  gWS,
  gWV,
  gZW,
  gZu,
  gZuPerf,
} from "./satzbau.js";
import type { RawItem } from "./types.js";
import { type DeckStates, DeckStore, type GenContext } from "./util.js";
import {
  gBrauchen,
  gFut1,
  gFut2,
  gK1,
  gK2a,
  gK2main,
  gK2modal,
  gK2past,
  gModPerf,
  gModSubj,
  gModZu,
  gPassErsatz,
  gPassiv,
  gPassivWorden,
  gPassivZustand,
  gPerfAux,
  gPerfP2,
  gPerfTiles,
  gPlusq,
  gPrt,
  gRefl,
  gTrenn,
} from "./verben.js";
import { VocabPools, type VocabSourceEntry, gVocab } from "./vocab.js";

type RawGenerator = (ctx: GenContext) => RawItem;

/** Generators named after the legacy functions. */
export const NAMED_GENERATORS: Readonly<Record<string, RawGenerator>> = {
  gPrt,
  gPerfTiles,
  gPerfP2,
  gPerfAux,
  gPlusq,
  gFut1,
  gFut2,
  gK2a,
  gK2main,
  gK2past,
  gK2modal,
  gK1,
  gPassiv,
  gPassivWorden,
  gPassivZustand,
  gPassErsatz,
  gModPerf,
  gModZu,
  gBrauchen,
  gModSubj,
  gRefl,
  gTrenn,
  gWV,
  gVP,
  gDaWo,
  gWS,
  gMF,
  gNSconn,
  gNStiles,
  gKA,
  gZW,
  gRel,
  gZu,
  gZuPerf,
  gIQ,
  gNeg,
  gNom,
  gPA,
};

/** Generator id of the Kasus phrase engine (legacy `build`). */
export const KASUS_PHRASE = "kasus:phrase";
/** "Meine Fehler", a separate Kasus mode (not part of the topic's automatic draw). */
export const KASUS_MINE = "bank:mine";
export const PRONOUN_DECK = "bank:pron";

/** Draw lists of the topics with their own engine (topics.json lists none for them, CCR-004). */
export const SPECIAL_GENERATORS: Readonly<Record<"kasus" | "pron", readonly string[]>> = {
  kasus: [KASUS_PHRASE],
  pron: [PRONOUN_DECK],
};
/** Every generator a special topic owns, including modes outside the draw list. */
const SPECIAL_OWNED: Readonly<Record<"kasus" | "pron", readonly string[]>> = {
  kasus: [KASUS_PHRASE, KASUS_MINE],
  pron: [PRONOUN_DECK],
};

/** The topic fields the registry needs (a compiled topic from the `topics` chunk fits). */
export interface TopicInput {
  id: string;
  level: Level;
  category: string;
  refId?: string | undefined;
  generators: readonly string[];
  special?: "kasus" | "pron" | undefined;
}

export interface GeneratorSetInput {
  topics: readonly TopicInput[];
  /** Compiled vocabulary of all levels (chunks `vocab/B2` and `vocab/C1`), for the `vocab:*` generators. */
  vocabulary: readonly VocabSourceEntry[];
  /** Persisted deck state (legacy `kt4-decks`); decks start fresh without it. */
  decks?: DeckStates;
  /** Kasus trainer settings; legacy defaults without it. */
  kasus?: KasusSettings;
}

export interface GeneratorSet {
  readonly decks: DeckStore;
  /** All generators by id. */
  readonly generators: ReadonlyMap<string, Generator>;
  get(id: string): Generator | undefined;
  /** The topic's draw list in legacy order (duplicates weight the draw). */
  drawList(topicId: string): readonly string[];
  /** One exercise like the legacy topic draw `rnd(TOPIC[tp].g)()` (without the "recently seen" retry, lane 2c). */
  draw(topicId: string, rng: Rng): Exercise;
  /** The raw legacy-shaped item of a non-Kasus generator (parity harness and QA). */
  raw(id: string, rng: Rng): RawItem;
  /** `count` topic draws from `createRng(seed)` (QA, tests). */
  sample(topicId: string, count: number, seed: string): Exercise[];
  /** Every row of a bank-like generator (`byIndex`), in order; [] for other generators. */
  rows(id: string, seed: string): Exercise[];
}

const skillOf = (topic: TopicInput): Skill => (topic.category === "wo" ? "wortschatz" : "grammatik");

function rawGenerator(id: string, pools: VocabPools): RawGenerator | null {
  if (id === KASUS_MINE) return gMine;
  if (id === PRONOUN_DECK) return gPron;
  if (id.startsWith("bank:")) {
    const bank = BANKS[id.slice(5)];
    return bank ? (ctx) => bankDraw(bank, ctx) : null;
  }
  if (id.startsWith("vocab:")) {
    const scope = id.slice(6);
    return (ctx) => gVocab(pools, scope, ctx);
  }
  return NAMED_GENERATORS[id] ?? null;
}

function byIndexOf(id: string): ((i: number, rng: Rng) => RawItem | null) | null {
  if (id === PRONOUN_DECK) return (i) => pronounItem(i);
  if (id === KASUS_MINE) return (i) => mineItem(i);
  if (!id.startsWith("bank:")) return null;
  const bank = BANKS[id.slice(5)];
  return bank ? (i, rng) => bankItem(bank, i, rng) : null;
}

/** Builds every generator the topics use. Throws on an unknown generator id. */
export function createGenerators(input: GeneratorSetInput): GeneratorSet {
  const decks = new DeckStore(input.decks);
  const pools = new VocabPools(input.vocabulary);
  const kasusSettings = input.kasus ?? DEFAULT_KASUS_SETTINGS;
  const generators = new Map<string, Generator>();
  const raws = new Map<string, RawGenerator>();
  const drawLists = new Map<string, readonly string[]>();

  for (const topic of input.topics) {
    const meta: ExerciseMeta = { topicId: topic.id, level: topic.level, skill: skillOf(topic), refId: topic.refId };
    const owned = topic.special ? SPECIAL_OWNED[topic.special] : topic.generators;
    drawLists.set(topic.id, topic.special ? SPECIAL_GENERATORS[topic.special] : topic.generators);
    for (const id of owned) {
      const existing = generators.get(id);
      if (existing) {
        if (existing.topicId !== topic.id)
          throw new Error(`generator ${id} is used by ${existing.topicId} and ${topic.id}`);
        continue;
      }
      if (id === KASUS_PHRASE) {
        generators.set(id, {
          id,
          topicId: topic.id,
          level: topic.level,
          make: (rng) => {
            const phrase = genKasus(rng, { settings: kasusSettings });
            return kasusExercise(phrase, kasusKey(phrase), meta);
          },
        });
        continue;
      }
      const raw = rawGenerator(id, pools);
      if (!raw) throw new Error(`topic ${topic.id}: unknown generator ${id}`);
      raws.set(id, raw);
      const byIndex = byIndexOf(id);
      generators.set(id, {
        id,
        topicId: topic.id,
        level: topic.level,
        make: (rng) => toExercise(raw({ rng, decks }), meta),
        ...(byIndex
          ? {
              byIndex: (i: number, rng: Rng) => {
                const it = byIndex(i, rng);
                return it ? toExercise(it, meta) : null;
              },
            }
          : {}),
      });
    }
  }

  const get = (id: string) => generators.get(id);
  const draw = (topicId: string, rng: Rng): Exercise => {
    const list = drawLists.get(topicId);
    if (!list || list.length === 0) throw new Error(`topic ${topicId} has no generators`);
    const g = get(rng.pick(list));
    if (!g) throw new Error(`topic ${topicId}: generator missing`);
    return g.make(rng);
  };
  return {
    decks,
    generators,
    get,
    drawList: (topicId) => drawLists.get(topicId) ?? [],
    draw,
    raw(id, rng) {
      const raw = raws.get(id);
      if (!raw) throw new Error(`no raw generator ${id}`);
      return raw({ rng, decks });
    },
    sample(topicId, count, seed) {
      const rng = createRng(seed);
      return Array.from({ length: count }, () => draw(topicId, rng));
    },
    rows(id, seed) {
      const g = get(id);
      if (!g?.byIndex) return [];
      const rng = createRng(seed);
      const out: Exercise[] = [];
      for (let i = 0; ; i++) {
        const ex = g.byIndex(i, rng);
        if (!ex) return out;
        out.push(ex);
      }
    },
  };
}
