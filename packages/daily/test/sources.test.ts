import { describe, expect, it } from "vitest";
import { klexikon, miniKlexikon, wikipedia } from "../src/articles/sources/index.js";
import { SourceError, pageUrl, parsePage, randomTitles, titleFromUrl } from "../src/articles/sources/mediawiki.js";
import { featuredTitle, featuredUrl } from "../src/articles/sources/wikipedia.js";
import { fakeBridge } from "./bridge.js";
import { PAGE_HTML } from "./fixtures.js";

const parsed = (title: string) => ({
  parse: {
    title,
    text: PAGE_HTML,
    categories: [{ category: "Säugetiere" }, { category: "Seiten_mit_Bild", hidden: true }],
  },
});

describe("MediaWiki API", () => {
  it("asks for random main-namespace titles with CORS enabled", async () => {
    const bridge = fakeBridge([
      [
        /list=random/,
        {
          query: {
            random: [
              { title: "Igel", ns: 0 },
              { title: "Diskussion:Igel", ns: 1 },
            ],
          },
        },
      ],
    ]);
    expect(await randomTitles(bridge, "https://klexikon.zum.de/api.php", 2)).toEqual(["Igel"]);
    expect(bridge.calls[0]).toContain("origin=*");
    expect(bridge.calls[0]).toContain("rnlimit=2");
  });

  it("parses a page into paragraphs and visible categories", async () => {
    const bridge = fakeBridge([[/action=parse/, parsed("Igel")]]);
    const page = await parsePage(bridge, "https://klexikon.zum.de/api.php", "Igel", 0);
    expect(page.paragraphs).toHaveLength(2);
    expect(page.categories).toEqual(["Säugetiere"]);
    expect(bridge.calls[0]).toContain("section=0");
  });

  it("rejects errors and unexpected answers", async () => {
    await expect(parsePage(fakeBridge([]), "https://x.org/api.php", "Igel")).rejects.toBeInstanceOf(SourceError);
    await expect(parsePage(fakeBridge([[/./, { error: "nope" }]]), "https://x.org/api.php", "Igel")).rejects.toThrow(
      /Unexpected/,
    );
  });

  it("maps titles to page URLs and back", () => {
    const url = pageUrl("https://klexikon.zum.de", "Deutsche Bahn");
    expect(url).toBe("https://klexikon.zum.de/wiki/Deutsche_Bahn");
    expect(titleFromUrl(url)).toBe("Deutsche Bahn");
    expect(titleFromUrl(pageUrl("https://de.wikipedia.org", "Köln"))).toBe("Köln");
  });
});

describe("full-text sources", () => {
  it("Klexikon and MiniKlexikon: random candidates, whole page, CC BY-SA attribution", async () => {
    const bridge = fakeBridge([
      [/list=random/, { query: { random: [{ title: "Igel", ns: 0 }] } }],
      [/action=parse/, parsed("Igel")],
    ]);
    const [candidate] = await klexikon.fetchCandidates("2026-10-23", bridge);
    expect(candidate).toEqual({ title: "Igel", url: "https://klexikon.zum.de/wiki/Igel" });
    if (!candidate) return;
    const raw = await klexikon.fetchArticle(candidate, "2026-10-23", bridge);
    expect(raw).toMatchObject({
      id: "klexikon-igel",
      license: "CC-BY-SA",
      levels: ["A2", "B1"],
      topics: ["Säugetiere"],
      source: { id: "klexikon", name: "Klexikon", url: "https://klexikon.zum.de/wiki/Igel" },
    });
    expect(raw.attribution).toContain("Versionsgeschichte");
    const full = await miniKlexikon.fetchFull("https://miniklexikon.zum.de/wiki/Igel", bridge);
    expect(full.text.split("\n\n")).toHaveLength(2);
    expect(full.attribution).toContain("MiniKlexikon");
    expect(miniKlexikon.cors).toBe(true);
  });

  it("Wikipedia: today's featured article, the lead and two sections", async () => {
    const bridge = fakeBridge([
      [/featured\/2026\/10\/23/, { tfa: { title: "Großer_Igel", titles: { canonical: "Großer_Igel" } } }],
      [/section=[0-2]/, parsed("Großer Igel")],
    ]);
    const [candidate] = await wikipedia.fetchCandidates("2026-10-23", bridge);
    expect(candidate?.title).toBe("Großer Igel");
    if (!candidate) return;
    const raw = await wikipedia.fetchArticle(candidate, "2026-10-23", bridge);
    expect(raw.id).toBe("wikipedia-grosser-igel");
    expect(raw.paragraphs).toHaveLength(6);
    expect(bridge.calls.filter((u) => u.includes("action=parse"))).toHaveLength(3);
  });

  it("Wikipedia: stops at the first missing section, but needs the lead", async () => {
    const bridge = fakeBridge([[/section=0/, parsed("Igel")]]);
    const raw = await wikipedia.fetchArticle({ title: "Igel", url: "" }, "2026-10-23", bridge);
    expect(raw.paragraphs).toHaveLength(2);
    await expect(wikipedia.fetchArticle({ title: "Igel", url: "" }, "2026-10-23", fakeBridge([]))).rejects.toThrow();
  });
});

describe("featured article", () => {
  it("falls back to earlier days and gives up after a few", async () => {
    expect(featuredUrl("2026-10-23")).toBe("https://api.wikimedia.org/feed/v1/wikipedia/de/featured/2026/10/23");
    const bridge = fakeBridge([
      [/2026\/10\/23/, {}],
      [/2026\/10\/22/, { tfa: { title: "Igel" } }],
    ]);
    expect(await featuredTitle("2026-10-23", bridge)).toBe("Igel");
    expect(await featuredTitle("2026-10-23", fakeBridge([]), 2)).toBeNull();
    const offline = { fetch: async () => Promise.reject(new Error("offline")) };
    expect(await featuredTitle("2026-10-23", offline)).toBeNull();
  });
});
