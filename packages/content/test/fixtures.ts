// A small, valid content set covering every file kind; tests break single fields of it.

import type { ContentFile } from "../src/compiler/index.js";

const source = { kind: "original", license: "proprietary-own" };

export function fixture(): Record<string, unknown> {
  return {
    "topics.json": {
      source,
      categories: [{ id: "kw", title: "Kasus und Wortformen" }],
      topics: [
        {
          id: "t1",
          level: "B2",
          category: "kw",
          title: "Thema",
          subtitle: "Untertitel",
          rule: "Regel",
          refId: "r_x",
          generators: ["gA", "bank:t1"],
        },
        {
          id: "kasus",
          level: "B1",
          basis: true,
          category: "kw",
          title: "Kasus",
          subtitle: "",
          rule: "Regel",
          generators: [],
          special: "kasus",
        },
      ],
    },
    "levels/b2/level.json": { level: "B2", title: "B2", book: "Lehrbuch B2", source },
    "levels/b2/vocab.json": {
      level: "B2",
      source,
      chapters: {
        "B2-1": [
          { lemma: "die Heimat", kind: "N", article: "die", plural: null, definition: "Ort, wo man zu Hause ist" },
          { lemma: "auswandern", kind: "V", definition: "das Land verlassen" },
        ],
      },
    },
    "levels/b2/chapters/b2-01.json": {
      id: "B2-1",
      level: "B2",
      number: 1,
      title: "Heimat ist …",
      themes: "Heimat",
      intro: {
        summary: "Auftakt",
        words: [{ lemma: "das Fernweh", kind: "N", article: "das", plural: null, definition: "Sehnsucht" }],
      },
      modules: [
        {
          title: "Neue Heimat",
          goal: "Berichte verstehen",
          skills: ["L", "S"],
          summary: "Ein Text",
          words: [
            { lemma: "auswandern", kind: "V", definition: "anders erklärt" },
            { lemma: "die Lebensmittel", kind: "N", article: "die", pluralOnly: true, definition: "Essen" },
          ],
          redemittel: ["s_x"],
          scenarioIds: ["s1"],
          reading: {
            title: "Lesetext",
            text: "Text",
            questions: [{ q: "Frage?", answer: "Ja", distractors: ["Nein"] }],
          },
        },
      ],
      grammar: [{ title: "Wortstellung", refId: "r_x", practice: [{ topicId: "t1", generatorIdx: [1] }] }],
      film: {
        title: "Film",
        summary: "Worum es geht",
        words: [{ lemma: "sich durchbeißen", kind: "V", definition: "es schaffen" }],
      },
      strategy: { title: "Tipp", tip: "So geht es." },
      redemittel: ["s_x"],
      source,
    },
    "scenarios/general.json": {
      scenarios: [
        {
          id: "g1",
          level: "B2",
          group: "alltag",
          type: "dialog",
          title: "Beim Arzt",
          situation: "Du bist krank.",
          learnerRole: "Patient/in",
          persona: {
            name: "Dr. Müller",
            role: "Ärztin",
            register: "Sie",
            traits: ["freundlich"],
            speakingStyle: "ruhig und professionell",
            opening: "Guten Tag.",
          },
          goals: [{ id: "g1", text: "Beschwerden beschreiben" }],
          redemittel: ["s_x"],
          minWords: 0,
          source,
        },
      ],
    },
    "scenarios/chapters/b2-01.json": {
      scenarios: [
        {
          id: "s1",
          level: "B2",
          group: "kapitel",
          chapterId: "B2-1",
          type: "text",
          title: "Forumsbeitrag",
          situation: "Schreib einen Beitrag.",
          learnerRole: "Autor/in",
          goals: [{ id: "g1", text: "Meinung äußern" }],
          redemittel: [],
          minWords: 120,
          model: "Muster",
          source,
        },
      ],
    },
    "scenarios/groups.json": {
      source,
      groups: [
        { id: "alltag", title: "Alltag", description: "Alltag" },
        { id: "kapitel", title: "Kapitel", description: "Kapitel" },
      ],
    },
    "scenarios/daily-questions.json": { source, questions: [{ level: "B2", question: "Was?", grammarHint: "weil" }] },
    "redemittel/1-allgemein.json": {
      source,
      categories: [{ id: "s_x", side: "S", title: "Meinung", description: "Du sagst, was du denkst." }],
      items: [
        { categoryId: "s_x", text: "[Meiner|Meine|Mein] Meinung nach stimmt das." },
        { categoryId: "s_x", text: "Ich finde das gut." },
      ],
    },
    "grammar/1-kasus.json": {
      group: { id: "kasus", title: "Kasus" },
      source,
      pages: [
        {
          id: "r_x",
          group: "kasus",
          level: "B2",
          title: "Regel",
          keywords: "Kasus",
          short: "Kurz",
          examples: ['mit dem neu<b class="e">en</b> Kollegen'],
          bodyHtml: '<ul class="rules"><li><strong>A</strong> und B</li></ul>',
          topicIds: ["t1"],
        },
      ],
    },
    "exams/b2.json": {
      id: "b2",
      kind: "grammar-check",
      title: "B2-Check",
      description: "Alles",
      legacyHistoryKey: "kt4-b2-hist",
      tiers: ["basis", "B2"],
      topicWeights: { t1: 2 },
      defaultWeight: 1,
      extras: [{ pool: "kasus-exam", topicId: "kasus", count: 4 }],
      pass: { minScore: 80, minArea: 70, areas: "category" },
      source,
    },
    "exams/bands.json": {
      source,
      bands: [
        { minScore: 90, minArea: 80, title: "Sehr gut", text: "…" },
        { minScore: 0, title: "Weiter üben", text: "…" },
      ],
    },
  };
}

export function toFiles(content: Record<string, unknown>): ContentFile[] {
  return Object.entries(content).map(([path, data]) => ({ path, text: JSON.stringify(data, null, 2) }));
}

// biome-ignore lint/suspicious/noExplicitAny: tests edit arbitrary fixture JSON
export type Json = any;

/** Deep-clones the fixture, lets `edit` change it and returns the files. */
export function editedFixture(edit: (content: Record<string, Json>) => void): ContentFile[] {
  const content = structuredClone(fixture()) as Record<string, Json>;
  edit(content);
  return toFiles(content);
}
