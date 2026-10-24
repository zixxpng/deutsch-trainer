import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown } from "../src/articles/markdown.js";
import { bodyParagraphs, buildOwnArticle, ownTextId } from "../src/articles/own.js";
import { canTelc, sectionsOf, telcTeil1 } from "../src/articles/telc.js";
import { countWords } from "../src/articles/text.js";

const PARA =
  "Die Stadt hat eine neue Bibliothek gebaut. Die Bibliothek ist sehr groß und hell. Viele Menschen lesen dort am Abend. " +
  "Die Kinder lieben die Ecke mit den Bilderbüchern. Eine Mitarbeiterin erklärt die Ausleihe.";

const HEADED = [
  "## Proteste an den Schulen",
  "Schüler und Lehrer gehen auf die Straße. Sie fordern mehr Geld für die Bildung.",
  "## Das Dilemma der Regierung",
  "Die Regierung will sparen. Gleichzeitig hat sie Reformen versprochen.",
  "Ein zweiter Absatz zum Dilemma.",
  "## Die Märkte schauen zu",
  "Investoren beobachten die Schulden genau.",
].join("\n\n");

describe("own texts", () => {
  it("builds a user-owned article that keeps the whole text and its headings", async () => {
    const a = await buildOwnArticle(
      {
        id: "eigen-x",
        title: "Die Bibliothek",
        text: `## Neu\n\n${PARA}\n\n${PARA}`,
        date: "2026-10-24",
        sourceName: "Eigener Text",
      },
      { now: () => new Date("2026-10-24T08:00:00Z") },
    );
    expect(a).toMatchObject({
      id: "eigen-x",
      license: "user-owned",
      attribution: "Eigener Text",
      source: { name: "Eigener Text", url: "" },
      origin: "device",
      fetchedAt: "2026-10-24T08:00:00.000Z",
    });
    expect(a.text?.startsWith("## Neu\n\n")).toBe(true);
    expect(a.wordCount).toBe(2 * countWords(PARA));
    expect(a.teaser.startsWith("Die Stadt hat")).toBe(true);
    expect(a.exercises.every((e) => e.source.kind === "user")).toBe(true);
    const fixed = await buildOwnArticle({
      id: "eigen-y",
      title: "T",
      text: PARA,
      date: "2026-10-24",
      sourceName: "Deutsche Welle",
      sourceUrl: "https://learngerman.dw.com",
      level: "C1",
    });
    expect(fixed.level).toBe("C1");
    expect(fixed.levelConfidence).toBe(1);
    expect(fixed.source.url).toBe("https://learngerman.dw.com");
  });

  it("makes stable ids from titles", () => {
    expect(ownTextId("Der Schritt in die Selbstständigkeit")).toBe("eigen-der-schritt-in-die-selbststandigkeit");
    expect(ownTextId("Fitness für den Kopf", "mein")).toBe("mein-fitness-fur-den-kopf");
    expect(ownTextId("???")).toBe("eigen-text");
    expect(bodyParagraphs("## A\n\nText.")).toEqual(["Text."]);
  });
});

describe("telc Teil 1", () => {
  it("needs three headed sections", () => {
    expect(sectionsOf(HEADED).map((s) => s.body.length)).toEqual([1, 2, 1]);
    expect(canTelc(HEADED)).toBe(true);
    expect(canTelc(PARA)).toBe(false);
    expect(telcTeil1("x", PARA)).toBeUndefined();
  });

  it("asks for the heading of each section, with headings of other texts as extra options", () => {
    const task = telcTeil1("x", HEADED, ["Ein ganz anderes Thema", "Proteste an den Schulen", "Noch ein Thema"]);
    if (!task) throw new Error("no task");
    expect(task.sections.map((s) => s.text)).toEqual([
      "Schüler und Lehrer gehen auf die Straße. Sie fordern mehr Geld für die Bildung.",
      "Die Regierung will sparen. Gleichzeitig hat sie Reformen versprochen. Ein zweiter Absatz zum Dilemma.",
      "Investoren beobachten die Schulden genau.",
    ]);
    // 3 own headings + 2 extras (an extra equal to an own heading is dropped), lettered a–e.
    expect(task.headings.map((h) => h.letter)).toEqual(["a", "b", "c", "d", "e"]);
    const byId = new Map(task.headings.map((h) => [h.id, h.text]));
    expect(task.sections.map((s) => byId.get(s.answer))).toEqual([
      "Proteste an den Schulen",
      "Das Dilemma der Regierung",
      "Die Märkte schauen zu",
    ]);
    expect(telcTeil1("x", HEADED)).toEqual(telcTeil1("x", HEADED));
  });

  it("uses at most five sections of a long text", () => {
    const long = Array.from({ length: 7 }, (_, i) => `## Abschnitt ${i + 1}\n\nText ${i + 1} ist hier.`).join("\n\n");
    expect(telcTeil1("y", long)?.sections).toHaveLength(5);
  });
});

