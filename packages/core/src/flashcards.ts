// Section 3: Flashcards and Anki import types

import type { Level, SourceRef } from "./types.js";

export type CardTemplate =
  | "vocab-de-meaning"
  | "vocab-meaning-de"
  | "article"
  | "plural"
  | "verb-forms"
  | "rektion"
  | "praeposition-kasus"
  | "adjective-ending"
  | "connector-order"
  | "nvv"
  | "redemittel-cloze"
  | "sentence-cloze"
  | "custom";

export interface Note {
  id: string;
  deckId: string;
  level?: Level | undefined;
  fields: Record<string, string>; // e.g. { lemma: "Tisch", article: "der", plural: "Tische", meaning_en: "table" }
  templates: CardTemplate[];
  tags: string[];
  source: SourceRef;
}

export interface Card {
  id: string; // noteId:template
  noteId: string;
  template: CardTemplate;
}

export interface Deck {
  id: string;
  title: string;
  level?: Level | undefined;
  kind: "system" | "chapter" | "grammar" | "personal" | "anki";
  description?: string | undefined;
}

/** Anki import (packages/anki). */
export type AnkiFormat = "anki2" | "anki21" | "anki21b" | "colpkg" | "csv";

export interface AnkiNoteType {
  id: string;
  name: string;
  fields: string[];
  templates: { name: string; front: string; back: string }[];
}

export interface AnkiImportPreview {
  format: AnkiFormat;
  deckNames: string[];
  noteTypes: AnkiNoteType[];
  noteCount: number;
  cardCount: number;
  mediaCount: number;
  mediaBytes: number;
  hasScheduling: boolean;
  hasFsrsState: boolean;
  sample: { noteTypeId: string; fields: string[] }[]; // first notes, HTML stripped, for the mapping screen
}

/** Which Anki field feeds which note field; chosen by the learner, pre-filled by heuristics. */
export interface AnkiFieldMapping {
  noteTypeId: string;
  map: Partial<
    Record<
      "lemma" | "article" | "plural" | "meaning" | "example" | "exampleMeaning" | "audio" | "image" | "notes",
      string
    >
  >;
  templates: CardTemplate[]; // which of our card templates to create
}

export interface AnkiImportOptions {
  mappings: AnkiFieldMapping[];
  keepScheduling: boolean; // convert Anki review state to FSRS, or start fresh
  importMedia: "none" | "audio" | "all";
  enrichFromLexicon: boolean; // fill missing article/plural/verb forms from WS-12
  targetDeckTitle: string;
}

export interface AnkiImportResult {
  deckId: string;
  notes: number;
  cards: number;
  media: number;
  skipped: { reason: string; count: number }[];
}
