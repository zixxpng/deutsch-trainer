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
export {
  type Inline,
  inlineText,
  type ListItem,
  type MdBlock,
  parseInline,
  parseMarkdown,
} from "./articles/markdown.js";
export {
  blockSegments,
  categoryLabel,
  clearMarks,
  extend,
  fromCharMarks,
  type Mark,
  markAt,
  type Piece,
  phraseOf,
  type Segment,
  selfTest,
  type SelfTestInput,
  sentenceAround,
  setMark,
  type TextBlock,
  type Token,
  type Tokenized,
  tokenize,
} from "./articles/marks.js";
export { findNouns, type NounCandidate, suffixGender, withLexicon } from "./articles/nouns.js";
export {
  type CharMark,
  colourCategory,
  entryArticle,
  findEntry,
  MARK_CATEGORIES,
  type MarkCategory,
  type NoteEntry,
  noteEntries,
  parseStudyNote,
  plainInline,
  type StudyNote,
  termWords,
} from "./articles/obsidian.js";
export { bodyParagraphs, buildOwnArticle, type OwnTextInput, ownTextId } from "./articles/own.js";
export {
  countSyllables,
  estimateLevel,
  LEVEL_WORDS,
  readabilityMetrics,
  readingMinutes,
} from "./articles/readability.js";
export {
  type Candidate,
  dailyFromCategory,
  FULL_TEXT_SOURCES,
  type FullTextSource,
  klexikon,
  miniKlexikon,
  wikipedia,
  wikivoyage,
} from "./articles/sources/index.js";
export {
  articleSlugs,
  DEUTSCH_LESEN_ORIGIN,
  type DeutschLesenPage,
  deutschLesen,
  parseArticlePage,
  parseArticleUrl,
} from "./articles/sources/deutsch-lesen.js";
export { categoryTitles, type Fetcher, SourceError } from "./articles/sources/mediawiki.js";
export { featuredTitle, featuredUrl } from "./articles/sources/wikipedia.js";
export {
  canTelc,
  sectionsOf,
  TELC_MIN_SECTIONS,
  type TelcHeading,
  type TelcSection,
  type TelcTask,
  telcTeil1,
} from "./articles/telc.js";
export { countWords, htmlToParagraphs, paragraphs, splitSentences, words } from "./articles/text.js";
