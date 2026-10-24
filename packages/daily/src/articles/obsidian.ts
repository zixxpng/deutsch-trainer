// The learner's own study notes in Markdown (Obsidian style): a reading text with coloured highlights, then the word
// notes under it. Read into the reading text (headings as "## " lines), the highlights as character ranges in it with
// a word class each (from the highlight colour), the notes as cleaned Markdown, and the word entries found in them.
// Pure string code, so the same parser runs on the bundled files and on files the learner imports.

export type MarkCategory = "nomen" | "verb" | "adjektiv" | "wendung" | "wichtig";
export const MARK_CATEGORIES: readonly MarkCategory[] = ["nomen", "verb", "adjektiv", "wendung", "wichtig"];

export interface CharMark {
  start: number;
  end: number;
  category: MarkCategory;
}

export interface NoteEntry {
  term: string;
  meaning?: string;
  forms?: string;
  inText?: string;
  example?: string;
}

export interface StudyNote {
  title: string;
  /** Reading text: blocks separated by a blank line, headings as "## " lines. */
  text: string;
  marks: CharMark[];
  /** The notes under the text as Markdown, "" when there are none. */
  notes: string;
  entries: NoteEntry[];
}

// --- colours -------------------------------------------------------------------------------------------------------

const CLASS_CATEGORY: Record<string, MarkCategory> = {
  orange: "nomen",
  red: "nomen",
  green: "verb",
  cyan: "adjektiv",
  blue: "adjektiv",
  teal: "adjektiv",
  pink: "wendung",
  purple: "wendung",
  violet: "wendung",
  yellow: "wichtig",
  gray: "wichtig",
  grey: "wichtig",
};

function rgbOf(css: string): [number, number, number] | undefined {
  const hex = /#([0-9a-f]{3,8})\b/i.exec(css)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex.slice(0, 3)].map((c) => c + c).join("") : hex.slice(0, 6);
    if (full.length !== 6) return undefined;
    return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
  }
  const rgb = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(css);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : undefined;
}

/**
 * The word class a highlight colour stands for, by hue: orange Nomen, green Verb, blue and cyan Adjektiv, pink and
 * purple Wendung, yellow Wichtig. Greys and unknown colours count as Wichtig.
 */
export function colourCategory(css: string): MarkCategory {
  const rgb = rgbOf(css);
  if (!rgb) return "wichtig";
  const [r, g, b] = rgb.map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d < 0.08) return "wichtig";
  let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue = (hue * 60 + 360) % 360;
  if (hue < 40 || hue >= 345) return "nomen";
  if (hue < 70) return "wichtig";
  if (hue < 165) return "verb";
  if (hue < 255) return "adjektiv";
  return "wendung";
}

