// Glossary and exercises without AI (WS-05 task 5.4), built from the article's own sentences. Each item has exactly
// one right answer: articles only for nouns whose gender the text or the lexicon proves (see nouns.ts), word
// choices only between nouns the sentence's determiner can tell apart, word order only for short plain sentences
// with the first word given. Seeded with the article id, so an article always gets the same items.

import type { Exercise, Level, Rng, SourceRef, VocabEntry } from "@dt/core";
import { createRng } from "@dt/core";
import { ARTICLE, type Gender, type NounCandidate, suffixGender } from "./nouns.js";
import { splitSentences, words } from "./text.js";

export const GLOSSARY_MAX = 10;

/** The glossary: the longest, most frequent nouns that have a proven gender or a meaning. */
export function pickGlossary(nouns: readonly NounCandidate[], level: Level, max = GLOSSARY_MAX): NounCandidate[] {
  const minLength = level === "A1" || level === "A2" ? 5 : 7;
  return nouns
    .filter((n) => (n.gender || n.meaning) && n.lemma.length >= minLength)
    .sort((a, b) => b.lemma.length + 2 * b.count - (a.lemma.length + 2 * a.count) || a.lemma.localeCompare(b.lemma))
    .slice(0, max);
}

export function toVocab(n: NounCandidate, level: Level): VocabEntry {
  return {
    lemma: n.lemma,
    kind: "N",
    ...(n.gender ? { article: ARTICLE[n.gender] } : {}),
    ...(n.plural !== undefined ? { plural: n.plural } : {}),
    definition: n.meaning ?? "",
    example: n.example,
    level,
  };
}

const SUFFIX_RULE: Record<string, string> = {
  f: "Nomen auf -ung, -heit, -keit, -schaft, -tion, -sion und -tät sind feminin.",
  m: "Nomen auf -ismus und -ling sind maskulin.",
};

const DETERMINER_BEFORE = /(?:^|\s)(der|die|das|dem|den|des|ein|eine|einen|einem|eines|einer)\s+$/i;
const PLAIN_SENTENCE = /^[\p{L}\s-]+[.!?]$/u;

export interface ExerciseInput {
  articleId: string;
  text: string;
  level: Level;
  glossary: readonly NounCandidate[];
  source: SourceRef;
}

function articleItems(input: ExerciseInput, rng: Rng): Exercise[] {
  const withGender = input.glossary.filter((n): n is NounCandidate & { gender: Gender } => !!n.gender);
  // Nouns a suffix rule gives away come last, and the three items differ in gender where the glossary allows.
  const ordered = rng
    .shuffle([...withGender])
    .sort((a, b) => Number(suffixGender(a.lemma) === a.gender) - Number(suffixGender(b.lemma) === b.gender));
  const picked: typeof ordered = [];
  for (const n of ordered) if (picked.length < 3 && !picked.some((p) => p.gender === n.gender)) picked.push(n);
  for (const n of ordered) if (picked.length < 3 && !picked.includes(n)) picked.push(n);
  return picked.map((n) => {
    const article = ARTICLE[n.gender];
    const rule = suffixGender(n.lemma) === n.gender ? ` ${SUFFIX_RULE[n.gender] ?? ""}` : "";
    return {
      id: `${input.articleId}-art-${n.lemma}`,
      key: `lesen.${input.articleId}.art.${n.lemma}`,
      topicId: "lesen",
      level: input.level,
      skill: "lesen" as const,
      kind: "choice" as const,
      prompt: "Welcher Artikel passt?",
      sentence: `___ ${n.lemma}`,
      options: ["der", "die", "das"],
      answer: article,
      explanation: `Es heißt „${article} ${n.lemma}“.${rule}`.trim(),
      tags: ["artikel"],
      source: input.source,
    };
  });
}

function choiceItems(input: ExerciseInput, rng: Rng): Exercise[] {
  const sentences = splitSentences(input.text).filter((s) => {
    const n = words(s).length;
    return n >= 6 && n <= 28;
  });
  const used = new Set<string>();
  const out: Exercise[] = [];
  for (const noun of rng.shuffle([...input.glossary])) {
    if (out.length >= 3) break;
    const pattern = new RegExp(`(?<![\\p{L}-])${noun.lemma}(?![\\p{L}-])`, "u");
    const sentence = sentences.find((s) => !used.has(s) && pattern.test(s));
    if (!sentence) continue;
    const gapped = sentence.replace(pattern, "___");
    const before = gapped.slice(0, gapped.indexOf("___"));
    const needsOtherGender = DETERMINER_BEFORE.test(before) && !!noun.gender;
    // Distractors must not fit: after a determiner only nouns of another gender, which the determiner rules out.
    const pool = input.glossary.filter(
      (o) =>
        o.lemma !== noun.lemma &&
        !pattern.test(o.lemma) &&
        !gapped.includes(o.lemma) &&
        (needsOtherGender ? !!o.gender && o.gender !== noun.gender : true),
    );
    if (!needsOtherGender || pool.length < 2) continue;
    used.add(sentence);
    const distractors = rng.shuffle([...pool]).slice(0, 2);
    out.push({
      id: `${input.articleId}-wort-${noun.lemma}`,
      key: `lesen.${input.articleId}.wort.${noun.lemma}`,
      topicId: "lesen",
      level: input.level,
      skill: "lesen",
      kind: "gap",
      prompt: "Welches Wort passt in den Satz?",
      sentence: gapped,
      answers: [[noun.lemma]],
      options: [noun.lemma, ...distractors.map((d) => d.lemma)],
      explanation: `Im Text steht: „${sentence}“`,
      tags: ["wortschatz"],
      source: input.source,
    });
  }
  return out;
}

function orderItem(input: ExerciseInput, rng: Rng): Exercise[] {
  const candidates = splitSentences(input.text).filter((s) => {
    const n = words(s).length;
    return n >= 4 && n <= 7 && PLAIN_SENTENCE.test(s);
  });
  if (candidates.length === 0) return [];
  const sentence = rng.pick(candidates);
  const post = sentence.slice(-1);
  const [first, ...rest] = sentence.slice(0, -1).trim().split(/\s+/);
  if (!first || rest.length < 3) return [];
  return [
    {
      id: `${input.articleId}-satz-1`,
      key: `lesen.${input.articleId}.satz.1`,
      topicId: "lesen",
      level: input.level,
      skill: "lesen",
      kind: "tiles",
      prompt: "Bring die Wörter in die richtige Reihenfolge.",
      pre: first,
      post,
      tiles: rest,
      explanation: `Im Text steht: „${sentence}“`,
      tags: ["wortstellung"],
      source: input.source,
    },
  ];
}

/** Exercises for a full-text article: up to 3 articles, 3 word choices and 1 word order, in reading order of kind. */
export function buildExercises(input: ExerciseInput): Exercise[] {
  const rng = createRng(`lesen:${input.articleId}`);
  return [...articleItems(input, rng), ...choiceItems(input, rng), ...orderItem(input, rng)];
}
