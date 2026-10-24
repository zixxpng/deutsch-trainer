// The learner's highlighter (Lesen reader): words of a text as numbered tokens, highlights as token ranges with a word
// class, the pieces a paragraph renders as, and a Selbsttest built from the highlights. Token ranges (not character
// offsets) keep a highlight on its words whatever the reader does with spacing; the same text always gives the same
// tokens, so stored highlights stay valid.

import type { Exercise, Level, SourceRef } from "@dt/core";
import { createRng } from "@dt/core";
import { type CharMark, type MarkCategory, type NoteEntry, findEntry, termWords } from "./obsidian.js";
import { splitSentences } from "./text.js";

export interface Token {
  i: number;
  start: number;
  end: number;
  text: string;
  block: number;
}

export interface TextBlock {
  index: number;
  /** Start of the block's own text (after "## " for a heading). */
  start: number;
  end: number;
  heading: boolean;
  /** First token and one past the last token of the block. */
  from: number;
  to: number;
}

export interface Tokenized {
  text: string;
  tokens: Token[];
  blocks: TextBlock[];
}

/** A highlight: tokens `from` to `to` (inclusive) in one block. */
export interface Mark {
  from: number;
  to: number;
  category: MarkCategory;
}

const WORD = /\p{L}+(?:[-'’]\p{L}+)*|\d+(?:[.,:]\d+)*/gu;

/** Blocks (paragraphs, "## " headings) and word tokens of a reading text. */
export function tokenize(text: string): Tokenized {
  const tokens: Token[] = [];
  const blocks: TextBlock[] = [];
  const re = /\n\s*\n/g;
  let start = 0;
  const add = (end: number) => {
    const raw = text.slice(start, end);
    const lead = raw.length - raw.trimStart().length;
    let s = start + lead;
    const e = start + raw.trimEnd().length;
    if (e <= s) return;
    const heading = text.startsWith("## ", s);
    if (heading) s += 3;
    const from = tokens.length;
    for (const m of text.slice(s, e).matchAll(WORD)) {
      tokens.push({
        i: tokens.length,
        start: s + m.index,
        end: s + m.index + m[0].length,
        text: m[0],
        block: blocks.length,
      });
    }
    blocks.push({ index: blocks.length, start: s, end: e, heading, from, to: tokens.length });
  };
  for (const m of text.matchAll(re)) {
    add(m.index);
    start = m.index + m[0].length;
  }
  add(text.length);
  return { text, tokens, blocks };
}

const overlaps = (a: { from: number; to: number }, b: { from: number; to: number }) => a.from <= b.to && b.from <= a.to;

/** Character highlights (from a study note) as token highlights; a highlight never crosses a block. */
export function fromCharMarks(doc: Tokenized, marks: readonly CharMark[]): Mark[] {
  let out: Mark[] = [];
  for (const m of marks) {
    const inside = doc.tokens.filter((t) => t.end > m.start && t.start < m.end);
    const first = inside[0];
    if (!first) continue;
    const last = inside.filter((t) => t.block === first.block).at(-1) ?? first;
    out = setMark(out, { from: first.i, to: last.i, category: m.category });
  }
  return out;
}

/** Adds a highlight; highlights it overlaps are replaced. */
export function setMark(marks: readonly Mark[], mark: Mark): Mark[] {
  const lo = Math.min(mark.from, mark.to);
  const hi = Math.max(mark.from, mark.to);
  const next = { from: lo, to: hi, category: mark.category };
  return [...marks.filter((m) => !overlaps(m, next)), next].sort((a, b) => a.from - b.from);
}

/** Removes the highlights that touch tokens `from` to `to`. */
export function clearMarks(marks: readonly Mark[], from: number, to = from): Mark[] {
  return marks.filter((m) => !overlaps(m, { from, to }));
}

export function markAt(marks: readonly Mark[], i: number): Mark | undefined {
  return marks.find((m) => m.from <= i && i <= m.to);
}

/** The words of tokens `from` to `to` as written in the text, with the punctuation between them. */
export function phraseOf(doc: Tokenized, from: number, to: number): string {
  const a = doc.tokens[Math.min(from, to)];
  const b = doc.tokens[Math.max(from, to)];
  return a && b ? doc.text.slice(a.start, b.end) : "";
}

/** Grows or shrinks a selection by one word at either end, inside its block. */
export function extend(
  doc: Tokenized,
  range: { from: number; to: number },
  side: "start" | "end",
  by: 1 | -1,
): { from: number; to: number } {
  const block = doc.blocks[doc.tokens[range.from]?.block ?? 0];
  if (!block) return range;
  if (side === "start") {
    const from = Math.min(range.to, Math.max(block.from, range.from - by));
    return { from, to: range.to };
  }
  const to = Math.max(range.from, Math.min(block.to - 1, range.to + by));
  return { from: range.from, to };
}

export type Piece = { kind: "gap"; text: string } | { kind: "word"; token: Token };
export type Segment = Piece | { kind: "mark"; mark: Mark; pieces: Piece[] };

/** What a block renders as: the text between words, words, and highlights holding their words. */
export function blockSegments(doc: Tokenized, blockIndex: number, marks: readonly Mark[]): Segment[] {
  const block = doc.blocks[blockIndex];
  if (!block) return [];
  const out: Segment[] = [];
  let group: { kind: "mark"; mark: Mark; pieces: Piece[] } | null = null;
  let pos = block.start;
  for (let i = block.from; i < block.to; i++) {
    const tok = doc.tokens[i] as Token;
    const gap: Piece | null = tok.start > pos ? { kind: "gap", text: doc.text.slice(pos, tok.start) } : null;
    if (group) {
      if (gap) group.pieces.push(gap);
    } else {
      if (gap) out.push(gap);
      const mark = markAt(marks, i);
      if (mark) {
        group = { kind: "mark", mark, pieces: [] };
        out.push(group);
      }
    }
    (group ? group.pieces : out).push({ kind: "word", token: tok });
    pos = tok.end;
    if (group && group.mark.to <= i) group = null;
  }
  if (block.end > pos) out.push({ kind: "gap", text: doc.text.slice(pos, block.end) });
  return out;
}

/** The sentence a token stands in: its text and character range. */
export function sentenceAround(doc: Tokenized, i: number): { text: string; start: number; end: number } | undefined {
  const tok = doc.tokens[i];
  const block = tok ? doc.blocks[tok.block] : undefined;
  if (!tok || !block) return undefined;
  const blockText = doc.text.slice(block.start, block.end);
  let at = 0;
  for (const s of splitSentences(blockText)) {
    const start = blockText.indexOf(s, at);
    if (start < 0) continue;
    at = start + s.length;
    if (block.start + at >= tok.end) return { text: s, start: block.start + start, end: block.start + at };
  }
  return { text: blockText, start: block.start, end: block.end };
}

export interface SelfTestInput {
  articleId: string;
  doc: Tokenized;
  marks: readonly Mark[];
  level: Level;
  source: SourceRef;
  entries?: readonly NoteEntry[];
  max?: number;
  /** Changes the order (another round). */
  round?: number;
}

const CATEGORY_LABEL: Record<MarkCategory, string> = {
  nomen: "Nomen",
  verb: "Verb",
  adjektiv: "Adjektiv oder Adverb",
  wendung: "Wendung",
  wichtig: "Wichtig",
};

/**
 * A Selbsttest from the learner's highlights: each highlight gapped in its sentence from the text. With a note for
 * the word, the learner types it from its base form ("verspüren" for "verspürt"); otherwise they pick it from other
 * highlights of the same kind. Highlights of more than four words are always a choice.
 */
export function selfTest(input: SelfTestInput): Exercise[] {
  const { doc, marks } = input;
  const rng = createRng(`lesen:${input.articleId}:selbsttest:${input.round ?? 0}`);
  const phrases = marks.map((m) => ({ mark: m, phrase: phraseOf(input.doc, m.from, m.to) }));
  const out: Exercise[] = [];
  const seen = new Set<string>();
  for (const { mark, phrase } of rng.shuffle([...phrases])) {
    if (out.length >= (input.max ?? 10)) break;
    const key = phrase.toLowerCase();
    if (!phrase || seen.has(key)) continue;
    const sentence = sentenceAround(doc, mark.from);
    const first = doc.tokens[mark.from];
    const last = doc.tokens[mark.to];
    if (!sentence || !first || !last || last.end > sentence.end) continue;
    seen.add(key);
    const gapped = `${doc.text.slice(sentence.start, first.start)}___${doc.text.slice(last.end, sentence.end)}`;
    const entry = input.entries ? findEntry(input.entries, phrase) : undefined;
    const wordCount = mark.to - mark.from + 1;
    const pool = phrases.filter(
      (p) => p.phrase && p.phrase.toLowerCase() !== key && !gapped.toLowerCase().includes(p.phrase.toLowerCase()),
    );
    const sameKind = pool.filter((p) => p.mark.category === mark.category);
    const distractors = [...new Set(rng.shuffle([...(sameKind.length >= 2 ? sameKind : pool)]).map((p) => p.phrase))]
      .filter((p) => p.toLowerCase() !== key)
      .slice(0, 2);
    // The base form is a hint only when it differs from the words in the text ("gegenüber (+ Dat.)" for "gegenüber"
    // would give the answer away).
    const hint = entry && termWords(entry.term).join(" ") !== termWords(phrase).join(" ") ? entry.term : undefined;
    const typed = !!hint && wordCount <= 4;
    if (!typed && distractors.length < 2) continue;
    const explanation = [`Im Text: „${sentence.text}“`, entry?.meaning ? `${entry.term}: ${entry.meaning}` : ""]
      .filter(Boolean)
      .join(" ");
    out.push({
      id: `${input.articleId}-selbst-${mark.from}`,
      key: `lesen.${input.articleId}.selbst.${key}`,
      topicId: "lesen",
      level: input.level,
      skill: "lesen",
      kind: "gap",
      prompt: typed ? "Was steht im Text?" : `Welche ${mark.category === "wendung" ? "Wendung" : "Markierung"} passt?`,
      sentence: gapped.replace(/\s+/g, " ").trim(),
      answers: [[phrase]],
      ...(typed ? { lemmaHint: hint } : { options: [phrase, ...distractors] }),
      explanation,
      tags: ["selbsttest", mark.category],
      source: input.source,
    });
  }
  return out;
}

export const categoryLabel = (c: MarkCategory): string => CATEGORY_LABEL[c];
