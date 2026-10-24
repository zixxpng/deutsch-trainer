// A day's reading (WS-05 tasks 5.1 and 5.6): candidates from every full-text source, built into articles, and the
// selection helpers the Lesen screens use. Runs on the device; the daily-feed Action can run the same function.

import type { Article, Level, Lexicon } from "@dt/core";
import { LEVELS } from "@dt/core";
import { buildArticle } from "./build.js";
import { FULL_TEXT_SOURCES, type FullTextSource } from "./sources/index.js";
import type { Fetcher } from "./sources/mediawiki.js";

export interface DayResult {
  date: string;
  articles: Article[];
  /** Sources that could not be reached or answered unexpectedly (the screen says so, the rest still shows). */
  failed: string[];
}

export interface BuildDayOptions {
  sources?: readonly FullTextSource[];
  /** Article ids already read or shown in the last 60 days. */
  exclude?: ReadonlySet<string>;
  lexicon?: Lexicon | undefined;
  helper?: string | undefined;
  now?: () => Date;
  /**
   * The bridge's `canFetchCrossOrigin`. A source without CORS headers runs only where it says yes (the apps' native
   * fetch); elsewhere it is left out, not reported as failed, and comes with the daily feed instead. Default: all run.
   */
  canFetchCrossOrigin?: (url: string) => boolean;
}

/** Shortest text worth offering; anything shorter is a stub page. */
const MIN_WORDS = 50;

export async function buildDay(date: string, bridge: Fetcher, opts: BuildDayOptions = {}): Promise<DayResult> {
  const sources = (opts.sources ?? FULL_TEXT_SOURCES).filter(
    (s) => s.cors || (opts.canFetchCrossOrigin?.(s.origin) ?? true),
  );
  const failed: string[] = [];
  const perSource = await Promise.all(
    sources.map(async (source) => {
      const out: Article[] = [];
      try {
        for (const candidate of await source.fetchCandidates(date, bridge)) {
          const raw = await source.fetchArticle(candidate, date, bridge);
          if (opts.exclude?.has(raw.id) || raw.paragraphs.length === 0) continue;
          const article = await buildArticle(raw, opts);
          if (article.wordCount >= MIN_WORDS) out.push(article);
        }
      } catch {
        failed.push(source.name);
      }
      return out;
    }),
  );
  return { date, articles: perSource.flat(), failed };
}

const levelIdx = (l: Level) => LEVELS.indexOf(l);

/**
 * "Heute für dich": up to `max` unread articles at the learner's level ± 1, the closest level first, one per source
 * before a second from the same source, newest first within a level.
 */
export function pickForLearner(
  articles: readonly Article[],
  level: Level,
  readIds: ReadonlySet<string>,
  max = 3,
): Article[] {
  const fit = articles
    .filter((a) => !readIds.has(a.id) && Math.abs(levelIdx(a.level) - levelIdx(level)) <= 1)
    .sort(
      (a, b) =>
        Math.abs(levelIdx(a.level) - levelIdx(level)) - Math.abs(levelIdx(b.level) - levelIdx(level)) ||
        b.date.localeCompare(a.date),
    );
  const out: Article[] = [];
  const sources = new Set<string>();
  for (const a of fit) {
    if (out.length >= max) break;
    if (!sources.has(a.source.name)) {
      out.push(a);
      sources.add(a.source.name);
    }
  }
  for (const a of fit) {
    if (out.length >= max) break;
    if (!out.includes(a)) out.push(a);
  }
  return out;
}

/** Days kept on the device (WS-05 task 5.8: last 14 days offline). */
export const KEEP_DAYS = 14;

/** All articles of the kept days, newest day first, each article once (its first appearance). */
export function mergeDays(days: readonly DayResult[], keep = KEEP_DAYS): Article[] {
  const seen = new Set<string>();
  const out: Article[] = [];
  for (const day of [...days].sort((a, b) => b.date.localeCompare(a.date)).slice(0, keep)) {
    for (const a of day.articles) {
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      out.push(a);
    }
  }
  return out;
}

export interface ArticleFilter {
  level?: Level | "all";
  topic?: string | null;
}

export function filterArticles(articles: readonly Article[], f: ArticleFilter): Article[] {
  return articles.filter(
    (a) => (!f.level || f.level === "all" || a.level === f.level) && (!f.topic || a.topics.includes(f.topic)),
  );
}

/** Topics that occur in at least two articles, most frequent first (fewer would make a filter of one). */
export function topicsOf(articles: readonly Article[], max = 6): string[] {
  const counts = new Map<string, number>();
  for (const a of articles) for (const t of a.topics) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([t]) => t);
}
