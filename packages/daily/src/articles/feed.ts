import type { Article, Level } from "@dt/core";
import { OFFLINE_ARTICLES } from "./corpus.js";
import { fetchWikipediaFeaturedArticle } from "./sources/wikipedia.js";

const inMemoryArticles = new Map<string, Article>();

// Seed with bundled corpus
for (const art of OFFLINE_ARTICLES) {
  inMemoryArticles.set(art.id, art);
}

export interface GetDailyArticlesOptions {
  date?: string;
  level?: Level | "ALL";
  online?: boolean;
  fetchFn?: typeof fetch;
}

/**
 * Retrieves the daily feed of articles.
 * Always returns high-quality articles from the offline corpus, and enriches
 * with the live Wikipedia "Artikel des Tages" when online.
 */
export async function getDailyArticles(options: GetDailyArticlesOptions = {}): Promise<Article[]> {
  const { level = "ALL", online = true, fetchFn = fetch } = options;

  if (online && typeof fetchFn === "function") {
    try {
      const liveWikiArticle = await fetchWikipediaFeaturedArticle(options.date, fetchFn);
      if (liveWikiArticle) {
        inMemoryArticles.set(liveWikiArticle.id, liveWikiArticle);
      }
    } catch {
      // Graceful offline fallback
    }
  }

  const allArticles = Array.from(inMemoryArticles.values());

  if (level === "ALL") {
    return allArticles;
  }

  // Return level-matched articles first, then adjacent levels
  return allArticles.filter((art) => art.level === level);
}

/**
 * Retrieves a single article by its unique identifier.
 */
export function getArticleById(id: string): Article | undefined {
  return inMemoryArticles.get(id);
}
