import { describe, expect, it } from "vitest";
import { buildArticle } from "../src/articles/build.js";
import {
  articleSlugs,
  deutschLesen,
  parseArticlePage,
  parseArticleUrl,
} from "../src/articles/sources/deutsch-lesen.js";
import { SourceError } from "../src/articles/sources/mediawiki.js";
import { canTelc } from "../src/articles/telc.js";
import { fakeBridge } from "./bridge.js";

// Shaped like the site's pages (navigation, image credit, date and category above the title, headed sections, the
// source note and licence line, then quiz, related articles and footer). The text is written for this test.
const ARTICLE = `<!doctype html><html lang="de"><head><title>Neue Radwege in der Stadt</title></head><body>
<header><nav><a href="/B2/">Artikel</a><a href="/info/B2/">Info</a></nav></header>
<main>
<ul><li>Sprachniveau: B2</li><li><a href="/article/neue-radwege/A1/">A1</a></li></ul>
<figure><img src="/img/rad.jpg" alt=""><figcaption>Bild: Beispiel, CC BY 3.0</figcaption></figure>
<p>23. Oktober 2026, 09:51</p>
<a href="/category/Gesellschaft/B2/">Gesellschaft</a>
<h1>Neue Radwege in der Stadt</h1>
<h1>Mehr Platz f&uuml;r Fahrr&auml;der</h1>
<p>Die Stadtverwaltung hat beschlossen, in den kommenden zwei Jahren zahlreiche neue Radwege zu bauen. Damit reagiert sie auf die wachsende Zahl von Menschen, die t&auml;glich mit dem Fahrrad zur Arbeit oder zur Schule fahren.</p>
<h1>Kritik von Autofahrern</h1>
<p>Nicht alle sind mit den Pl&auml;nen zufrieden. Einige Autofahrer bef&uuml;rchten, dass durch die neuen Wege Parkpl&auml;tze verloren gehen und der Verkehr in der Innenstadt langsamer wird.</p>
<h1>Erste Ergebnisse im Fr&uuml;hjahr</h1>
<p>Die ersten Abschnitte sollen bereits im Fr&uuml;hjahr fertig sein. Die Stadt will danach pr&uuml;fen, ob tats&auml;chlich mehr Menschen auf das Fahrrad umsteigen und ob die Zahl der Unf&auml;lle sinkt.</p>
<p>Dieser Text greift Themen und Fakten aus einer Quelle auf und gibt sie in eigenen Worten wieder. <a href="https://example.org">Quelle</a></p>
<p>Lizenz des Textes und des Quiz: <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a></p>
<h2>Quiz</h2><p>Mehrere Antworten pro Frage k&ouml;nnen richtig sein.</p>
<h2>Weiterlesen</h2><p><a href="/article/alte-bruecke/">Alte Br&uuml;cke wird saniert</a></p>
</main>
<footer><a href="/category/Politik/B2/">Politik</a><a href="/category/Sport/B2/">Sport</a></footer>
</body></html>`;

const LIST = `<main>
<a href="/article/neue-radwege/">Neue Radwege in der Stadt</a>
<a href="/article/neue-radwege/">Weiterlesen</a>
<a href="https://deutsch-lesen.com/article/alte-bruecke/B2/">Alte Brücke wird saniert</a>
<a href="/article/stadtfest-2026/">Stadtfest</a>
<a href="/category/Politik/B2/">Politik</a>
<a href="/article/neues-museum/">Neues Museum</a>
<a href="/article/zu-viel/">Fünfter Artikel</a>
</main>`;

