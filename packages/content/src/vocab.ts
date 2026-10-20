// Chapter vocabulary, built exactly like legacy wortschatz.js built VOC: the chapter's core list (vocab.json) first,
// then every word from the intro, the modules and the film that is not in the list yet (same lemma string).
// Entry ids are "<chapter id>#<index>"; the legacy app keyed vocabulary progress by them ("wsa"/"wsd"/"wsr" + id),
// so the order of this list must never change: only append.

import type { ChapterSource, VocabEntry } from "./schemas.js";

export function chapterVocabulary(core: readonly VocabEntry[], chapter: ChapterSource): VocabEntry[] {
  const out = [...core];
  const seen = new Set(core.map((entry) => entry.lemma));
  const extra = [...chapter.intro.words, ...chapter.modules.flatMap((m) => m.words), ...(chapter.film?.words ?? [])];
  for (const entry of extra) {
    if (seen.has(entry.lemma)) continue;
    seen.add(entry.lemma);
    out.push(entry);
  }
  return out;
}

export const vocabEntryId = (chapterId: string, index: number): string => `${chapterId}#${index}`;
