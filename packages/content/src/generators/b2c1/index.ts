// Ported B2/C1 generators and banks (task 2.3). Browser-safe: no Node imports.

export type { DeckState, DeckStates, GenContext } from "./util.js";
export { DeckStore } from "./util.js";
export type { Bank } from "./bank.js";
export { bankItem, bankDraw } from "./bank.js";
export { BANKS, MODBEH, MODVER, pronounItem } from "./banks.js";
export type { GapItem, McItem, RawItem, TilesItem } from "./types.js";
export {
  type ExerciseMeta,
  type LegacyMode,
  GENERATOR_SOURCE,
  answerText,
  exerciseId,
  exerciseSchemaProblems,
  kasusExercise,
  legacyModes,
  legacyText,
  presentationModes,
  rewriteView,
  toExercise,
} from "./exercise.js";
export {
  type KasusBuild,
  type KasusChainStep,
  type KasusGenOptions,
  type KasusPart,
  type KasusPhraseData,
  type KasusRole,
  type KasusSettings,
  type KasusSlot,
  type KasusToken,
  DEFAULT_KASUS_SETTINGS,
  DETS,
  buildKasus,
  genKasus,
  kasusKey,
  kasusPhrase,
  kasusSlots,
  kasusSpot,
  kasusTokens,
  mineItem,
} from "./kasus.js";
export { type VocItem, type VocabSourceEntry, VocabPools, toVocItem } from "./vocab.js";
export {
  type GeneratorSet,
  type GeneratorSetInput,
  type TopicInput,
  KASUS_MINE,
  KASUS_PHRASE,
  NAMED_GENERATORS,
  PRONOUN_DECK,
  SPECIAL_GENERATORS,
  createGenerators,
} from "./registry.js";
