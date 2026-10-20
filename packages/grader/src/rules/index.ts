// L3 lexicon rules (WS-03 task 3.4). Uses the Lexicon contract from @dt/core (built by WS-12).
// Noun phrases: the article ending is checked against the noun's gender and number and the case the
// context needs (ported Kasus tables), so the error is named as gender, case after a preposition,
// Genitiv, verb government or Akkusativ/Dativ, with the case and the reason.
// Verbs and words: a typo that is really another word, umlauts that mark a plural, participles,
// auxiliaries and irregular Präteritum forms named with the verb.

import type { ErrorTag, LexEntry, Lexicon } from "@dt/core";
import type { Comparison } from "../compare.js";
import { isPrep, prepBase } from "../german/classes.js";
import {
  CASE_NAMES,
  type Case,
  GENDER_ARTICLE,
  GENDER_NAMES,
  type GenderNum,
  adjectiveEnding,
  detCells,
  detFamily,
} from "../german/kasus.js";
import { CONTRACTIONS, DATIVE_VERB_STEMS } from "../german/words.js";
import { type Token, fold, isCapitalised } from "../normalise.js";
import { DEFAULT_SEVERITY } from "../taxonomy.js";
import type { Expected, Finding, TaskInfo } from "../types.js";

/** Cases governed by prepositions (two-way prepositions take both Akkusativ and Dativ). */
export const PREP_CASES: Record<string, Case[]> = {
  mit: ["D"],
  von: ["D"],
  zu: ["D"],
  bei: ["D"],
  aus: ["D"],
  nach: ["D"],
  seit: ["D"],
  gegenüber: ["D"],
  außer: ["D"],
  ab: ["D"],
  für: ["A"],
  durch: ["A"],
  gegen: ["A"],
  ohne: ["A"],
  um: ["A"],
  bis: ["A"],
  in: ["A", "D"],
  an: ["A", "D"],
  auf: ["A", "D"],
  über: ["A", "D"],
  unter: ["A", "D"],
  vor: ["A", "D"],
  hinter: ["A", "D"],
  neben: ["A", "D"],
  zwischen: ["A", "D"],
  wegen: ["G"],
  trotz: ["G"],
  während: ["G"],
  statt: ["G"],
  anstatt: ["G"],
  angesichts: ["G"],
  aufgrund: ["G"],
  ungeachtet: ["G"],
  innerhalb: ["G"],
  außerhalb: ["G"],
  infolge: ["G"],
  mithilfe: ["G"],
  anhand: ["G"],
};

const COPULA =
  /^(bin|bist|ist|sind|seid|war|warst|waren|wart|sei|wird|wirst|werden|wurde|bleibt|bleiben|blieb|heißt|heiße|heißen)$/;

type Cache = Map<string, Promise<LexEntry[]>>;

function lookup(lex: Lexicon, cache: Cache, form: string): Promise<LexEntry[]> {
  const k = form.toLowerCase();
  let p = cache.get(k);
  if (!p) {
    p = lex.lookup(form).then(
      (r) => r,
      () => [] as LexEntry[],
    );
    cache.set(k, p);
  }
  return p;
}

/** Applies the lexicon rules to the findings of one comparison. */
export async function refineWithLexicon(
  c: Comparison,
  answer: string,
  task: TaskInfo,
  lexicon: Lexicon,
): Promise<Comparison> {
  const x = c.expected;
  if (!x || c.findings.length === 0) return c;
  const cache: Cache = new Map();
  const out: Finding[] = [];
  for (const f of c.findings) {
    out.push(await refineFinding(f, x, answer, task, lexicon, cache));
  }
  return { ...c, findings: out };
}

