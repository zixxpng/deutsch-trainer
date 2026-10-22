import type { Article, LearningEvent, Level } from "@dt/core";
import { getArticleById, getDailyArticles } from "@dt/daily";
import { useEffect, useState } from "react";
import { usePlatformReady } from "../../../platform/index.js";

function createEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ev-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useArticles() {
  const platform = usePlatformReady();
  const [articles, setArticles] = useState<Article[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [filterLevel, setFilterLevel] = useState<Level | "ALL">("ALL");

  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const [loadedArticles, storedRead] = await Promise.all([
          getDailyArticles({ level: filterLevel }),
          platform ? platform.store.history.articlesRead() : Promise.resolve<string[]>([]),
        ]);

        if (live) {
          setArticles(loadedArticles);
          setReadIds(new Set(storedRead));
          setLoading(false);
        }
      } catch {
        if (live) {
          const fallback = await getDailyArticles({ level: filterLevel, online: false });
          setArticles(fallback);
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      live = false;
    };
  }, [platform, filterLevel]);

  const markAsRead = async (article: Article) => {
    if (!platform || readIds.has(article.id)) return;

    await platform.store.history.markArticleRead(article.id);
    setReadIds((prev) => new Set([...prev, article.id]));

    // Record learning event for lesen
    const event: LearningEvent = {
      id: createEventId(),
      ts: Date.now(),
      feature: "lesen",
      skill: "lesen",
      itemKey: article.id,
      level: article.level,
      outcome: {
        verdict: "correct",
        score: 1.0,
      },
      durationMs: article.readingMinutes * 60 * 1000,
      meta: {
        title: article.title,
        words: article.wordCount,
      },
    };

    await platform.store.append(event);
  };

  return {
    articles,
    readIds,
    loading,
    filterLevel,
    setFilterLevel,
    markAsRead,
  };
}

export function useArticle(articleId: string) {
  const platform = usePlatformReady();
  const [article, setArticle] = useState<Article | null>(() => getArticleById(articleId) || null);
  const [isRead, setIsRead] = useState(false);

  useEffect(() => {
    let live = true;
    if (!article) {
      getDailyArticles().then(() => {
        if (live) {
          const found = getArticleById(articleId);
          if (found) setArticle(found);
        }
      });
    }

    if (platform) {
      platform.store.history.articlesRead().then((ids) => {
        if (live) {
          setIsRead(ids.includes(articleId));
        }
      });
    }

    return () => {
      live = false;
    };
  }, [platform, articleId, article]);

  const markAsRead = async () => {
    if (!platform || !article || isRead) return;

    await platform.store.history.markArticleRead(article.id);
    setIsRead(true);

    const event: LearningEvent = {
      id: createEventId(),
      ts: Date.now(),
      feature: "lesen",
      skill: "lesen",
      itemKey: article.id,
      level: article.level,
      outcome: {
        verdict: "correct",
        score: 1.0,
      },
      durationMs: article.readingMinutes * 60 * 1000,
      meta: {
        title: article.title,
        words: article.wordCount,
      },
    };

    await platform.store.append(event);
  };

  return {
    article,
    isRead,
    markAsRead,
  };
}
