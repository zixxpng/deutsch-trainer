import { describe, expect, it } from "vitest";
import { coverage, htmlToText, resolveToken, stripBackMatter, wordTokens } from "../src/coverage.ts";

const known = new Set(["hund", "katze", "mail", "spielt", "mit", "der"]);
const lex = { refs: (form: string) => (known.has(form.toLowerCase()) ? ["x:noun"] : []) };

describe("wordTokens", () => {
  it("keeps words with inner hyphens and apostrophes, drops numbers and punctuation", () => {
    expect(wordTokens("Der Hund (3 Jahre) schreibt eine E-Mail – gibt's das?")).toEqual([
      "Der",
      "Hund",
      "Jahre",
      "schreibt",
      "eine",
      "E-Mail",
      "gibt's",
      "das",
    ]);
  });
});

describe("resolveToken", () => {
  it("resolves directly or through the last part of a hyphenated word", () => {
    expect(resolveToken("Hund", lex)).toBe("direct");
    expect(resolveToken("E-Mail", lex)).toBe("hyphen-part");
    expect(resolveToken("Zebra", lex)).toBe("unresolved");
  });
});

describe("coverage", () => {
  it("counts tokens per text and overall", () => {
    const r = coverage(
      [
        { id: "a", text: "Der Hund spielt mit der Katze." },
        { id: "b", text: "Ein Zebra! Ein Zebra!" },
      ],
      lex,
    );
    expect(r.tokens).toBe(10);
    expect(r.resolved).toBe(6);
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