async function refineFinding(
  f: Finding,
  x: Expected,
  answer: string,
  task: TaskInfo,
  lex: Lexicon,
  cache: Cache,
): Promise<Finding> {
  if (f.kind !== "pair") return f;
  const s = f.exp[0];
  if (s === undefined) return f;
  const e = x.sentence[s];
  if (!e) return f;
  const learner = answer.slice(f.start, f.end).normalize("NFC");
  switch (f.tag) {
    case "ENDUNG.ARTIKEL":
    case "GENUS":
      return (await refineArticle(f, x, s, learner, task, lex, cache)) ?? f;
    case "RECHTSCHREIBUNG":
      if (f.variant === "typo") return (await realWord(f, e, learner, lex, cache)) ?? f;
      if (f.variant === "umlaut") return (await umlautGrammar(f, e, learner, lex, cache)) ?? f;
      return f;
    case "WORTWAHL":
      return (await sameLemma(f, e, learner, lex, cache)) ?? f;
    case "VERB.HILFSVERB":
      return (await auxReason(f, x, s, lex, cache)) ?? f;
    case "VERB.PARTIZIP":
    case "VERB.TEMPUS":
      return (await verbReason(f, e, lex, cache)) ?? f;
    case "ENDUNG.ADJEKTIV":
      return (await adjectiveReason(f, x, s, lex, cache)) ?? f;
    case "ENDUNG.NOMEN":
      return (await nounReason(f, e, learner, lex, cache)) ?? f;
    default:
      return f;
  }
}

const retag = (f: Finding, tag: ErrorTag, variant: string, params: Finding["params"] = {}): Finding => ({
  ...f,
  tag,
  severity: DEFAULT_SEVERITY[tag],
  variant,
  params: { ...f.params, ...params },
});

// ---------------------------------------------------------------- noun phrases

interface NounInfo {
  token: Token;
  entry: LexEntry;
  cells: Set<GenderNum>;
}

async function nounAfter(x: Expected, s: number, lex: Lexicon, cache: Cache): Promise<NounInfo | null> {
  for (let k = s + 1; k <= s + 4 && k < x.sentence.length; k++) {
    if (x.clauseOf[k] !== x.clauseOf[s]) return null;
    const t = x.sentence[k] as Token;
    if (!isCapitalised(t.norm)) {
      if (t.kind === "number" || !/^(der|die|das|den|dem|des|ein|eine|einen|einem|eines|einer)$/.test(t.lower))
        continue;
      return null;
    }
    const entries = (await lookup(lex, cache, t.norm)).filter((en) => en.pos === "noun" && en.gender);
    const entry = entries[0];
    if (!entry) return null;
    const form = t.lower;
    const cells = new Set<GenderNum>();
    for (const en of entries) {
      const g = en.gender as "m" | "f" | "n";
      const pl = en.plural?.toLowerCase();
      const sg = form === en.lemma.toLowerCase() || form === en.genitive?.toLowerCase();
      const isPl = pl !== undefined && (form === pl || form === `${pl}n`);
      if (sg) cells.add(g);
      if (isPl) cells.add("p");
      if (!sg && !isPl) cells.add(g);
    }
    return { token: t, entry, cells };
  }
  return null;
}

function contextCases(x: Expected, s: number, det: string): { cases: Case[] | null; prep: string | null } {
  const contraction = CONTRACTIONS[det];
  if (contraction) {
    return { cases: contraction.article === "das" ? ["A"] : ["D"], prep: contraction.prep };
  }
  const prev = x.sentence[s - 1];
  if (prev && x.clauseOf[s - 1] === x.clauseOf[s] && isPrep(prev.lower)) {
    const base = prepBase(prev.lower);
    return { cases: PREP_CASES[base] ?? null, prep: base };
  }
  if (prev && COPULA.test(prev.lower)) return { cases: ["N"], prep: null };
  const prev2 = x.sentence[s - 2];
  if (prev?.lower === "das" && prev2 && /^(ist|sind|war)$/.test(prev2.lower)) return { cases: ["N"], prep: null };
  return { cases: null, prep: null };
}

