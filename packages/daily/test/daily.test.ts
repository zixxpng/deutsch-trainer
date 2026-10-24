import type { Article, Level } from "@dt/core";
import { describe, expect, it } from "vitest";
import { buildArticle } from "../src/articles/build.js";
import { buildDay, filterArticles, mergeDays, pickForLearner, topicsOf } from "../src/articles/daily.js";
import type { FullTextSource } from "../src/articles/sources/index.js";
import { paragraphs } from "../src/articles/text.js";
import { EASY, HARD } from "./fixtures.js";

const raw = (id: string, text: string, levels: Level[], topics: string[] = []) => ({
  id,
  date: "2026-10-23",
  title: `Titel ${id}`,
  paragraphs: paragraphs(text),
  source: { id: "test", name: "Testwiki", url: `https://example.org/wiki/${id}` },
  license: "CC-BY-SA" as const,
  attribution: "Testwiki, CC BY-SA 4.0",
  levels,
  topics,
});

function fakeSource(name: string, items: ReturnType<typeof raw>[], fail = false, cors = true): FullTextSource {
  return {
    id: name.toLowerCase(),
    name,
    origin: `https://${name.toLowerCase()}.example`,
    tier: "full",
    license: "CC-BY-SA",
    cors,
    levels: ["A1"],
    fetchCandidates: async () => {
      if (fail) throw new Error("offline");
      return items.map((i) => ({ title: i.title, url: i.source.url }));
    },
    fetchFull: async () => ({ text: "", attribution: "" }),
    fetchArticle: async (c) => {
      const found = items.find((i) => i.title === c.title);
      if (!found) throw new Error("missing");
      return found;
    },
  };
}

const now = () => new Date("2026-10-23T06:00:00Z");

describe("buildArticle", () => {
  it("builds a valid full-text article with level, glossary and exercises", async () => {
    const a = await buildArticle(raw("easy", EASY, ["A1", "A2"], ["Alltag"]), { now });
    expect(a.tier).toBe("full");
    expect(["A1", "A2"]).toContain(a.level);
    expect(a.wordCount).toBeGreaterThan(50);
    expect(a.glossary.length).toBeGreaterThan(2);
    expect(a.exercises.length).toBeGreaterThan(2);
    expect(a.exercises[0]?.source).toMatchObject({ kind: "external", sourceUrl: "https://example.org/wiki/easy" });
    expect(a.teaser.split(" ").length).toBeLessThanOrEqual(31);
    expect(a.fetchedAt).toBe("2026-10-23T06:00:00.000Z");
    expect(a.topics).toEqual(["Alltag"]);
  });

  it("cuts a long text to the length of its level", async () => {
    const long = Array.from({ length: 12 }, () => EASY).join("\n\n");
    const a = await buildArticle(raw("long", long, ["A1", "A2"]), { now });
    expect(a.wordCount).toBeLessThanOrEqual(200);
    const hard = await buildArticle(raw("hard", HARD, ["B2", "C1"]), { now });
    expect(hard.level).toBe("C1");
  });

  it("uses the lexicon when there is one", async () => {
    const lexicon = {
      lookup: async (form: string) =>
        form === "Rathaus"
          ? [
              {
                lemma: "Rathaus",
                pos: "noun" as const,
                gender: "n" as const,
                glosses: { en: ["town hall"] },
                source: { kind: "external" as const, license: "CC-BY-SA" as const, attribution: "x", sourceUrl: "y" },
              },
            ]
          : [],
    };
    const a = await buildArticle(raw("lex", EASY, ["A2"]), { now, lexicon, helper: "en" });
    expect(a.glossary.find((g) => g.lemma === "Rathaus")).toMatchObject({ article: "das", definition: "town hall" });
  });
});

