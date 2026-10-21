// @dt/grader — grading and correction engine (WS-03).
// Lane 3a: deterministic layers L0 normaliser, L1 accepted answers, L2 German-aware diff, L3 lexicon rules,
// and the writing analysis for open tasks; no AI needed.

export const GRADER_PACKAGE = "@dt/grader";

export { createGrader, gradeSync, requiredStartOf, toGradeError } from "./grader.js";
export type { DeterministicGrader, GradeContext, GraderOptions } from "./grader.js";
export { compare, buildExpected } from "./compare.js";
export type { Comparison } from "./compare.js";
export { classifyPair, orthoDiff, paradigmTag } from "./classify.js";
export { normaliseAnswer, tokenize, fold, gapIsSentenceInitial } from "./normalise.js";
export type { Token } from "./normalise.js";
export { damerauLevenshtein, describeEdit, similarity } from "./distance.js";
export { align, pairScore } from "./align.js";
export { analyse, chunk, diagnose, identityReference, variants } from "./structure.js";
export { verdictOf, scoreOf, srsRating, confidenceOf } from "./verdict.js";
export { DEFAULT_SEVERITY, MESSAGES_DE, renderMessage, renderHelper, tagInfo } from "./taxonomy.js";
export type { MessageParams, MessageTable, TagInfo } from "./taxonomy.js";
export { MESSAGES_EN } from "./i18n/en.js";
export { detCells, detForm, adjectiveEnding, weakEnd, DER, EIN, SIG, STRONG } from "./german/kasus.js";
export type { Finding, TaskInfo } from "./types.js";
export { refineWithLexicon, PREP_CASES } from "./rules/index.js";
export {
  analyseOpen,
  analyseWriting,
  rubricChecklist,
  writingTips,
  RUBRICS,
  RUBRIC_MIN_WORDS,
  STRUCTURES,
  wordCount,
} from "./writing/index.js";
export type { StructureId, WritingAnalysis, WritingOptions } from "./writing/index.js";
export {
  APPEAL_SCORE,
  answerHighlights,
  canAppeal,
  expectedAnswers,
  rubricView,
  selfAppeal,
  wordDiff,
} from "./feedback/index.js";
export type {
  AnswerHighlights,
  AnswerSegment,
  AppealEvent,
  DiffToken,
  MarkSegment,
  RubricItemView,
  TextSegment,
} from "./feedback/index.js";
