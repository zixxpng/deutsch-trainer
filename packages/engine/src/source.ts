// Where the engine gets its items: the ported generators of @dt/content (`createGenerators`) plus the Kasus phrase
// engine with the options the trainer modes need (all cases for "Kasus?", rebuilding a phrase after a mistake).

import {
  DEFAULT_KASUS_SETTINGS,
  type GeneratorSet,
  KASUS_MINE,
  KASUS_PHRASE,
  type KasusPhraseData,
  type KasusSettings,
  PRONOUN_DECK,
  buildKasus,
  kasusExercise,
  kasusKey,
  kasusPhrase,
  kasusSpot,
} from "@dt/content";
import type { Exercise, Rng } from "@dt/core";
import { type EngineTopic, skillOf } from "./topics.js";

export interface KasusDraw {
  exercise: Exercise;
  phrase: KasusPhraseData;
}

/** Everything the engine draws. `createItemSource` builds it from a generator set; tests may stub it. */
export interface ItemSource {
  /** Generator ids of a topic in legacy order (duplicates weight the draw). */
  drawList(topicId: string): readonly string[];
  /** One item from a generator. */
  make(generatorId: string, rng: Rng): Exercise;
  /** A bank row by index (reviews), or null if the bank or row does not exist. */
  bankRow(bankId: string, index: number, rng: Rng): Exercise | null;
  hasBank(bankId: string): boolean;
  /** Kasus phrase (legacy `build(fixed, allCases)`); null only when a fixed phrase cannot be rebuilt. */
  kasus(
    rng: Rng,
    opts: { allCases: boolean; fixed?: { template: number; noun: string } | undefined },
  ): KasusDraw | null;
  /** Spot mode: which word is replaced by a wrong form (legacy `spotNew`). */
  kasusSpot(phrase: KasusPhraseData, rng: Rng): { alt: number; word: string | null };
  /** Next pronoun-deck item (legacy `pronNew`) and "Meine Fehler" item (legacy `mineNew`). */
  pronoun(rng: Rng): Exercise;
  mine(rng: Rng): Exercise;
}

export function createItemSource(
  set: GeneratorSet,
  topics: readonly EngineTopic[],
  kasus: KasusSettings = DEFAULT_KASUS_SETTINGS,
): ItemSource {
  const generator = (id: string) => {
    const g = set.get(id);
    if (!g) throw new Error(`unknown generator ${id}`);
    return g;
  };
  const kasusTopic = topics.find((t) => t.special === "kasus");
  return {
    drawList: (topicId) => set.drawList(topicId),
    make: (id, rng) => generator(id).make(rng),
    bankRow(bankId, index, rng) {
      const g = set.get(`bank:${bankId}`);
      return g?.byIndex ? g.byIndex(index, rng) : null;
    },
    hasBank: (bankId) => !!set.get(`bank:${bankId}`)?.byIndex,
    kasus(rng, { allCases, fixed }) {
      const c = buildKasus(rng, kasus, allCases, fixed);
      if (!c) return null;
      const phrase = kasusPhrase(c);
      const g = generator(KASUS_PHRASE);
      const meta = {
        topicId: g.topicId,
        level: g.level,
        skill: kasusTopic ? skillOf(kasusTopic) : ("grammatik" as const),
        refId: kasusTopic?.refId,
      };
      return { exercise: kasusExercise(phrase, kasusKey(phrase), meta), phrase };
    },
    kasusSpot: (phrase, rng) => kasusSpot(phrase.tokens, rng),
    pronoun: (rng) => generator(PRONOUN_DECK).make(rng),
    mine: (rng) => generator(KASUS_MINE).make(rng),
  };
}