function learnerCells(word: string): { case: Case; gender: GenderNum }[] {
  const c = CONTRACTIONS[word];
  if (c) {
    const cs: Case = c.article === "das" ? "A" : "D";
    return detCells(c.article).filter((cell) => cell.case === cs);
  }
  return detCells(word);
}

function dativeVerb(x: Expected, s: number): string | null {
  for (let k = 0; k < x.sentence.length; k++) {
    if (x.clauseOf[k] !== x.clauseOf[s]) continue;
    const t = x.sentence[k] as Token;
    const w = t.lower.replace(/^ge/, "");
    if (DATIVE_VERB_STEMS.some((st) => !st.includes(" ") && (t.lower.startsWith(st) || w.startsWith(st))))
      return t.norm;
  }
  return null;
}

async function refineArticle(
  f: Finding,
  x: Expected,
  s: number,
  learner: string,
  task: TaskInfo,
  lex: Lexicon,
  cache: Cache,
): Promise<Finding | null> {
  const e = x.sentence[s] as Token;
  const lw = learner.toLowerCase();
  const noun = await nounAfter(x, s, lex, cache);
  if (!noun) return null;
  const nounCells = noun.cells;
  const eWord = e.lower in CONTRACTIONS ? (CONTRACTIONS[e.lower]?.article ?? e.lower) : e.lower;
  const lWord = lw;
  const eCells = (e.lower in CONTRACTIONS ? learnerCells(e.lower) : detCells(eWord)).filter((c) =>
    nounCells.has(c.gender),
  );
  const ctx = contextCases(x, s, e.lower);
  let expCases = new Set<Case>(eCells.map((c) => c.case));
  if (ctx.cases) {
    const both = [...expCases].filter((c) => ctx.cases?.includes(c));
    if (both.length) expCases = new Set(both);
  }
  if (task.voc) expCases = new Set<Case>(["N"]);
  // "der" can be Dativ or Genitiv: Genitiv needs a trigger (preposition, or a noun it belongs to)
  const prevTok = x.sentence[s - 1];
  const afterNoun =
    !!prevTok && x.clauseOf[s - 1] === x.clauseOf[s] && isCapitalised(prevTok.norm) && !prevTok.sentenceStart;
  if (expCases.has("G") && expCases.size > 1 && !ctx.cases?.includes("G") && !afterNoun) expCases.delete("G");
  const lc = learnerCells(lWord);
  if (!lc.length || !expCases.size) return null;
  const gender = noun.entry.gender as "m" | "f" | "n";
  const genderParams = {
    noun: noun.entry.lemma,
    gender: GENDER_NAMES[gender],
    article: GENDER_ARTICLE[gender],
  };
  const genusCand = lc.some((c) => expCases.has(c.case) && !nounCells.has(c.gender));
  const kasusCand = lc.some((c) => nounCells.has(c.gender) && !expCases.has(c.case));
  const fitsNoun = lc.some((c) => nounCells.has(c.gender));
  const onlyNom = expCases.size === 1 && expCases.has("N");
  const genus = (genusCand && (!kasusCand || onlyNom)) || (!genusCand && !kasusCand && !fitsNoun);
  if (genus)
    return retag(f, "GENUS", nounCells.has("p") && !nounCells.has(gender) ? "suggestion" : "default", genderParams);
  if (!kasusCand) return null;
  const want = [...expCases];
  const caseName = want.length === 1 ? CASE_NAMES[want[0] as Case] : undefined;
  if (expCases.has("G") || lc.every((c) => c.case === "G")) {
    return retag(f, "KASUS.GENITIV", ctx.prep ? "reason" : "default", {
      reason: ctx.prep ?? undefined,
      case: "Genitiv",
    });
  }
  if (ctx.prep) return retag(f, "KASUS.PRAEPOSITION", "default", { prep: ctx.prep, case: caseName });
  const dv = want.length === 1 && want[0] === "D" ? dativeVerb(x, s) : null;
  if (dv) return retag(f, "REKTION", "default", { reason: dv, case: "Dativ" });
  return retag(f, "KASUS.AKK_DAT", caseName ? "case" : "default", { case: caseName });
}

