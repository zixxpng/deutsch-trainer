// @dt/daily — Daily reading articles, YouTube shuffle, and feed ingestion
// Owned by WS-05 (Daily articles) and WS-06 (Listening)

export const DAILY_PACKAGE = "@dt/daily";

export { buildArticle, type BuildOptions, type RawArticle } from "./articles/build.js";
export {
  type ArticleFilter,
  buildDay,
  type BuildDayOptions,
  type DayResult,
  filterArticles,
  KEEP_DAYS,
  mergeDays,
  pickForLearner,
  topicsOf,
} from "./articles/daily.js";
export { buildExercises, pickGlossary } from "./articles/exercises.js";
export { findNouns, type NounCandidate, suffixGender, withLexicon } from "./articles/nouns.js";
export {
  countSyllables,
  estimateLevel,
  LEVEL_WORDS,
  readabilityMetrics,
  readingMinutes,
} from "./articles/readability.js";
export {
  type Candidate,
  FULL_TEXT_SOURCES,
  type FullTextSource,
  klexikon,
  miniKlexikon,
  wikipedia,
} from "./articles/sources/index.js";
export { type Fetcher, SourceError } from "./articles/sources/mediawiki.js";
export { featuredTitle, featuredUrl } from "./articles/sources/wikipedia.js";
export { countWords, htmlToParagraphs, paragraphs, splitSentences, words } from "./articles/text.js";
