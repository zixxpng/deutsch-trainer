// The learner's own texts (Lesen "Meine Texte"): a text they brought (a bundled study note, an imported .md file or a
// pasted text) as an Article like the daily ones, so the reader, the glossary and the exercises work the same. Never
// cut to a level's length and never sent anywhere: the licence is "user-owned".

import type { Article, Level, SourceRef } from "@dt/core";
import { ArticleSchema, LEVELS } from "@dt/core";
import type { BuildOptions } from "./build.js";
import { buildExercises, pickGlossary, toVocab } from "./exercises.js";
import { findNouns, withLexicon } from "./nouns.js";
import { estimateLevel, readabilityMetrics, readingMinutes } from "./readability.js";
import { countWords, paragraphs } from "./text.js";

export interface OwnTextInput {
  id: string;
  title: string;
  /** Blocks separated by blank lines, headings as "## " lines (see parseStudyNote). */
  text: string;
  date: string;
  /** Where it is from, as the learner or the bundled list says ("Eigener Text", "Deutsche Welle"). */
  sourceName: string;
  sourceUrl?: string | undefined;
  attribution?: string | undefined;
  topics?: readonly string[] | undefined;
  /** A level the learner set; otherwise estimated from the text. */
  level?: Level | undefined;
}

const TEASER_WORDS = 30;

/** The reading paragraphs of an own text, without its "## " headings. */
export function bodyParagraphs(text: string): string[] {
  return paragraphs(text).filter((p) => !p.startsWith("## "));
}

export async function buildOwnArticle(input: OwnTextInput, opts: BuildOptions = {}): Promise<Article> {
  const body = bodyParagraphs(input.text);
  const plain = body.join("\n\n");
  const metrics = readabilityMetrics(plain);
  const estimate = estimateLevel(metrics, LEVELS);
  const level = input.level ?? estimate.level;
  const wordCount = countWords(plain);

  let nouns = findNouns(plain);
  if (opts.lexicon) nouns = await withLexicon(nouns, opts.lexicon, opts.helper ?? "en");
  const glossary = pickGlossary(nouns, level);
  const attribution = input.attribution ?? input.sourceName;
  const source: SourceRef = {
    kind: "user",
    license: "user-owned",
    attribution,
    ...(input.sourceUrl ? { sourceUrl: input.sourceUrl } : {}),
  };
  const ws = (body[0] ?? "").split(/\s+/);
  const article: Article = {
    id: input.id,
    date: input.date,
    tier: "full",
    source: { name: input.sourceName, url: input.sourceUrl ?? "" },
    license: "user-owned",
    attribution,
    title: input.title,
    teaser: ws.length <= TEASER_WORDS ? ws.join(" ") : `${ws.slice(0, TEASER_WORDS).join(" ")} …`,
    text: input.text,
    wordCount,
    readingMinutes: readingMinutes(wordCount, level),
    level,
    levelConfidence: input.level ? 1 : estimate.confidence,
    metrics,
    topics: [...(input.topics ?? [])],
    glossary: glossary.map((n) => toVocab(n, level)),
    exercises: buildExercises({ articleId: input.id, text: plain, level, glossary, source }),
    writingPrompt: `Was ist deine Meinung zu „${input.title}“? Schreib drei Sätze.`,
    origin: "device",
    fetchedAt: (opts.now?.() ?? new Date()).toISOString(),
  };
  return ArticleSchema.parse(article) as Article;
}

/** A stable id for an own text from its title: "eigen-der-schritt-in-die-selbststandigkeit". */
export function ownTextId(title: string, prefix = "eigen"): string {
  const slug = title
    .normalize("NFKD")
    .replace(/ß/g, "ss")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)
    .replace(/-$/, "");
  return `${prefix}-${slug || "text"}`;
}
