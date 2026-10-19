import { describe, expect, it } from "vitest";
import { type TextResolver, coverage, htmlToText, stripBackMatter } from "../src/coverage.ts";

const known = new Set(["hund", "katze", "spielt", "mit", "der"]);
/** Fake resolver: words of the text, known ones "exact", the rest "none". */
const resolveText: TextResolver = async (text) =>
  (text.match(/\p{L}+/gu) ?? []).map((token) => ({ token, via: known.has(token.toLowerCase()) ? "exact" : "none" }));

describe("coverage", () => {
  it("counts tokens per text, overall and as a mean per text", async () => {
    const r = await coverage(
      [
        { id: "a", text: "Der Hund spielt mit der Katze." },
        { id: "b", text: "Ein Zebra! Ein Zebra!" },
      ],
      resolveText,
    );
    expect(r.tokens).toBe(10);
    expect(r.resolved).toBe(6);
    expect(r.coverage).toBeCloseTo(0.6);
    expect(r.meanPerText).toBeCloseTo(0.5);
    expect(r.byResolution).toEqual({ exact: 6, none: 4 });
    expect(r.perText).toEqual([
      { id: "a", tokens: 6, coverage: 1 },
      { id: "b", tokens: 4, coverage: 0 },
    ]);
    expect(r.topUnresolved).toEqual([
      ["Ein", 2],
      ["Zebra", 2],
    ]);
  });
});

describe("stripBackMatter", () => {
  it("cuts article plain text at the first back-matter heading", () => {
    const text = "Der Hund ist ein Haustier.\n\n== Geschichte ==\nFrüher …\n\n== Literatur ==\nMüller: Hunde. 2001.";
    expect(stripBackMatter(text)).toBe("Der Hund ist ein Haustier.\n\n== Geschichte ==\nFrüher …");
    expect(stripBackMatter("Nur Text.")).toBe("Nur Text.");
  });
});

describe("htmlToText", () => {
  it("drops tables, references and tags and decodes entities", () => {
    const html =
      '<div><p>Der <b>Hund</b> ist ein Tier.<sup class="reference">[1]</sup></p><table><tr><td>Klasse</td></tr></table><p>Er bellt&nbsp;laut &amp; gern.</p></div>';
    expect(htmlToText(html)).toBe("Der Hund ist ein Tier.\nEr bellt laut & gern.");
  });
});
