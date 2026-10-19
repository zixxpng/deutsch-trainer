// Which wiktextract `forms` are inflections of the entry, and how to turn a table cell into an indexable word.

import type { LexPos } from "@dt/lexicon/format";
import type { KaikkiForm } from "./kaikki.ts";

/** A spelling that should resolve to the entry. `particle` marks a finite verb form in split position. */
export interface IndexForm {
  form: string;
  particle?: string;
}

/** Tags that never describe an inflected form of this entry. */
const SKIP_TAGS = new Set([
  "table-tags",
  "inflection-template",
  "class",
  "multiword-construction",
  "error-unrecognized-form",
  "romanization",
  "auxiliary",
  "abbreviation",
  "obsolete",
  "misspelling",
]);

/** On head-line forms (no `source`), these mark related lemmas, not inflections (Füchslein, Füchsin, Fahrer). */
const DERIVATION_TAGS = new Set(["diminutive", "augmentative", "agent", "female", "male", "also"]);
const GENDER_TAGS = new Set(["masculine", "feminine", "neuter"]);
const CASE_NUMBER_TAGS = new Set(["nominative", "genitive", "dative", "accusative", "singular", "plural"]);
const INFLECTION_TAGS = new Set([
  ...CASE_NUMBER_TAGS,
  "comparative",
  "superlative",
  "present",
  "past",
  "preterite",
  "participle",
  "subjunctive",
  "subjunctive-i",
  "subjunctive-ii",
  "imperative",
  "infinitive",
  "first-person",
  "second-person",
  "third-person",
  "alternative",
]);

/** Leading words in table cells that are not part of the form (pronouns, "dass", "zu", "am", articles). */
const LEADING_DROP = new Set([
  "ich",
  "du",
  "er",
  "sie",
  "es",
  "wir",
  "ihr",
  "man",
  "dass",
  "zu",
  "am",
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
  "eines",
  "kein",
  "keine",
  "keinen",
  "keinem",
  "keiner",
  "keines",
]);

/** Words that are never a separable particle ("kaufen Sie!", "siegen Sie!"). */
const NOT_PARTICLES = new Set([
  "ich",
  "du",
  "er",
  "sie",
  "es",
  "wir",
  "ihr",
  "man",
  "mich",
  "dich",
  "sich",
  "uns",
  "euch",
]);

/** First words of periphrastic tenses ("habe gekauft", "wird kaufen"); such cells are not single forms. */
const AUX_WORDS = new Set([
  "habe",
  "hast",
  "hat",
  "haben",
  "habt",
  "habest",
  "habet",
  "hatte",
  "hattest",
  "hatten",
  "hattet",
  "hätte",
  "hättest",
  "hätten",
  "hättet",
  "bin",
  "bist",
  "ist",
  "sind",
  "seid",
  "sei",
  "seist",
  "seien",
  "seiet",
  "war",
  "warst",
  "waren",
  "wart",
  "wäre",
  "wärst",
  "wären",
  "wärt",
  "werde",
  "wirst",
  "wird",
  "werden",
  "werdet",
  "werdest",
  "würde",
  "würdest",
  "würden",
  "würdet",
]);

const WORD = /^\p{L}[\p{L}'’-]*$/u;
const MAX_FORM_LENGTH = 48;

function hasAny(tags: readonly string[] | undefined, set: ReadonlySet<string>): boolean {
  return !!tags?.some((t) => set.has(t));
}

export function isWord(s: string): boolean {
  return s.length > 0 && s.length <= MAX_FORM_LENGTH && WORD.test(s);
}

/**
 * Normalise one table cell or head-line form. Returns null for periphrastic or otherwise multi-word cells.
 * Two-word verb cells whose second word starts the lemma ("fängt an" for anfangen) become split-position forms.
 */
export function cleanForm(raw: string, lemma: string, pos: LexPos): IndexForm | null {
  const text = raw
    .normalize("NFC")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[!¡?¿,;]/g, " ")
    .trim();
  const tokens = text.split(/\s+/).filter((t) => t !== "" && !t.includes("/"));
  while (tokens.length > 1 && LEADING_DROP.has((tokens[0] ?? "").toLowerCase())) tokens.shift();
  const [first, second] = tokens;
  if (first === undefined || first === "-" || first === "—" || first === "–") return null;
  if (tokens.length === 1) return isWord(first) ? { form: first } : null;
  if (tokens.length === 2 && pos === "verb" && second !== undefined) {
    const particle = second.toLowerCase();
    const lemmaLower = lemma.toLowerCase();
    if (
      isWord(first) &&
      /^\p{Ll}+$/u.test(second) &&
      !NOT_PARTICLES.has(particle) &&
      !AUX_WORDS.has(first.toLowerCase()) &&
      lemmaLower.startsWith(particle) &&
      lemmaLower.length >= particle.length + 3
    ) {
      return { form: first, particle };
    }
  }
  return null;
}

/** Gender and number tags of the entry's own nominative cell, used to drop other pronouns' rows from shared tables. */
function ownPronounTags(lemma: string, forms: readonly KaikkiForm[]): Set<string> | null {
  const own = forms.find((f) => f.source && f.form === lemma && f.tags?.includes("nominative"));
  if (!own?.tags) return null;
  const kept = own.tags.filter((t) => GENDER_TAGS.has(t) || t === "singular" || t === "plural");
  return kept.length > 0 ? new Set(kept) : null;
}

/** Whether a wiktextract form is an inflection (or spelling variant) of the entry itself. */
export function isInflection(f: KaikkiForm, pos: LexPos, ownPron: ReadonlySet<string> | null): boolean {
  const tags = f.tags ?? [];
  if (hasAny(tags, SKIP_TAGS)) return false;
  if (f.source) {
    if (pos === "pron" && ownPron) {
      const gender = tags.filter((t) => GENDER_TAGS.has(t));
      const ownGender = [...ownPron].filter((t) => GENDER_TAGS.has(t));
      if (gender.length > 0 && ownGender.length > 0 && !gender.some((t) => ownPron.has(t))) return false;
      const number = tags.filter((t) => t === "singular" || t === "plural");
      const ownNumber = [...ownPron].filter((t) => t === "singular" || t === "plural");
      if (number.length > 0 && ownNumber.length > 0 && !number.some((t) => ownPron.has(t))) return false;
    }
    return true;
  }
  // Head-line forms: keep inflection tags, drop derived lemmas (diminutive, feminine counterpart, …).
  if (hasAny(tags, DERIVATION_TAGS)) return false;
  if (hasAny(tags, GENDER_TAGS) && !hasAny(tags, CASE_NUMBER_TAGS)) return false;
  return hasAny(tags, INFLECTION_TAGS);
}

/** All distinct index forms of an entry, including the lemma itself. */
export function inflectionsOf(lemma: string, pos: LexPos, forms: readonly KaikkiForm[] | undefined): IndexForm[] {
  const out = new Map<string, IndexForm>();
  const add = (f: IndexForm) => {
    const key = `${f.form}\u0000${f.particle ?? ""}`;
    if (!out.has(key)) out.set(key, f);
  };
  add({ form: lemma });
  const list = forms ?? [];
  const ownPron = pos === "pron" ? ownPronounTags(lemma, list) : null;
  for (const f of list) {
    if (!isInflection(f, pos, ownPron)) continue;
    // "haben or sein" style cells hold alternatives.
    for (const part of f.form.split(/\s+or\s+/)) {
      const cleaned = cleanForm(part, lemma, pos);
      if (cleaned) add(cleaned);
    }
  }
  return [...out.values()];
}