describe("Deutsch-Lesen.com", () => {
  it("reads the title, the headed sections and the category, and stops before the source note and quiz", () => {
    const page = parseArticlePage(ARTICLE);
    expect(page.title).toBe("Neue Radwege in der Stadt");
    expect(page.topics).toEqual(["Gesellschaft"]);
    expect(page.paragraphs.filter((p) => p.startsWith("## "))).toEqual([
      "## Mehr Platz für Fahrräder",
      "## Kritik von Autofahrern",
      "## Erste Ergebnisse im Frühjahr",
    ]);
    expect(page.paragraphs).toHaveLength(6);
    const text = page.paragraphs.join("\n");
    expect(text).not.toMatch(/Oktober 2026|Bild:|Dieser Text greift|Lizenz|Quiz|Alte Brücke|Sprachniveau/);
    expect(canTelc(page.paragraphs.join("\n\n"))).toBe(true);
  });

  it("lists each article slug once, in page order, and reads slug and level from URLs", () => {
    expect(articleSlugs(LIST)).toEqual(["neue-radwege", "alte-bruecke", "stadtfest-2026", "neues-museum", "zu-viel"]);
    expect(parseArticleUrl("https://deutsch-lesen.com/article/neue-radwege/C1/")).toEqual({
      slug: "neue-radwege",
      level: "C1",
    });
    expect(parseArticleUrl("https://deutsch-lesen.com/article/neue-radwege/")).toEqual({
      slug: "neue-radwege",
      level: undefined,
    });
    expect(() => parseArticleUrl("https://deutsch-lesen.com/B2/")).toThrow(SourceError);
  });

  it("offers the day's four newest articles, at B2, B2, C1 and B1", async () => {
    const bridge = fakeBridge([[/deutsch-lesen\.com\/B2\/$/, LIST]]);
    const candidates = await deutschLesen.fetchCandidates("2026-10-24", bridge);
    expect(candidates.map((c) => c.url)).toEqual([
      "https://deutsch-lesen.com/article/neue-radwege/B2/",
      "https://deutsch-lesen.com/article/alte-bruecke/B2/",
      "https://deutsch-lesen.com/article/stadtfest-2026/C1/",
      "https://deutsch-lesen.com/article/neues-museum/B1/",
    ]);
  });

  it("builds a whole B2 article with headings, attribution and the CC BY-NC licence", async () => {
    const bridge = fakeBridge([[/\/article\/neue-radwege\/B2\/$/, ARTICLE]]);
    const raw = await deutschLesen.fetchArticle(
      { title: "neue-radwege", url: "https://deutsch-lesen.com/article/neue-radwege/B2/" },
      "2026-10-24",
      bridge,
    );
    expect(raw).toMatchObject({
      id: "deutsch-lesen-neue-radwege-b2",
      license: "CC-BY-NC",
      levels: ["B2"],
      whole: true,
      source: { name: "Deutsch-Lesen.com", url: "https://deutsch-lesen.com/article/neue-radwege/B2/" },
    });
    expect(raw.attribution).toContain("„Neue Radwege in der Stadt“ von Deutsch-Lesen.com (Niveau B2)");
    const article = await buildArticle(raw, { now: () => new Date("2026-10-24T08:00:00Z") });
    expect(article.level).toBe("B2");
    expect(article.text).toContain("## Kritik von Autofahrern");
    expect(article.teaser.startsWith("Die Stadtverwaltung")).toBe(true);
    expect(article.wordCount).toBeLessThan((article.text ?? "").split(/\s+/).length);
    for (const ex of article.exercises) expect(JSON.stringify(ex)).not.toContain("##");

    const full = await deutschLesen.fetchFull("https://deutsch-lesen.com/article/neue-radwege/B2/", bridge);
    expect(full.text.split("\n\n")).toHaveLength(6);
  });

  it("fails clearly on a missing page or a page without text", async () => {
    const url = "https://deutsch-lesen.com/article/leer/B2/";
    await expect(deutschLesen.fetchFull(url, fakeBridge([]))).rejects.toBeInstanceOf(SourceError);
    await expect(deutschLesen.fetchFull(url, fakeBridge([[/leer/, "<main><p>Nichts</p></main>"]]))).rejects.toThrow(
      SourceError,
    );
  });
});
