// One step of the daily pipeline for a full-text item: trim to the level's length, level, glossary, exercises, and
// validation against the contract's ArticleSchema (the same code on the device and in the daily-feed Action).

import type { Article, Level, Lexicon, SourceRef } from "@dt/core";
import { ArticleSchema } from "@dt/core";
import { buildExercises, pickGlossary, toVocab } from "./exercises.js";
import { findNouns, withLexicon } from "./nouns.js";
import { LEVEL_WORDS, estimateLevel, readabilityMetrics, readingMinutes } from "./readability.js";
import { countWords, takeParagraphs } from "./text.js";

export interface RawArticle {
  /** Stable id: source id + page title (the same page is the same article on every day). */
  id: string;
  date: string;
  title: string;
  paragraphs: readonly string[];
  source: { id: string; name: string; url: string };
  license: "CC-BY-SA" | "CC-BY" | "PD";
  attribution: string;
  /** The source's level band; the estimate stays inside it. */
  levels: readonly Level[];
  topics?: readonly string[];
}

export interface BuildOptions {
  lexicon?: Lexicon | undefined;
  /** Helper language for glossary meanings (with a lexicon). */
  helper?: string | undefined;
  now?: () => Date;
}

const TEASER_WORDS = 30;

function teaserOf(text: string): string {
  const ws = text.split(/\s+/);
  return ws.length <= TEASER_WORDS ? text : `${ws.slice(0, TEASER_WORDS).join(" ")} …`;
}

/** Builds and validates an article; throws a ZodError when the result does not match the contract. */
export async function buildArticle(raw: RawArticle, opts: BuildOptions = {}): Promise<Article> {
  // Level the whole lead first, then cut to the length that suits that level.
  const lead = raw.paragraphs.join("\n\n");
  const first = estimateLevel(readabilityMetrics(lead), raw.levels);
  const { paragraphs } = takeParagraphs(raw.paragraphs, LEVEL_WORDS[first.level].max);
  const text = paragraphs.join("\n\n");
  const metrics = readabilityMetrics(text);
  const { level, confidence } = estimateLevel(metrics, raw.levels);
  const wordCount = countWords(text);

  let nouns = findNouns(text);
  if (opts.lexicon) nouns = await withLexicon(nouns, opts.lexicon, opts.helper ?? "en");
  const glossary = pickGlossary(nouns, level);
  const source: SourceRef = {
    kind: "external",
    license: raw.license,
    attribution: raw.attribution,
    sourceUrl: raw.source.url,
  };

  const article: Article = {
    id: raw.id,
    date: raw.date,
    tier: "full",
    source: { name: raw.source.name, url: raw.source.url },
    license: raw.license,
    attribution: raw.attribution,
    title: raw.title,
    teaser: teaserOf(paragraphs[0] ?? ""),
    text,
    wordCount,
    readingMinutes: readingMinutes(wordCount, level),
    level,
    levelConfidence: confidence,
    metrics,
    topics: [...(raw.topics ?? [])],
    glossary: glossary.map((n) => toVocab(n, level)),
    exercises: buildExercises({ articleId: raw.id, text, level, glossary, source }),
    writingPrompt: `Was hast du über „${raw.title}“ gelernt? Schreib drei Sätze.`,
    origin: "device",
    fetchedAt: (opts.now?.() ?? new Date()).toISOString(),
  };
  return ArticleSchema.parse(article) as Article;
}
