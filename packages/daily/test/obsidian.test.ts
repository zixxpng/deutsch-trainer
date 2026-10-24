import { describe, expect, it } from "vitest";
import {
  colourCategory,
  entryArticle,
  findEntry,
  noteEntries,
  parseStudyNote,
  plainInline,
  termWords,
} from "../src/articles/obsidian.js";

const marked = (n: ReturnType<typeof parseStudyNote>) => n.marks.map((m) => [m.category, n.text.slice(m.start, m.end)]);

describe("highlight colours", () => {
  it("maps the learner's colours to word classes by hue", () => {
    expect(colourCategory("#FFB86CA6")).toBe("nomen");
    expect(colourCategory("rgba(255, 183, 139, 0.55)")).toBe("nomen");
    expect(colourCategory("#d3f8b6")).toBe("verb");
    expect(colourCategory("#BBFABBA6")).toBe("verb");
    expect(colourCategory("#affad1")).toBe("verb");
    expect(colourCategory("#ABF7F7A6")).toBe("adjektiv");
    expect(colourCategory("#ADCCFFA6")).toBe("adjektiv");
    expect(colourCategory("#fdbfff")).toBe("wendung");
    expect(colourCategory("#FFB8EBA6")).toBe("wendung");
    expect(colourCategory("#D2B3FFA6")).toBe("wendung");
    expect(colourCategory("#FFF3A3A6")).toBe("wichtig");
    expect(colourCategory("#ccc")).toBe("wichtig");
    expect(colourCategory("transparent")).toBe("wichtig");
  });
});