function markCategory(attrs: string): MarkCategory {
  const cls = /hltr-([a-z]+)/i.exec(attrs)?.[1]?.toLowerCase();
  if (cls) return CLASS_CATEGORY[cls] ?? "wichtig";
  const style = /background(?:-color)?\s*:\s*([^;"']+)/i.exec(attrs)?.[1];
  return style ? colourCategory(style) : "wichtig";
}

// --- inline Markdown to plain text with highlight ranges ------------------------------------------------------------

type Run = { text: string; cat: MarkCategory | "bold" | null };

const INLINE =
  /<mark\b([^>]*)>|<\/mark\s*>|<br\s*\/?>|<[^>]+>|\*\*|==|\[cite:\s*[^\]]*\]|!\[\[[^\]]*\]\]|\[\[([^\]|]*)(?:\|([^\]]*))?\]\]|\[([^\]]*)\]\([^)]*\)|\\([*_[\]#])|(?<![\p{L}\d])_|_(?![\p{L}\d])|\*/gu;

function inlineRuns(src: string): Run[] {
  const runs: Run[] = [];
  const stack: (MarkCategory | "bold")[] = [];
  let bold = false;
  let hl = false;
  const top = (): Run["cat"] => stack.at(-1) ?? null;
  const push = (text: string) => {
    if (text) runs.push({ text, cat: top() });
  };
  let last = 0;
  for (const m of src.matchAll(INLINE)) {
    push(src.slice(last, m.index));
    last = m.index + m[0].length;
    const tok = m[0];
    if (tok.startsWith("<mark")) stack.push(markCategory(m[1] ?? ""));
    else if (/^<\/mark/i.test(tok)) stack.pop();
    else if (/^<br/i.test(tok)) push(" ");
    else if (tok === "**") {
      if (bold) stack.splice(stack.lastIndexOf("bold"), 1);
      else stack.push("bold");
      bold = !bold;
    } else if (tok === "==") {
      if (hl) stack.splice(stack.lastIndexOf("wichtig"), 1);
      else stack.push("wichtig");
      hl = !hl;
    } else if (tok.startsWith("[[")) push((m[3] ?? m[2] ?? "").replace(/^#/, ""));
    else if (m[4] !== undefined) push(m[4]);
    else if (m[5] !== undefined) push(m[5]);
  }
  push(src.slice(last));
  return runs;
}

/** Plain text of an inline Markdown string: markup, highlights, links and citations removed. */
export function plainInline(src: string): string {
  return inlineRuns(src)
    .map((r) => r.text)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/** Bold in a reading text marks a glossary word (DW texts): one capitalised word is a noun, anything else Wichtig. */
function boldCategory(text: string): MarkCategory {
  return /^\p{Lu}[\p{L}-]*$/u.test(text.trim()) ? "nomen" : "wichtig";
}

/** Plain text of one line plus its highlights, offsets relative to the line. Marks are trimmed to their words. */
function inlineWithMarks(src: string): { text: string; marks: CharMark[] } {
  const runs = inlineRuns(src);
  let text = "";
  const raw: { start: number; end: number; cat: MarkCategory | "bold" }[] = [];
  for (const r of runs) {
    const piece = r.text.replace(/\s+/g, " ");
    const start = text.length;
    text += piece;
    if (!r.cat) continue;
    const prev = raw.at(-1);
    if (prev && prev.cat === r.cat && prev.end === start) prev.end = text.length;
    else raw.push({ start, end: text.length, cat: r.cat });
  }
  // Collapse doubled spaces where markup sat between two spaces, shifting ranges with the text.
  const lead = text.length - text.trimStart().length;
  const marks: CharMark[] = [];
  let out = "";
  const map: number[] = [];
  for (let i = lead; i < text.length; i++) {
    map[i] = out.length;
    const c = text[i] as string;
    if (c === " " && (out.endsWith(" ") || out.length === 0)) continue;
    out += c;
  }
  map[text.length] = out.length;
  const trimmed = out.trimEnd();
  for (const r of raw) {
    let start = map[Math.max(r.start, lead)] ?? 0;
    let end = Math.min(map[r.end] ?? trimmed.length, trimmed.length);
    while (start < end && /\s/.test(trimmed[start] ?? "")) start++;
    while (end > start && /[\s,;:]/.test(trimmed[end - 1] ?? "")) end--;
    if (end <= start) continue;
    const category = r.cat === "bold" ? boldCategory(trimmed.slice(start, end)) : r.cat;
    marks.push({ start, end, category });
  }
  return { text: trimmed, marks };
}

// --- where the notes start ------------------------------------------------------------------------------------------

const NOTES_HEADING =
  /(?<![\p{L}])(?:wortschatz\p{L}*|vokabular\p{L}*|vokabeln|vocabulary|verben|verbs|nomen|nouns|adjektive|adjectives|adverbien|redemittel|grammatik\p{L}*|chunks|redewendungen|wendungen|karteikarten|flashcards|notizen|notes|aktiv-wortschatz)(?![\p{L}])/iu;

const norm = (s: string) =>
  plainInline(s)
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();

function isNotesStart(line: string, title: string): boolean {
  const t = line.trim();
  if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(t)) return true;
  if (/^>\s*\[!/.test(t) || t.startsWith("|")) return true;
  const h = /^#{1,6}\s+(.*)$/.exec(t);
  if (!h) return false;
  const heading = h[1] ?? "";
  if (NOTES_HEADING.test(heading)) return true;
  const nt = norm(title);
  return nt.length >= 8 && norm(heading).includes(nt);
}

function stripFrontmatter(lines: string[]): string[] {
  const first = lines.findIndex((l) => l.trim() !== "");
  if (first < 0 || lines[first]?.trim() !== "---") return lines;
  const end = lines.findIndex((l, i) => i > first && l.trim() === "---");
  if (end < 0 || end - first > 40) return lines;
  const body = lines.slice(first + 1, end).filter((l) => l.trim());
  return body.every((l) => /^[\w-]+\s*:/.test(l) || /^\s+-/.test(l)) ? lines.slice(end + 1) : lines;
}

// --- word entries in the notes --------------------------------------------------------------------------------------

type Field = "meaning" | "forms" | "inText" | "example";

const FIELD_LABELS: readonly [RegExp, Field][] = [
  [/^(?:bedeutung|meaning|definition|übersetzung|english|englisch)$/i, "meaning"],
  [/^(?:im text|kontext|context|im kontext|aus dem text)$/i, "inText"],
  [/^(?:beispiel|beispiele|beispielsatz|example|examples|aktives beispiel|satzbeispiel)$/i, "example"],
  [/^(?:formen|form|partizip(?: ii)?|plural|perfekt|genus|artikel|rektion|präteritum)$/i, "forms"],
];

function fieldOf(label: string): Field | undefined {
  const l = label.trim().replace(/\s+/g, " ");
  return FIELD_LABELS.find(([re]) => re.test(l))?.[1];
}

const COLUMN_ROLES: readonly [RegExp, Field | "term"][] = [
  [/^(?:wort|begriff|infinitiv|german|deutsch|wendung|ausdruck|term|chunk|redemittel|nomen|verb|adjektiv)/i, "term"],
  [/bedeutung|english|englisch|meaning|translation|übersetzung/i, "meaning"],
  [/im text|aus dem text|kontext|context/i, "inText"],
  [/beispiel|example|anwendung/i, "example"],
  [/artikel|plural|partizip|genus|formen|perfekt/i, "forms"],
];

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

function tableEntries(rows: string[]): NoteEntry[] {
  if (rows.length < 3) return [];
  const header = splitRow(rows[0] ?? "");
  const roles = new Map<Field | "term", number>();
  header.forEach((cell, i) => {
    const role = COLUMN_ROLES.find(([re]) => re.test(cell))?.[1];
    if (role && !roles.has(role)) roles.set(role, i);
  });
  if (!roles.has("term") && !roles.has("meaning")) return [];
  const termCol = roles.get("term") ?? 0;
  const out: NoteEntry[] = [];
  for (const row of rows.slice(2)) {
    const cells = splitRow(row);
    const term = plainInline(cells[termCol] ?? "");
    if (!term || /^[-:]+$/.test(term)) continue;
    const entry: NoteEntry = { term };
    for (const field of ["meaning", "forms", "inText", "example"] as const) {
      const col = roles.get(field);
      const value = col !== undefined && col !== termCol ? cleanValue(cells[col] ?? "") : "";
      if (value) entry[field] = value;
    }
    out.push(entry);
  }
  return out;
}

function cleanValue(s: string): string {
  return plainInline(s)
    .replace(/^(?:[–—-]\s+|:\s*)/, "")
    .trim();
}

const SECTION_HEADING = /^(?:\d+[.)]|teil\b|drill\b|tipp\b|zusammenfassung\b|übersicht\b|merke\b)/i;
const BOLD_START = /^\*\*(.+?)\*\*(.*)$/;
const LABEL = /^(?:\*\*|\*|_)([^*_]{2,30}?):?(?:\*\*|\*|_)\s*:?\s*(.*)$/;

/** Word entries in the notes: tables with a word column, `### term` sections, and `- **term** – meaning` bullets. */
export function noteEntries(notes: string): NoteEntry[] {
  const out: NoteEntry[] = [];
  const lines = notes.split("\n");
  let current = null as NoteEntry | null;
  let entryIndent = -1;
  let pending = null as Field | null;
  const set = (field: Field, value: string) => {
    if (current && value && !current[field]) current[field] = value;
  };
  const start = (term: string, indent: number): NoteEntry | null => {
    const clean = plainInline(term).replace(/:$/, "").trim();
    if (!clean || clean.length > 90) return null;
    current = { term: clean };
    entryIndent = indent;
    pending = null;
    out.push(current);
    return current;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const t = line.trim();
    if (t.startsWith("|")) {
      const rows: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) rows.push((lines[i++] ?? "").trim());
      i--;
      out.push(...tableEntries(rows));
      current = null;
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(t);
    if (heading) {
      const level = heading[1]?.length ?? 1;
      const text = plainInline(heading[2] ?? "");
      current = null;
      if (level >= 3 && !SECTION_HEADING.test(text) && !NOTES_HEADING.test(text)) start(text, -1);
      continue;
    }
    // Quotes under an entry ("> [!example]" callouts, "> example sentence") give its first example.
    if (t.startsWith(">")) {
      const inner = t.replace(/^>\s*/, "").replace(/^[-*]\s+/, "");
      if (current && inner && !inner.startsWith("[!")) set("example", cleanValue(inner));
      continue;
    }
    const bullet = /^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line);
    const indent = bullet ? (bullet[1] ?? "").replace(/\t/g, "    ").length : 0;
    const content = bullet ? (bullet[2] ?? "").trim() : t;
    if (!content) continue;

    const label = LABEL.exec(content);
    const field = label ? fieldOf(label[1] ?? "") : undefined;
    if (current && field) {
      const value = cleanValue(label?.[2] ?? "");
      if (value) set(field, value);
      else pending = field;
      continue;
    }
    if (current && pending && bullet && indent > entryIndent) {
      set(pending, cleanValue(content));
      pending = null;
      continue;
    }
    const bold = BOLD_START.exec(content);
    // A bullet or a line that starts with a bold term (not a "Label:") starts an entry.
    if (bold && (bullet || content === `**${bold[1]}**`) && !/:\s*$/.test(bold[1] ?? "")) {
      if (current && bullet && indent > entryIndent && entryIndent >= 0) continue;
      const entry = start(bold[1] ?? "", bullet ? indent : 0);
      const rest = (bold[2] ?? "").trim();
      if (entry && rest) {
        const forms = /^\*?\(([^)]*)\)\*?\s*/.exec(rest);
        if (forms) entry.forms = plainInline(forms[1] ?? "");
        const meaning = cleanValue(forms ? rest.slice(forms[0].length) : rest);
        if (meaning) entry.meaning = meaning;
      }
      continue;
    }
    if (current && bullet && indent > entryIndent && !current.example && /[„"“]/.test(content)) {
      set("example", cleanValue(content));
    }
  }
  return out;
}

// --- matching a word or phrase of the text to an entry --------------------------------------------------------------

const FILLERS = new Set(["sich", "etwas", "etw", "jdn", "jdm", "jemanden", "jemandem", "der", "die", "das", "den"]);

/** The words of a term for matching: lower case, without articles, "sich", "etwas", parentheses and plural endings. */
export function termWords(term: string): string[] {
  return term
    .replace(/\([^)]*\)/g, " ")
    .replace(/,\s*[-–(]?[\p{Ll}-]*\)?\s*$/u, "")
    .toLowerCase()
    .split(/[^\p{L}-]+/u)
    .filter((w) => w.length > 1 && !FILLERS.has(w));
}

function commonPrefix(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

/** Similar enough to be forms of one word: "verspürt" ~ "verspüren", "Strömungen" ~ "Strömung". */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const p = commonPrefix(a, b);
  return p >= 4 && p >= Math.min(a.length, b.length) - 3;
}

/** The note entry for a word or phrase of the text, if one fits: same words, forms of them, or its "Im Text" line. */
export function findEntry(entries: readonly NoteEntry[], phrase: string): NoteEntry | undefined {
  const sel = termWords(phrase);
  if (sel.length === 0) return undefined;
  let best: { entry: NoteEntry; score: number } | undefined;
  for (const entry of entries) {
    const key = termWords(entry.term);
    if (key.length === 0) continue;
    let score = 0;
    if (key.join(" ") === sel.join(" ")) score = 100;
    else if (sel.every((w) => key.some((k) => sameWord(w, k)))) score = 80 - Math.abs(key.length - sel.length);
    else if (key.every((k) => sel.some((w) => sameWord(w, k)))) score = 60;
    else if (entry.inText && sel.length > 1 && entry.inText.toLowerCase().includes(phrase.toLowerCase())) score = 40;
    if (score > (best?.score ?? 0)) best = { entry, score };
  }
  return best?.entry;
}

/** The article an entry gives: "die Unterhaltung, -en", "der, –" in its forms, or "der/die Einzelne". */
export function entryArticle(entry: NoteEntry): "der" | "die" | "das" | undefined {
  const m = /^(der|die|das)\b(?!\/)/i.exec(entry.term) ?? /^(der|die|das)\b/i.exec(entry.forms ?? "");
  return m ? ((m[1] ?? "").toLowerCase() as "der" | "die" | "das") : undefined;
}

// --- the whole file -------------------------------------------------------------------------------------------------

/** Reads a study note. `title` is the file name without extension; a heading equal to it is not part of the text. */
export function parseStudyNote(markdown: string, title: string): StudyNote {
  const lines = stripFrontmatter(markdown.replace(/[​﻿]/g, "").replace(/\r\n?/g, "\n").split("\n"));
  const blocks: { text: string; marks: CharMark[] }[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length === 0) return;
    const { text, marks } = inlineWithMarks(para.join(" "));
    if (text) blocks.push({ text, marks });
    para = [];
  };

  let notesAt = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const t = (lines[i] ?? "").trim();
    if (blocks.length + para.length > 0 && isNotesStart(t, title)) {
      notesAt = i;
      break;
    }
    if (!t || /^!\[\[[^\]]*\]\]$/.test(t) || /^(?:-{3,}|\*{3,}|_{3,})$/.test(t)) {
      flush();
      continue;
    }
    const h = /^#{1,6}\s+(.*)$/.exec(t);
    if (h) {
      flush();
      const { text, marks } = inlineWithMarks(h[1] ?? "");
      if (!text || (blocks.length === 0 && norm(text) === norm(title))) continue;
      blocks.push({ text: `## ${text}`, marks: marks.map((m) => ({ ...m, start: m.start + 3, end: m.end + 3 })) });
      continue;
    }
    para.push(t.replace(/^(?:[-*+]|\d+[.)])\s+/, ""));
  }
  flush();

  let text = "";
  const marks: CharMark[] = [];
  for (const b of blocks) {
    if (text) text += "\n\n";
    for (const m of b.marks) marks.push({ ...m, start: m.start + text.length, end: m.end + text.length });
    text += b.text;
  }

  const notesLines = lines.slice(notesAt);
  // The notes often open with the title again ("# Die Evolution des menschlichen Denkens"): the reader shows it already.
  const firstNote = notesLines.findIndex((l) => l.trim() && !/^(?:-{3,}|\*{3,})$/.test(l.trim()));
  const opening = /^#{1,6}\s+(.*)$/.exec(notesLines[firstNote]?.trim() ?? "");
  if (opening && norm(opening[1] ?? "") === norm(title)) notesLines.splice(firstNote, 1);
  const notes = notesLines
    .map((l) => l.replace(/\[cite:\s*[^\]]*\]/g, "").trimEnd())
    .filter((l) => !/^(?:#[\p{L}\d/_-]+\s*)+$/u.test(l.trim()))
    .join("\n")
    .replace(/^(?:\s*(?:-{3,}|\*{3,})\s*\n)+/, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { title, text, marks, notes, entries: notes ? noteEntries(notes) : [] };
}
