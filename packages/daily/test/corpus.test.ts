import { describe, expect, it } from "vitest";
import { OFFLINE_ARTICLES } from "../src/articles/corpus.js";
import { extractGlossary, generateArticleExercises } from "../src/articles/exercises.js";
import { getArticleById, getDailyArticles } from "../src/articles/feed.js";

describe("article corpus and feed", () => {
  it("contains articles across all CEFR levels", () => {
    expect(OFFLINE_ARTICLES.length).toBeGreaterThanOrEqual(10);
    const levels = new Set(OFFLINE_ARTICLES.map((a) => a.level));
    expect(levels.has("A1")).toBe(true);
    expect(levels.has("A2")).toBe(true);
    expect(levels.has("B1")).toBe(true);
    expect(levels.has("B2")).toBe(true);
    expect(levels.has("C1")).toBe(true);
  });

  it("each corpus article has valid metrics, glossary, and exercises", () => {
    for (const article of OFFLINE_ARTICLES) {
      expect(article.id).toBeTruthy();
      expect(article.title).toBeTruthy();
      expect(article.text).toBeTruthy();
      expect(article.wordCount).toBeGreaterThan(50);
      expect(article.readingMinutes).toBeGreaterThanOrEqual(1);
      expect(article.metrics.wst).toBeGreaterThan(0);
      expect(article.glossary.length).toBeGreaterThan(0);
      expect(article.exercises.length).toBeGreaterThan(0);
      expect(article.license).toMatch(/^CC-BY/);
      expect(article.attribution).toBeTruthy();
    }
  });

  it("extracts vocabulary glossary accurately", () => {
    const sample = "Die Bundesrepublik Deutschland ist ein demokratischer Bundesstaat in Mitteleuropa.";
    const glossary = extractGlossary(sample, "B1");
    expect(glossary.length).toBeGreaterThan(0);
    expect(glossary.some((g) => g.lemma === "Bundesrepublik" && g.article === "die")).toBe(true);
  });

  it("generates valid exercises matching core schema", () => {
    const sample = "In Berlin gibt es viele berühmte Museen. Die Menschen besuchen gerne die Gemäldegalerie.";
    const exercises = generateArticleExercises("test-art", sample, "A2", "Test");
    expect(exercises.length).toBeGreaterThan(0);
    for (const ex of exercises) {
      expect(ex.id).toContain("test-art");
      expect(ex.topicId).toBe("lesen");
      expect(ex.level).toBe("A2");
      expect(ex.skill).toBe("lesen");
      expect(ex.prompt).toBeTruthy();
      expect(ex.explanation).toBeTruthy();
    }
  });

  it("retrieves articles from getDailyArticles and getArticleById", async () => {
    const all = await getDailyArticles({ online: false });
    expect(all.length).toBeGreaterThanOrEqual(10);

    const a1s = await getDailyArticles({ level: "A1", online: false });
    expect(a1s.every((a) => a.level === "A1")).toBe(true);

    const first = all[0];
    expect(first).toBeDefined();
    if (!first) return;
    const found = getArticleById(first.id);
    expect(found).toBeDefined();
    expect(found?.title).toBe(first.title);
  });
});
