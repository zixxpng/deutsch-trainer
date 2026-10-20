// @dt/content — content schemas, compiled-chunk types and the runtime content source (browser-safe).
// Owned by WS-02 (Content and engine port). The Node-only compiler lives in "@dt/content/compiler".

export * from "./schemas.js";
export * from "./chunks.js";
export {
  createFetchContentSource,
  createInlineContentSource,
  type ContentSource,
  type ContentSourceOptions,
} from "./source.js";
export { sanitizeHtml, htmlToText } from "./html.js";
export { chapterVocabulary, vocabEntryId } from "./vocab.js";
export { examBand, examPassed } from "./exam.js";
export * from "./generators/b2c1/index.js";