async function adjectiveReason(
  f: Finding,
  x: Expected,
  s: number,
  lex: Lexicon,
  cache: Cache,
): Promise<Finding | null> {
  // determiner before the adjective (skipping other adjectives)
  let d = s - 1;
  while (
    d >= 0 &&
    x.clauseOf[d] === x.clauseOf[s] &&
    !isCapitalised(x.sentence[d]?.norm ?? "") &&
    !detCells(x.sentence[d]?.lower ?? "").length
  ) {
    if (isPrep(x.sentence[d]?.lower ?? "")) break;
    d--;
  }
  const detTok = d >= 0 && x.clauseOf[d] === x.clauseOf[s] ? x.sentence[d] : undefined;
  const det = detTok && detCells(detTok.lower).length ? detTok.lower : null;
  const noun = await nounAfter(x, s, lex, cache);
  if (!noun) return null;
  const cellsOfDet = det ? detCells(det).filter((c) => noun.cells.has(c.gender)) : [];
  const ctx = contextCases(x, det ? d : s, det ?? "");
  const cell =
    cellsOfDet.find((c) => !ctx.cases || ctx.cases.includes(c.case)) ??
    cellsOfDet[0] ??
    (ctx.cases?.[0] ? { case: ctx.cases[0], gender: [...noun.cells][0] as GenderNum } : null);
  if (!cell) return null;
  const end = adjectiveEnding(det ? detFamily(det) : null, cell.case, cell.gender);
  const reason = det ? `nach „${detTok?.norm}“: -${end.ending}` : `ohne Artikel: -${end.ending}`;
  return { ...f, variant: "reason", params: { ...f.params, reason } };
}

async function nounReason(f: Finding, e: Token, learner: string, lex: Lexicon, cache: Cache): Promise<Finding | null> {
  const entry = (await lookup(lex, cache, e.norm)).find((en) => en.pos === "noun");
  if (!entry) return null;
  const form = e.lower;
  const l = learner.toLowerCase();
  const lemma = entry.lemma.toLowerCase();
  const pl = entry.plural?.toLowerCase();
  const gen = entry.genitive?.toLowerCase();
  let reason: string | undefined;
  if (pl && form === `${pl}n` && l === pl) reason = "Dativ Plural: + n";
  else if (gen?.endsWith("n") && !lemma.endsWith("n") && form === gen && l === lemma) reason = "n-Deklination";
  else if (gen && form === gen && /s$/.test(gen) && l === lemma) reason = "Genitiv: + s";
  else if (pl && form === pl && l !== pl) reason = "Plural";
  else if (pl && l === pl && form === lemma) reason = "Singular";
  return reason ? { ...f, variant: "reason", params: { ...f.params, reason } } : null;
}

// ---------------------------------------------------------------- words and verbs

const sameLemmaEntries = (a: LexEntry[], b: LexEntry[]) =>
  a.some((x) => b.some((y) => x.lemma === y.lemma && x.pos === y.pos));

function verbFormTag(entry: LexEntry, expected: string): ErrorTag {
  const v = entry.verb;
  if (!v) return "VERB.KONJUGATION";
  const pre = v.preterite.split(" ")[0]?.toLowerCase() ?? "";
  if (expected === v.participle.toLowerCase()) return "VERB.PARTIZIP";
  if (expected.startsWith(pre) && pre.length >= 2) return "VERB.TEMPUS";
  return "VERB.KONJUGATION";
}

