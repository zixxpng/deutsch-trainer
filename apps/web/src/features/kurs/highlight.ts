// Marks a module's vocabulary in its reading text (design v5): each word list entry is found once in the text by
// its most telling word, so the reader can tap it and see the meaning beside the text. Pure; no guessing beyond the
// entry's own letters: an entry whose key word is not in the text is simply not marked.

export interface VocabRef {
  lemma: string;
}

export type Segment = { text: string } | { text: string; word: number };

/** Words that never identify an entry on their own. */
const FILLER = new Set([
  "der",
  "die",
  "das",
  "den",
  "dem",
  "des",
  "ein",
  "eine",
  "einen",
  "einem",
  "einer",
  "etwas",
  "jemanden",
  "jemandem",
  "sich",
  "sein",
  "haben",
  "werden",
  "lassen",
  "machen",
  "mit",
  "von",
  "für",
  "auf",
  "aus",
  "zu",
  "in",
  "an",
  "um",
  "über",
  "nach",
  "bei",
  "nicht",
]);

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const stemOf = (word: string): string => {
  const isNoun = word[0] !== word[0]?.toLowerCase();
  if (isNoun) return word;
  const stem = word.replace(/(?:ern|eln|en|n)$/, "");
  return stem.length >= 4 ? stem : word;
};

/**
 * The stems to look for, best first: the real words of the lemma, longest first; a verb in the infinitive loses its
 * "-en"/"-n" so "bereuen" also finds "bereut", a noun keeps its letters (and finds its plural and genitive forms).
 */
export function keyStems(lemma: string): string[] {
  return lemma
    .replace(/[()…,.!?]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !FILLER.has(w.toLowerCase()))
    .sort((a, b) => b.length - a.length)
    .map(stemOf);
}

/** The best stem of a lemma (see keyStems), or null when it has no telling word. */
export function keyStem(lemma: string): string | null {
  return keyStems(lemma)[0] ?? null;
}

/** Splits `text` into plain runs and marked runs (`word` = index into `words`); each entry is marked at most once. */
export function markVocabulary(text: string, words: readonly VocabRef[]): Segment[] {
  const hits: { start: number; end: number; word: number }[] = [];
  words.forEach((w, i) => {
    let m: RegExpExecArray | null = null;
    for (const stem of keyStems(w.lemma)) {
      m = new RegExp(`(?<![\\p{L}])${escapeRe(stem)}[\\p{L}]*`, "iu").exec(text);
      if (m) break;
    }
    if (!m) return;
    const start = m.index;
    const end = start + m[0].length;
    if (hits.some((h) => start < h.end && end > h.start)) return;
    hits.push({ start, end, word: i });
  });
  hits.sort((a, b) => a.start - b.start);
  const out: Segment[] = [];
  let at = 0;
  for (const h of hits) {
    if (h.start > at) out.push({ text: text.slice(at, h.start) });
    out.push({ text: text.slice(h.start, h.end), word: h.word });
    at = h.end;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