describe("notes Markdown", () => {
  it("reads blocks: headings, lists with depth, tables, callouts, rules and code", () => {
    const md = [
      "# Titel",
      "Ein Absatz",
      "über zwei Zeilen.",
      "",
      "- eins",
      "  - zwei",
      "    weiter",
      "- [x] drei",
      "1. vier",
      "",
      "|Wort|Bedeutung|",
      "|---|---|",
      "|**Drang**|urge|",
      "",
      "> [!example] Beispiele",
      "> - „Satz“",
      "",
      "> Nur ein Zitat",
      "---",
      "```",
      "code",
      "```",
    ].join("\n");
    const blocks = parseMarkdown(md);
    expect(blocks.map((b) => b.t)).toEqual(["heading", "p", "list", "table", "quote", "quote", "hr", "code"]);
    const list = blocks[2];
    expect(list?.t === "list" && list.items.map((i) => [i.depth, i.checked, i.c])).toEqual([
      [0, undefined, [{ t: "text", v: "eins" }]],
      [
        1,
        undefined,
        [
          { t: "text", v: "zwei" },
          { t: "text", v: " " },
          { t: "text", v: "weiter" },
        ],
      ],
      [0, true, [{ t: "text", v: "drei" }]],
      [0, undefined, [{ t: "text", v: "vier" }]],
    ]);
    expect(list?.t === "list" && list.items.map((i) => i.ordered)).toEqual([false, false, false, true]);
    expect(blocks[3]).toEqual({
      t: "table",
      head: [[{ t: "text", v: "Wort" }], [{ t: "text", v: "Bedeutung" }]],
      rows: [[[{ t: "strong", c: [{ t: "text", v: "Drang" }] }], [{ t: "text", v: "urge" }]]],
    });
    expect(blocks[4]).toMatchObject({ t: "quote", callout: "example", title: [{ t: "text", v: "Beispiele" }] });
    expect(blocks[7]).toEqual({ t: "code", v: "code" });
  });

  it("reads inline markup, keeps only web links and drops HTML", () => {
    expect(
      parseInline(
        '**fett** *kursiv* _auch_ `x` ==gelb== <mark style="background:#BBFABB">grün</mark> [DW](https://dw.com) [lokal](#a) [[Seite|Alias]] [[Kant]] <b>t</b> \\* a<br>b',
      ),
    ).toEqual([
      { t: "strong", c: [{ t: "text", v: "fett" }] },
      { t: "text", v: " " },
      { t: "em", c: [{ t: "text", v: "kursiv" }] },
      { t: "text", v: " " },
      { t: "em", c: [{ t: "text", v: "auch" }] },
      { t: "text", v: " " },
      { t: "code", v: "x" },
      { t: "text", v: " " },
      { t: "mark", category: "wichtig", c: [{ t: "text", v: "gelb" }] },
      { t: "text", v: " " },
      { t: "mark", category: "verb", c: [{ t: "text", v: "grün" }] },
      { t: "text", v: " " },
      { t: "link", href: "https://dw.com", c: [{ t: "text", v: "DW" }] },
      { t: "text", v: " lokal Alias Kant t * a b" },
    ]);
  });
});
