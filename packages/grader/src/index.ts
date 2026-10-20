// @dt/grader — grading and correction engine (WS-03).
// Lane 3a: deterministic layers L0 normaliser, L1 accepted answers, L2 German-aware diff; no AI needed.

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