describe("study notes", () => {
  it("reads highlights with styles and classes, nested bold, and trims them to their words", () => {
    const md = [
      'Der Traum <mark style="background:#d3f8b6">übt</mark> eine Faszination <mark style="background:#d3f8b6">aus</mark>.',
      'Seit <mark class="hltr-orange">Anbeginn</mark> haben sie den <mark style="background: #FFB8EBA6;"> Sprung gewagt.</mark>',
      "",
      "Ein **Aufenthalt** in der Natur ist **sehr gesund**.",
    ].join("\n");
    const n = parseStudyNote(md, "Test");
    expect(n.text).toBe(
      "Der Traum übt eine Faszination aus. Seit Anbeginn haben sie den Sprung gewagt.\n\nEin Aufenthalt in der Natur ist sehr gesund.",
    );
    expect(marked(n)).toEqual([
      ["verb", "übt"],
      ["verb", "aus"],
      ["nomen", "Anbeginn"],
      ["wendung", "Sprung gewagt."],
      ["nomen", "Aufenthalt"],
      ["wichtig", "sehr gesund"],
    ]);
    expect(n.notes).toBe("");
    expect(n.entries).toEqual([]);
  });

  it("keeps headings of the text as ## lines and drops the title, embeds, frontmatter and citations", () => {
    const md = [
      "---",
      "tags: [b2]",
      "---",
      "![[audio.mp3]]",
      "# Mein Titel",
      "# Eskalierende Proteste",
      "Erster Absatz.​[cite: 1]",
      "",
      "### Das Dilemma",
      "Zweiter Absatz mit [Link](https://example.org) und [[Seite|Alias]].",
    ].join("\n");
    const n = parseStudyNote(md, "Mein Titel");
    expect(n.text).toBe(
      "## Eskalierende Proteste\n\nErster Absatz.\n\n## Das Dilemma\n\nZweiter Absatz mit Link und Alias.",
    );
  });

  it("starts the notes at a rule, a callout, a table, a vocabulary heading or the title", () => {
    const text = "Ein Text über Dinge.";
    for (const start of [
      "---",
      "> [!info] Farben",
      "|Wort|Bedeutung|",
      "## 1. Verben & Verbalausdrücke",
      "# Notizen",
    ]) {
      const n = parseStudyNote(`${text}\n\n${start}\n\nRest`, "Ein langer Titel");
      expect(n.text).toBe(text);
      expect(n.notes.length).toBeGreaterThan(0);
    }
    const byTitle = parseStudyNote(
      `${text}\n\n# Die Evolution des Denkens\n\n> [!summary] Worum geht's?`,
      "Die Evolution des Denkens",
    );
    expect(byTitle.text).toBe(text);
    // The repeated title is not shown again in the notes.
    expect(byTitle.notes).toBe("> [!summary] Worum geht's?");
    // A heading inside the text is not a notes heading.
    const headed = parseStudyNote("## Expertenmeinungen: kritische Analyse\n\nText.", "Neuer");
    expect(headed.notes).toBe("");
  });

  it("finds entries in tables, ### sections and bold bullets", () => {
    const notes = [
      "|Wort|Artikel / Plural|Bedeutung|Im Text|",
      "|---|---|---|---|",
      "|**Drang**|der, (Dränge)|urge, drive|_den Drang verspürt_|",
      "|**der/die Einzelne**|-n|the individual|_des Einzelnen_|",
      "",
      "|Gruppe|Farbe|Anzahl|",
      "|---|---|---|",
      "|[[#1. Verben]]|grün|7|",
      "",
      "## 1. Feste Wendungen",
      "### die Art und Weise",
      "- **Bedeutung:** Die Methode (*manner, way*).",
      "- **Im Text:** *„Die Art und Weise, wie …“*",
      "> [!example] Beispiele",
      "> - „Die **Art und Weise** zählt.“",
      "",
      "* **sich (Dat.) etwas aneignen** *(trennbar)*",
      "  * **Bedeutung:** Wissen erwerben.",
      "  * **Beispiel:** Sie hat sich das **angeeignet**.",
      "- **der Aufenthalt** – the stay.",
      "*   **sich wandeln** (gewandelt): to change",
      "*   **Schätzungen gehen davon aus, dass...**",
      "    *   *Aktives Beispiel:* „Schätzungen gehen davon aus, dass es klappt.“",
      "- **Beispiele:**",
      "**den Weg ebnen**",
      "",
      "> Ihr Praktikum hat ihr den Weg geebnet.",
      "| **die Unterhaltung, -en** | entertainment | notes |",
    ].join("\n");
    const entries = noteEntries(notes);
    expect(entries).toEqual([
      { term: "Drang", forms: "der, (Dränge)", meaning: "urge, drive", inText: "den Drang verspürt" },
      { term: "der/die Einzelne", forms: "-n", meaning: "the individual", inText: "des Einzelnen" },
      {
        term: "die Art und Weise",
        meaning: "Die Methode (manner, way).",
        inText: "„Die Art und Weise, wie …“",
        example: "„Die Art und Weise zählt.“",
      },
      {
        term: "sich (Dat.) etwas aneignen",
        forms: "trennbar",
        meaning: "Wissen erwerben.",
        example: "Sie hat sich das angeeignet.",
      },
      { term: "der Aufenthalt", meaning: "the stay." },
      { term: "sich wandeln", forms: "gewandelt", meaning: "to change" },
      { term: "Schätzungen gehen davon aus, dass...", example: "„Schätzungen gehen davon aus, dass es klappt.“" },
      { term: "den Weg ebnen", example: "Ihr Praktikum hat ihr den Weg geebnet." },
    ]);
  });

  it("matches a word or phrase of the text to its entry", () => {
    const entries = [
      { term: "verspüren", inText: "den Drang verspürt" },
      { term: "der Drang" },
      { term: "die Strömung, -en" },
      { term: "sich herauskristallisieren" },
      { term: "in Einklang bringen" },
      { term: "die Art und Weise", inText: "Die Art und Weise, wie Menschen sich bewegen" },
    ];
    expect(findEntry(entries, "verspürt")?.term).toBe("verspüren");
    expect(findEntry(entries, "Drang")?.term).toBe("der Drang");
    expect(findEntry(entries, "Strömungen")?.term).toBe("die Strömung, -en");
    expect(findEntry(entries, "herauskristallisiert")?.term).toBe("sich herauskristallisieren");
    expect(findEntry(entries, "in Einklang")?.term).toBe("in Einklang bringen");
    expect(findEntry(entries, "wie Menschen sich")?.term).toBe("die Art und Weise");
    expect(findEntry(entries, "Haus")).toBeUndefined();
    expect(findEntry(entries, "der")).toBeUndefined();
  });

  it("reads articles and matching words from terms", () => {
    expect(entryArticle({ term: "die Unterhaltung, -en" })).toBe("die");
    expect(entryArticle({ term: "Drang", forms: "der, (Dränge)" })).toBe("der");
    expect(entryArticle({ term: "der/die Einzelne" })).toBeUndefined();
    expect(entryArticle({ term: "ergründen" })).toBeUndefined();
    expect(termWords("sich (Dat.) etwas aneignen")).toEqual(["aneignen"]);
    expect(termWords("die Unterhaltung, -en")).toEqual(["unterhaltung"]);
    expect(plainInline("**a** *b* `c` <br> ==d==")).toBe("a b `c` d");
  });
});
