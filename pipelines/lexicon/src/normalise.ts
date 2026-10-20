// Normalise one wiktextract entry into lexicon data: LexEntry fields (without source) plus its index forms.

import type { HelperLang } from "@dt/core";
import { HELPER_LANGS, type LexEntryData, type LexPos } from "@dt/lexicon/format";
import { type IndexForm, inflectionsOf, isWord } from "./forms.ts";
import type { KaikkiEntry, KaikkiForm, KaikkiSense } from "./kaikki.ts";

/** wiktextract part of speech → lexicon part of speech. Proper nouns ("name") become nouns, flagged. */
const POS_MAP: Record<string, LexPos> = {
  noun: "noun",
  name: "noun",
  verb: "verb",
  adj: "adj",
  adv: "adv",
  prep: "prep",
  postp: "prep",
  conj: "conj",
  pron: "pron",
  det: "other",
  article: "other",
  num: "other",
  particle: "other",
  intj: "other",
  contraction: "other",
  abbrev: "other",
  symbol: "other",
};

/** Raw parts of speech the build reads at all (cheap pre-filter before validation). */
export const KEPT_RAW_POS: ReadonlySet<string> = new Set(Object.keys(POS_MAP));

export interface LemmaCandidate {
  kind: "lemma";
  data: LexEntryData;
  forms: IndexForm[];
  isName: boolean;
  /** The verb's auxiliary was missing in the source and defaulted to "haben". */
  auxDefaulted: boolean;
}

/** An inflected-form or alternative-spelling page ("Tische" → Tisch, "daß" → dass). */
export interface FormOfCandidate {
  kind: "form-of";
  form: string;
  pos: LexPos;
  targets: string[];
}

export interface Skipped {
  kind: "skip";
  reason: "pos" | "lemma-shape" | "no-senses" | "obsolete" | "misspelling" | "unresolvable-form-of";
}

export type Normalised = LemmaCandidate | FormOfCandidate | Skipped;

const HELPER_SET: ReadonlySet<string> = new Set(HELPER_LANGS);
const ABBREVIATION = /^\p{L}[\p{L}.]*$/u;
const DISPREFERRED_SENSE_TAGS = new Set(["obsolete", "archaic", "dated", "rare", "dialectal", "nonstandard"]);
const LEMMA_HEAD = /^de-(noun|proper noun|verb|adj|adv|prep|pron|conj|det|art|num|particle|interj|contraction)/;
const PREPOSITIONS = new Set(
  "ab an auf aus außer bei bis durch entgegen entlang für gegen gegenüber hinter in mit nach neben ohne seit über um unter von vor wegen zu zwischen trotz während statt anstatt dank laut per pro innerhalb außerhalb oberhalb unterhalb".split(
    " ",
  ),
);
const CASE_LETTER: Record<string, string> = { accusative: "A", dative: "D", genitive: "G" };

function tagsOf(s: KaikkiSense | undefined): Set<string> {
  return new Set(s?.tags ?? []);
}

function firstMatch(text: string | undefined, re: RegExp): string | undefined {
  const m = text ? re.exec(text) : null;
  return m?.[1]?.trim() || undefined;
}

function headExpansion(e: KaikkiEntry): string | undefined {
  return e.head_templates?.find((t) => t.expansion)?.expansion;
}

function hasLemmaHead(e: KaikkiEntry): boolean {
  return (
    !!e.head_templates?.some((t) => LEMMA_HEAD.test(t.name)) ||
    !!e.forms?.some((f) => f.source && f.tags?.includes("inflection-template"))
  );
}

const isHeadForm = (f: KaikkiForm) => !f.source;
const has = (f: KaikkiForm, ...tags: string[]) => tags.every((t) => f.tags?.includes(t));
const hasNone = (f: KaikkiForm, ...tags: string[]) => !tags.some((t) => f.tags?.includes(t));
const usable = (s: string | undefined): s is string => !!s && s !== "-" && s !== "—" && s !== "–";

