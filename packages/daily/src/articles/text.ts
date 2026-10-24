// Text helpers shared by leveling, glossary and exercises: sentences, words, and MediaWiki HTML to paragraphs.
// Pure string code, no DOM, so the same functions run in the browser and in Node (the daily-feed Action).

const ABBREVIATIONS = [
  "z. B.",
  "z.B.",
  "d. h.",
  "d.h.",
  "u. a.",
  "u.a.",
  "bzw.",
  "ca.",
  "Dr.",
  "Prof.",
  "usw.",
  "Nr.",
  "Abs.",
  "Art.",
  "inkl.",
  "evtl.",
  "vgl.",
  "min.",
  "Std.",
  "St.",
  "Jh.",
  "Mio.",
  "Mrd.",
];

const PROTECT = "\u0000";
const ESCAPED = ABBREVIATIONS.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s?"));
const ABBREVIATION = new RegExp(`(?<![\\p{L}])(?:${ESCAPED.join("|")})`, "gu");
/** "3. Oktober", "19. Jahrhundert": an ordinal, not the end of a sentence. */
const ORDINAL = /(\d)\.(?=\s+\p{L})/gu;

/** Splits a text into sentences; abbreviations and ordinals do not end a sentence. */
export function splitSentences(text: string): string[] {
  const protectedText = text.replace(ABBREVIATION, (m) => m.replace(/\./g, PROTECT)).replace(ORDINAL, `$1${PROTECT}`);
  return protectedText
    .split(/(?<=[.!?…]["“”»«]?)\s+(?=["„“»«(]?[\p{Lu}\d])|\n+/u)
    .map((s) => s.replaceAll(PROTECT, ".").trim())
    .filter((s) => s.length > 0);
}

/** Words of a text in their written form (letters, inner hyphens kept: "U-Bahn"). */
export function words(text: string): string[] {
  return text.match(/\p{L}+(?:-\p{L}+)*/gu) ?? [];
}

export const countWords = (text: string): number => words(text).length;

/** Paragraphs of a plain text (separated by blank lines). */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0);
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  shy: "",
  ndash: "–",
  mdash: "—",
  bdquo: "„",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
  sbquo: "‚",
  lsquo: "‘",
  rsquo: "’",
  laquo: "«",
  raquo: "»",
  auml: "ä",
  ouml: "ö",
  uuml: "ü",
  Auml: "Ä",
  Ouml: "Ö",
  Uuml: "Ü",
  szlig: "ß",
  eacute: "é",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? Number.parseInt(body.slice(2), 16) : Number(body.slice(1));
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[body] ?? ENTITIES[body.toLowerCase()] ?? entity;
  });
}

/**
 * Elements whose content is never reading text: references (`sup`), tables and infoboxes, figures, styles, formulas.
 * Hatnotes, thumbnails and navigation boxes are `div`s, which hold no `<p>` of the article, so only `<p>` is read.
 */
const DROP_WITH_CONTENT = /<(script|style|table|figure|sup|math|svg|noscript)\b[\s\S]*?<\/\1\s*>/gi;

/**
 * Reading paragraphs of rendered MediaWiki HTML (the parse API or the Wikimedia feed): the text of each `<p>`,
 * without references, tables, infoboxes, lists and figures; whitespace collapsed, entities decoded.
 * Short fragments (coordinates, empty paragraphs) are dropped.
 */
export function htmlToParagraphs(html: string, minWords = 8): string[] {
  let rest = html;
  // A table inside a table leaves its outer rest after one pass; three passes are plenty for article bodies.
  for (let i = 0; i < 3; i++) rest = rest.replace(DROP_WITH_CONTENT, " ");
  const out: string[] = [];
  for (const m of rest.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p\s*>/gi)) {
    const text = decodeEntities((m[1] ?? "").replace(/<[^>]*>/g, ""))
      .replace(/\[\d+\]|\[Anm\.\s*\d+\]/g, "")
      .replace(/\s+/g, " ")
      .replace(/\s+([.,;:!?)])/g, "$1")
      .trim();
    if (countWords(text) >= minWords) out.push(text);
  }
  return out;
}

/**
 * The first paragraphs of a text up to about `maxWords` (always at least one); `cut` says whether something was left
 * out, so the reader can offer "Weiterlesen" on the original page.
 */
export function takeParagraphs(paras: readonly string[], maxWords: number): { paragraphs: string[]; cut: boolean } {
  const out: string[] = [];
  let total = 0;
  for (const p of paras) {
    const n = countWords(p);
    if (out.length > 0 && total + n > maxWords) break;
    out.push(p);
    total += n;
  }
  return { paragraphs: out, cut: out.length < paras.length };
}
