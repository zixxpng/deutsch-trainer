// telc Deutsch B2, Leseverstehen Teil 1 (Globalverstehen) from a text with headings: each section without its heading,
// and the headings to match, shuffled, with headings from other texts as extra options (as in the exam, where there
// are more headings than texts). Only for texts with at least three headed sections; one right heading per section.

import { createRng } from "@dt/core";
import { splitSentences, words } from "./text.js";

export interface TelcSection {
  id: string;
  /** The section's text without its heading (at most about 120 words, cut at a sentence end). */
  text: string;
  /** The id of the heading that belongs to it. */
  answer: string;
}

export interface TelcHeading {
  id: string;
  /** "a", "b", … as on the answer sheet. */
  letter: string;
  text: string;
}

export interface TelcTask {
  sections: TelcSection[];
  headings: TelcHeading[];
}

export const TELC_MIN_SECTIONS = 3;
const MAX_SECTIONS = 5;
const SECTION_WORDS = 120;

/** Headed sections of a text whose headings are "## " lines. */
export function sectionsOf(text: string): { heading: string; body: string[] }[] {
  const out: { heading: string; body: string[] }[] = [];
  for (const block of text.split(/\n\s*\n/)) {
    const b = block.trim();
    if (!b) continue;
    if (b.startsWith("## ")) out.push({ heading: b.slice(3).trim(), body: [] });
    else out.at(-1)?.body.push(b.replace(/\s+/g, " "));
  }
  return out.filter((s) => s.body.length > 0);
}

function shorten(paras: readonly string[]): string {
  const out: string[] = [];
  let n = 0;
  for (const s of splitSentences(paras.join("\n"))) {
    const w = words(s).length;
    if (out.length > 0 && n + w > SECTION_WORDS) break;
    out.push(s);
    n += w;
  }
  return out.join(" ");
}

export function canTelc(text: string): boolean {
  return sectionsOf(text).length >= TELC_MIN_SECTIONS;
}

/**
 * The Teil 1 task for a text, or undefined when it has fewer than three headed sections. `extraHeadings` (from other
 * texts) are added as wrong options, up to three; the same text and round always give the same task.
 */
export function telcTeil1(
  articleId: string,
  text: string,
  extraHeadings: readonly string[] = [],
  round = 0,
): TelcTask | undefined {
  const all = sectionsOf(text);
  if (all.length < TELC_MIN_SECTIONS) return undefined;
  const rng = createRng(`lesen:${articleId}:telc:${round}`);
  const picked = all.length > MAX_SECTIONS ? rng.shuffle([...all]).slice(0, MAX_SECTIONS) : all;
  const own = new Set(all.map((s) => s.heading.toLowerCase()));
  const extras = rng.shuffle([...new Set(extraHeadings)].filter((h) => !own.has(h.toLowerCase()))).slice(0, 3);
  const texts = rng.shuffle([...picked.map((s) => s.heading), ...extras]);
  const headings = texts.map((h, i) => ({ id: `h${i}`, letter: String.fromCharCode(97 + i), text: h }));
  const idOf = new Map(headings.map((h) => [h.text, h.id]));
  // Sections keep the order of the text: the exam's texts 1–5 read top to bottom.
  const sections = all
    .filter((s) => picked.includes(s))
    .map((s, i) => ({ id: `s${i + 1}`, text: shorten(s.body), answer: idOf.get(s.heading) ?? "" }));
  return { sections, headings };
}