function pickForm(forms: readonly KaikkiForm[], ...preds: ((f: KaikkiForm) => boolean)[]): string | undefined {
  for (const pred of preds) {
    const hit = forms.find((f) => pred(f) && usable(f.form));
    if (hit) return hit.form.trim();
  }
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Nouns

type GenderOrPlural = "m" | "f" | "n" | "pl";

function genderFromExpansion(word: string, expansion: string | undefined): GenderOrPlural | undefined {
  if (!expansion) return undefined;
  const head = expansion.split("(")[0] ?? "";
  const rest = head.startsWith(word) ? head.slice(word.length) : head;
  return firstMatch(rest, /(?:^|\s)(m|f|n|pl)(?=\s|$)/) as GenderOrPlural | undefined;
}

function genderFromArgs(e: KaikkiEntry): GenderOrPlural | undefined {
  const arg = e.head_templates?.find((t) => t.name === "de-noun" || t.name === "de-proper noun")?.args?.["1"];
  if (typeof arg !== "string") return undefined;
  const g = /^(m|f|n|p)\b/.exec(arg)?.[1];
  return g === "p" ? "pl" : (g as GenderOrPlural | undefined);
}

function genderFromTags(tags: ReadonlySet<string>): GenderOrPlural | undefined {
  for (const t of tags) {
    if (t === "masculine") return "m";
    if (t === "feminine") return "f";
    if (t === "neuter") return "n";
  }
  return tags.has("plural-only") ? "pl" : undefined;
}

export function nounInfo(e: KaikkiEntry, firstSense: KaikkiSense | undefined) {
  const forms = e.forms ?? [];
  const tags = tagsOf(firstSense);
  const expansion = headExpansion(e);
  const g = genderFromExpansion(e.word, expansion) ?? genderFromArgs(e) ?? genderFromTags(tags);
  const pluralOnly = g === "pl" || tags.has("plural-only") || /\bplural only\b/.test(expansion ?? "");

  let plural: string | null | undefined;
  if (pluralOnly) {
    plural = e.word;
  } else {
    plural =
      pickForm(forms, (f) => isHeadForm(f) && has(f, "plural") && hasNone(f, "diminutive", "feminine", "masculine")) ??
      firstMatch(expansion, /(?<!no )\bplural (?!only)([\p{L}'’-]+)/u);
    if (plural === undefined) {
      const noPlural =
        tags.has("no-plural") || tags.has("singular-only") || /\bno plural\b|\bsingular only\b/.test(expansion ?? "");
      plural = noPlural
        ? null
        : pickForm(forms, (f) => !!f.source && has(f, "nominative", "plural") && hasNone(f, "rare", "archaic"));
    }
    if (plural === undefined && tags.has("uncountable")) plural = null;
  }

  const genitive =
    pickForm(forms, (f) => isHeadForm(f) && has(f, "genitive") && hasNone(f, "plural")) ??
    pickForm(forms, (f) => !!f.source && has(f, "genitive", "singular") && hasNone(f, "rare", "archaic")) ??
    firstMatch(expansion, /\bgenitive ([\p{L}'’-]+)/u);

  return {
    gender: g === "pl" ? undefined : g,
    plural: plural !== undefined && plural !== null && !isWord(plural) ? undefined : plural,
    genitive: genitive && isWord(genitive) ? genitive : undefined,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Verbs

const PRINCIPAL = /([^,()]+?)(?=,| or |\)|$)/.source;

const QUALIFIER_TAGS = new Set([
  "colloquial",
  "dialectal",
  "regional",
  "nonstandard",
  "rare",
  "archaic",
  "obsolete",
  "dated",
]);
/** Usage or region qualifiers ("colloquial", "Northwest-German", "Austria"): wiktextract writes regions capitalised. */
function isQualifierTag(tag: string): boolean {
  return QUALIFIER_TAGS.has(tag) || /^\p{Lu}/u.test(tag);
}

export function verbInfo(e: KaikkiEntry, firstSense: KaikkiSense | undefined) {
  const forms = e.forms ?? [];
  const expansion = headExpansion(e);
  const present3 =
    pickForm(
      forms,
      (f) => isHeadForm(f) && has(f, "present", "singular", "third-person") && hasNone(f, "subjunctive"),
      (f) =>
        !!f.source &&
        has(f, "indicative", "present", "singular", "third-person") &&
        hasNone(f, "subordinate-clause", "rare"),
    ) ?? firstMatch(expansion, new RegExp(`third-person singular present ${PRINCIPAL}`));
  const preterite =
    pickForm(
      forms,
      (f) => isHeadForm(f) && has(f, "past") && hasNone(f, "participle", "subjunctive"),
      (f) =>
        !!f.source &&
        has(f, "indicative", "preterite", "singular", "third-person") &&
        hasNone(f, "subordinate-clause", "rare"),
    ) ?? firstMatch(expansion, new RegExp(`past tense ${PRINCIPAL}`));
  const participle =
    pickForm(
      forms,
      (f) => isHeadForm(f) && has(f, "participle", "past"),
      (f) => !!f.source && has(f, "participle", "past"),
      (f) => !!f.source && has(f, "participle", "perfect"),
    ) ?? firstMatch(expansion, new RegExp(`past participle ${PRINCIPAL}`));
  if (!present3 || !preterite || !participle) return { verb: undefined, auxDefaulted: false };

  // Standard auxiliaries only: "haben or (Northwest German colloquial) sein" is haben. Head-line forms carry the
  // qualifiers; the conjugation table's "haben or sein" cell does not, so it is only a fallback.
  const auxSet = new Set<string>();
  const auxFrom = (list: readonly KaikkiForm[]) => {
    for (const f of list) {
      const tags = f.tags ?? [];
      if (!tags.includes("auxiliary") || tags.some(isQualifierTag)) continue;
      for (const part of f.form.split(/\s+or\s+|,\s*/)) {
        const v = part.trim();
        if (v === "haben" || v === "sein") auxSet.add(v);
      }
    }
  };
  auxFrom(forms.filter(isHeadForm));
  if (auxSet.size === 0) auxFrom(forms.filter((f) => !isHeadForm(f)));
  if (auxSet.size === 0 && expansion) {
    const m = /auxiliary (haben|sein)(?: or (haben|sein))?/.exec(expansion);
    if (m?.[1]) auxSet.add(m[1]);
    if (m?.[2]) auxSet.add(m[2]);
  }
  if (auxSet.size === 0) {
    for (const c of e.categories ?? []) {
      const m = /^German verbs using (haben|sein) as auxiliary$/.exec(c);
      if (m?.[1]) auxSet.add(m[1]);
    }
  }
  const auxDefaulted = auxSet.size === 0;
  const aux: "haben" | "sein" | "both" =
    auxSet.size === 2 ? "both" : auxSet.has("sein") ? "sein" : "haben"; /* default: most German verbs */

  const lemmaLower = e.word.toLowerCase();
  const split = present3.split(/\s+/);
  const particle = split.length === 2 ? split[1]?.toLowerCase() : undefined;
  const separable =
    particle && lemmaLower.startsWith(particle) && lemmaLower.length >= particle.length + 3 ? particle : undefined;
  const reflexive = tagsOf(firstSense).has("reflexive");

  return {
    verb: {
      present3,
      preterite,
      participle,
      aux,
      ...(separable ? { separable } : {}),
      ...(reflexive ? { reflexive: true } : {}),
    },
    auxDefaulted,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Glosses, government, examples, pronunciation, translations

const MAX_GLOSSES = 3;
const MAX_GLOSS_LENGTH = 100;

export function cleanGloss(glosses: readonly string[] | undefined): string | undefined {
  if (!glosses) return undefined;
  for (let i = glosses.length - 1; i >= 0; i--) {
    const g = (glosses[i] ?? "")
      .replace(/\s*\[[^\]]*\]\s*/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (g === "") continue;
    if (g.length <= MAX_GLOSS_LENGTH) return g;
    const cut = g.slice(0, MAX_GLOSS_LENGTH);
    const at = Math.max(cut.lastIndexOf("; "), cut.lastIndexOf(", "));
    return at > 20 ? cut.slice(0, at) : `${cut.slice(0, MAX_GLOSS_LENGTH - 1).trimEnd()}…`;
  }
  return undefined;
}

/**
 * Usage qualifiers written in front of a gloss: "(archaic) a road" → ["archaic"]. Sense `tags` are not used for
 * this: wiktextract copies head-line tags into every sense ("Märzen (obsolete)" would mark März obsolete).
 */
export function senseQualifiers(s: KaikkiSense): Set<string> {
  const out = new Set<string>();
  for (const g of s.raw_glosses ?? []) {
    const m = /^\(([^)]*)\)/.exec(g.trim());
    for (const w of m?.[1]?.split(/[,;]?\s+|,/) ?? []) if (w) out.add(w.toLowerCase());
  }
  return out;
}

const isDispreferred = (s: KaikkiSense) => [...senseQualifiers(s)].some((q) => DISPREFERRED_SENSE_TAGS.has(q));
const isObsoleteSense = (s: KaikkiSense) => {
  const q = senseQualifiers(s);
  return q.has("obsolete") || q.has("archaic");
};

/** Senses in display order: ordinary senses before obsolete, archaic, rare or dialectal ones. */
function orderedSenses(senses: readonly KaikkiSense[]): KaikkiSense[] {
  const preferred = senses.filter((s) => !isDispreferred(s));
  const rest = senses.filter((s) => !preferred.includes(s));
  return [...preferred, ...rest];
}

/** "[with auf (+ accusative) ‘…’]" → "auf + A"; "[with dative]" → "+ D". */
export function governmentFrom(text: string, pos: LexPos): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\b([a-zäöüß]+) \(\+ (accusative|dative|genitive)\)/g)) {
    const prep = m[1] ?? "";
    if (PREPOSITIONS.has(prep)) out.push(`${prep} + ${CASE_LETTER[m[2] ?? ""]}`);
  }
  for (const m of text.matchAll(/\[with ((?:accusative|dative|genitive)(?: or (?:accusative|dative|genitive))*)\b/g)) {
    for (const c of (m[1] ?? "").split(" or ")) {
      if (pos === "verb" && c === "accusative") continue; // transitive objects are the default
      out.push(`+ ${CASE_LETTER[c]}`);
    }
  }
  return out;
}

function governs(e: KaikkiEntry, pos: LexPos, senses: readonly KaikkiSense[]): string[] | undefined {
  const found: string[] = [];
  for (const t of e.info_templates ?? []) {
    if (t.name !== "+obj") continue;
    for (const tag of t.extra_data?.tags ?? []) {
      const c = CASE_LETTER[tag];
      if (c) found.push(`+ ${c}`);
    }
    if (t.expansion) found.push(...governmentFrom(t.expansion, pos));
  }
  for (const s of senses.slice(0, 4)) {
    for (const g of [...(s.raw_glosses ?? []), ...(s.glosses ?? [])]) found.push(...governmentFrom(g, pos));
  }
  if (pos === "prep") {
    for (const c of e.categories ?? []) {
      const m = /^German (?:prepositions|postpositions) governing the (accusative|dative|genitive)$/.exec(c);
      if (m?.[1]) found.push(`+ ${CASE_LETTER[m[1]]}`);
    }
  }
  const caseOrder = ["+ A", "+ D", "+ G"];
  const unique = [...new Set(found)].sort((a, b) => {
    const ia = caseOrder.indexOf(a);
    const ib = caseOrder.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return unique.length > 0 ? unique.slice(0, 4) : undefined;
}

function example(senses: readonly KaikkiSense[]): { de: string; en?: string } | undefined {
  for (const s of senses) {
    for (const ex of s.examples ?? []) {
      if (ex.type && ex.type !== "example") continue;
      const de = ex.text?.replace(/\s+/g, " ").trim();
      if (!de || de.length > 120) continue;
      const en = (ex.translation ?? ex.english)?.replace(/\s+/g, " ").trim();
      return en && en.length <= 200 ? { de, en } : { de };
    }
  }
  return undefined;
}

function translations(e: KaikkiEntry): Partial<Record<HelperLang, string[]>> {
  const out: Partial<Record<HelperLang, string[]>> = {};
  const all = [...(e.translations ?? []), ...e.senses.flatMap((s) => s.translations ?? [])];
  for (const t of all) {
    const lang = t.lang_code ?? t.code;
    const word = t.word?.trim();
    if (!lang || lang === "en" || !HELPER_SET.has(lang) || !word) continue;
    const list = out[lang as HelperLang] ?? [];
    if (list.length < MAX_GLOSSES && !list.includes(word)) list.push(word);
    out[lang as HelperLang] = list;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------

function isFormOfSense(s: KaikkiSense): boolean {
  return (s.form_of?.length ?? 0) > 0 || (s.alt_of?.length ?? 0) > 0;
}

export function normaliseEntry(e: KaikkiEntry): Normalised {
  const pos = POS_MAP[e.pos];
  if (!pos || (e.lang_code !== undefined && e.lang_code !== "de")) return { kind: "skip", reason: "pos" };
  const word = e.word.normalize("NFC").trim();
  // Abbreviations keep their dots ("bzw.", "Chr."); everything else is a single word.
  const isAbbrev = e.pos === "abbrev" || word.endsWith(".");
  const shapeOk = isAbbrev ? ABBREVIATION.test(word) && word.length <= 12 : isWord(word) && word.length <= 40;
  if (!shapeOk || word.includes(":")) return { kind: "skip", reason: "lemma-shape" };
  if (e.senses.length === 0) return { kind: "skip", reason: "no-senses" };
  if (e.senses.every((s) => s.tags?.includes("misspelling"))) return { kind: "skip", reason: "misspelling" };

  // Inflected-form and alternative-spelling pages feed the inflection index only.
  // Contractions (im = in dem) and abbreviations (bzw. = beziehungsweise) point elsewhere but are worth an entry.
  if (e.pos !== "contraction" && !isAbbrev && e.senses.every(isFormOfSense) && !hasLemmaHead(e)) {
    const targets = [
      ...new Set(e.senses.flatMap((s) => [...(s.form_of ?? []), ...(s.alt_of ?? [])].map((l) => l.word.trim()))),
    ].filter(isWord);
    if (targets.length === 0) return { kind: "skip", reason: "unresolvable-form-of" };
    return { kind: "form-of", form: word, pos, targets };
  }
  if (e.senses.every(isObsoleteSense)) {
    return { kind: "skip", reason: "obsolete" };
  }

  const senses = orderedSenses(e.senses);
  const firstSense = e.senses[0];
  let auxDefaulted = false;
  const principal: string[] = [];
  const extra: Partial<LexEntryData> = {};

  if (pos === "noun") {
    const n = nounInfo(e, firstSense);
    if (n.gender) extra.gender = n.gender;
    if (n.plural !== undefined) extra.plural = n.plural;
    if (n.genitive) extra.genitive = n.genitive;
    principal.push(...[n.plural, n.genitive].filter((x): x is string => typeof x === "string"));
  } else if (pos === "verb") {
    const v = verbInfo(e, senses[0]);
    if (v.verb) {
      extra.verb = v.verb;
      principal.push(v.verb.present3, v.verb.preterite, v.verb.participle);
    }
    auxDefaulted = v.auxDefaulted;
  }

  const gov = governs(e, pos, senses);
  if (gov) extra.governs = gov;
  const ipa = e.sounds?.find((s) => s.ipa)?.ipa?.trim();
  if (ipa && ipa.length <= 60) extra.ipa = ipa;

  const en: string[] = [];
  for (const s of senses) {
    const g = cleanGloss(s.glosses);
    if (g && !en.some((x) => x.toLowerCase() === g.toLowerCase())) en.push(g);
    if (en.length >= MAX_GLOSSES) break;
  }
  const ex = example(senses);
  // Fields in contract order, so shard JSON reads naturally.
  const data: LexEntryData = {
    lemma: word,
    pos,
    ...extra,
    glosses: { ...(en.length > 0 ? { en } : {}), ...translations(e) },
    ...(ex ? { examples: [ex] } : {}),
  };

  // Principal parts recovered from the head expansion must resolve too, even when the forms list lacks them.
  const forms = inflectionsOf(word, pos, [
    ...(e.forms ?? []),
    ...principal.map((form) => ({ form, tags: ["principal-part"], source: "head" })),
    // Text tokenisers stop at the dot: "bzw." is read as "bzw".
    ...(isAbbrev && /^[^.]+\.$/.test(word) ? [{ form: word.slice(0, -1), tags: ["alternative"], source: "head" }] : []),
  ]);
  return { kind: "lemma", data, forms, isName: e.pos === "name", auxDefaulted };
}