describe("a day of reading", () => {
  it("builds articles from every source, skips excluded and stub pages, and names failed sources", async () => {
    const day = await buildDay(
      "2026-10-23",
      { fetch: async () => Promise.reject(new Error()) },
      {
        now,
        exclude: new Set(["b"]),
        sources: [
          fakeSource("Eins", [raw("a", EASY, ["A2"]), raw("b", EASY, ["A2"]), raw("stub", "Kurz.", ["A2"])]),
          fakeSource("Zwei", [raw("c", HARD, ["C1"])]),
          fakeSource("Kaputt", [], true),
        ],
      },
    );
    expect(day.articles.map((a) => a.id)).toEqual(["a", "c"]);
    expect(day.failed).toEqual(["Kaputt"]);
  });

  it("leaves out sources without CORS where the bridge cannot fetch across origins, without calling them failed", async () => {
    const asked: string[] = [];
    const sources = [
      fakeSource("Offen", [raw("a", EASY, ["A2"])]),
      fakeSource("Ohne", [raw("n", EASY, ["A2"])], false, false),
    ];
    const web = await buildDay(
      "2026-10-23",
      { fetch: async () => Promise.reject(new Error()) },
      {
        now,
        sources,
        canFetchCrossOrigin: (url) => {
          asked.push(url);
          return false;
        },
      },
    );
    expect(web.articles.map((a) => a.id)).toEqual(["a"]);
    expect(web.failed).toEqual([]);
    expect(asked).toEqual(["https://ohne.example"]);
    const app = await buildDay(
      "2026-10-23",
      { fetch: async () => Promise.reject(new Error()) },
      {
        now,
        sources,
        canFetchCrossOrigin: () => true,
      },
    );
    expect(app.articles.map((a) => a.id)).toEqual(["a", "n"]);
  });
});

describe("selection", () => {
  const art = (id: string, level: Level, source: string, date = "2026-10-23", topics: string[] = []) =>
    ({ id, level, source: { name: source, url: "" }, date, topics }) as unknown as Article;
  const all = [
    art("a1", "A1", "Mini"),
    art("a2", "A2", "Mini", "2026-10-22"),
    art("a2b", "A2", "Klexikon"),
    art("b1", "B1", "Klexikon", "2026-10-23", ["Tiere"]),
    art("c1", "C1", "Wikipedia", "2026-10-23", ["Tiere", "Geschichte"]),
  ];

  it("picks unread articles near the learner's level, one per source first", () => {
    expect(pickForLearner(all, "A2", new Set()).map((a) => a.id)).toEqual(["a2b", "a2", "a1"]);
    expect(pickForLearner(all, "A2", new Set(["a2b"])).map((a) => a.id)).toEqual(["a2", "b1", "a1"]);
    expect(pickForLearner(all, "C1", new Set(), 1).map((a) => a.id)).toEqual(["c1"]);
    expect(pickForLearner(all, "C1", new Set(["c1"])).map((a) => a.id)).toEqual([]);
  });

  it("merges kept days, newest first, each article once", () => {
    const days = [
      { date: "2026-10-21", articles: [art("x", "A1", "M"), art("y", "A1", "M")], failed: [] },
      { date: "2026-10-23", articles: [art("y", "A1", "M")], failed: [] },
      { date: "2026-10-22", articles: [art("z", "A1", "M")], failed: [] },
    ];
    expect(mergeDays(days).map((a) => a.id)).toEqual(["y", "z", "x"]);
    expect(mergeDays(days, 1).map((a) => a.id)).toEqual(["y"]);
  });

  it("filters by level and topic and lists topics shared by two or more articles", () => {
    expect(filterArticles(all, { level: "A2" }).map((a) => a.id)).toEqual(["a2", "a2b"]);
    expect(filterArticles(all, { level: "all", topic: "Tiere" }).map((a) => a.id)).toEqual(["b1", "c1"]);
    expect(filterArticles(all, {})).toHaveLength(5);
    expect(topicsOf(all)).toEqual(["Tiere"]);
  });
});
