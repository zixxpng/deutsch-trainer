// What the learner keeps from a text: words saved as flashcard notes (WS-07 schedules them) and their own sentences.

import type { Article, Note, VocabEntry } from "@dt/core";
import { SAVED_DECK, lesenStore } from "./store.js";

export const noteIdFor = (lemma: string) => `lesen:${lemma}`;

/** A vocab note for a glossary word: lemma, article, the sentence from the text, and where it came from. */
export function noteFor(entry: VocabEntry, article: Article): Note {
  const fields: Record<string, string> = { lemma: entry.lemma };
  if (entry.article) fields.article = entry.article;
  if (entry.plural) fields.plural = entry.plural;
  if (entry.definition) fields.meaning = entry.definition;
  if (entry.example) fields.example = entry.example;
  return {
    id: noteIdFor(entry.lemma),
    deckId: SAVED_DECK,
    level: article.level,
    fields,
    templates: entry.article ? ["vocab-de-meaning", "article"] : ["vocab-de-meaning"],
    tags: ["lesen", article.id],
    source: {
      kind: "external",
      license: article.license,
      attribution: article.attribution,
      sourceUrl: article.source.url,
    },
  };
}

export async function saveWord(entry: VocabEntry, article: Article): Promise<void> {
  await (await lesenStore()).putNote(noteFor(entry, article));
}