async function realWord(f: Finding, e: Token, learner: string, lex: Lexicon, cache: Cache): Promise<Finding | null> {
  const le = await lookup(lex, cache, learner);
  if (!le.length) return null;
  const ee = await lookup(lex, cache, e.norm);
  if (!ee.length) return null;
  if (sameLemmaEntries(ee, le)) {
    const en = ee.find((x) => le.some((y) => y.lemma === x.lemma)) as LexEntry;
    if (en.pos === "noun") return retag(f, "ENDUNG.NOMEN", "default");
    if (en.pos === "verb") return retag(f, verbFormTag(en, e.lower), "default");
    return null;
  }
  // a real word of the same kind, not a slip of the finger
  const pos = new Set(ee.map((x) => x.pos));
  if (le.some((x) => pos.has(x.pos))) return retag(f, "WORTWAHL", "default");
  return null;
}

async function umlautGrammar(
  f: Finding,
  e: Token,
  learner: string,
  lex: Lexicon,
  cache: Cache,
): Promise<Finding | null> {
  const ee = await lookup(lex, cache, e.norm);
  for (const en of ee) {
    const lemma = en.lemma.toLowerCase();
    if (en.pos === "noun" && en.plural) {
      const pl = en.plural.toLowerCase();
      if (
        (e.lower === pl || e.lower === `${pl}n`) &&
        /[äöü]/.test(pl) &&
        !/[äöü]/.test(lemma) &&
        fold(pl).startsWith(fold(lemma).slice(0, 2))
      ) {
        return retag(f, "ENDUNG.NOMEN", "plural");
      }
    }
    if (en.pos === "verb" && /[äöü]/.test(e.lower) && !/[äöü]/.test(lemma))
      return retag(f, "VERB.KONJUGATION", "default");
  }
  const le = await lookup(lex, cache, learner);
  if (le.length && ee.length && !sameLemmaEntries(ee, le) && le.some((x) => ee.some((y) => y.pos === x.pos))) {
    return retag(f, "WORTWAHL", "default");
  }
  return null;
}

async function sameLemma(f: Finding, e: Token, learner: string, lex: Lexicon, cache: Cache): Promise<Finding | null> {
  const ee = await lookup(lex, cache, e.norm);
  const le = await lookup(lex, cache, learner);
  if (!ee.length || !le.length || !sameLemmaEntries(ee, le)) return null;
  const en = ee.find((x) => le.some((y) => y.lemma === x.lemma)) as LexEntry;
  if (en.pos === "noun") return retag(f, "ENDUNG.NOMEN", "default");
  if (en.pos === "verb") {
    const tag = verbFormTag(en, e.lower);
    return retag(f, tag, tag === "VERB.TEMPUS" ? "strong-verb" : "lemma", { reason: en.lemma });
  }
  return null;
}

async function auxReason(f: Finding, x: Expected, s: number, lex: Lexicon, cache: Cache): Promise<Finding | null> {
  for (let k = 0; k < x.sentence.length; k++) {
    if (k === s || x.clauseOf[k] !== x.clauseOf[s]) continue;
    const t = x.sentence[k] as Token;
    const en = (await lookup(lex, cache, t.norm)).find((y) => y.verb && y.verb.participle.toLowerCase() === t.lower);
    if (en?.verb) {
      const aux = en.verb.aux === "both" ? undefined : en.verb.aux;
      if (aux) return { ...f, variant: "verb", params: { ...f.params, reason: en.lemma, word: aux } };
    }
  }
  return null;
}

async function verbReason(f: Finding, e: Token, lex: Lexicon, cache: Cache): Promise<Finding | null> {
  const en = (await lookup(lex, cache, e.norm)).find((y) => y.pos === "verb" && y.verb);
  if (!en?.verb) return null;
  if (f.tag === "VERB.PARTIZIP" && f.variant === "default" && en.verb.participle.toLowerCase() === e.lower) {
    return { ...f, variant: "lemma", params: { ...f.params, reason: en.lemma } };
  }
  if (f.tag === "VERB.TEMPUS" && f.variant === "strong")
    return { ...f, variant: "strong-verb", params: { ...f.params, reason: en.lemma } };
  return null;
}
