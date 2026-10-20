// German-aware classification of one expected word against the learner's word (WS-03 task 3.3).
// Classifiers run in a fixed order: case, number words, Swiss spelling, real-word confusions, umlaut/ß,
// auxiliary and modal paradigms, function-word classes, lemma rules, participle rules, typo, ending change
// on the same stem, fixed expressions, and finally "wrong word".

import type { ErrorTag, Severity } from "@dt/core";
import { damerauLevenshtein, describeEdit } from "./distance.js";
import {
  RELATIVE_ONLY,
  hasInfinitiveShape,
  hasParticipleShape,
  inAttributivePosition,
  isAdverb,
  isClosedClass,
  isConnector,
  isDet,
  isKeinForm,
  isNegation,
  isPrep,
  isPresentParticipleAdj,
  isPron,
  isQuestionWord,
  isSeparableParticle,
  isVerbLemma,
  prepBase,
  pronAdvPrep,
} from "./german/classes.js";
import { CASE_NAMES, detFamily } from "./german/kasus.js";
import {
  AUXILIARIES,
  PERSON_OF_PRONOUN,
  type Person,
  type Reading,
  isFiniteParadigmForm,
  isSubjunctiveOnly,
  paradigmReadings,
} from "./german/paradigms.js";
import { comparePronouns, pronounCases } from "./german/pronouns.js";
import {
  COLLOCATIONS,
  CONFUSIONS,
  CONTRACTIONS,
  DATIVE_VERB_STEMS,
  GRAMMATICAL_UMLAUT_WORDS,
  NUMBER_WORDS,
  SEPARABLE_PARTICLES,
  UMLAUT_COMPARATIVE_STEMS,
  UMLAUT_VERB_STEMS,
  WISH_PARTICLES,
} from "./german/words.js";
import { type Token, isCapitalised } from "./normalise.js";
import { DEFAULT_SEVERITY, type MessageParams } from "./taxonomy.js";
import type { Expected, Finding, TaskInfo } from "./types.js";

export type PairOutcome =
  | { kind: "same" }
  | { kind: "equivalent"; note: string; confidence: number }
  | { kind: "errors"; findings: Finding[] };

export interface PairInput {
  /** Expected sentence index of the expected word. */
  s: number;
  e: Token;
  l: Token;
  x: Expected;
  task: TaskInfo;
  /** The expected word is the first word of the answer. */
  firstOfAnswer: boolean;
}

// ---------------------------------------------------------------- endings per word class

const NOUN_END = new Set(["", "e", "en", "n", "er", "ern", "s", "es", "nen", "se", "sen", "ns", "ens"]);
const ADJ_BASE = ["", "e", "en", "em", "er", "es"];
const ADJ_END = new Set([
  ...ADJ_BASE,
  ...ADJ_BASE.map((x) => `er${x}`),
  ...ADJ_BASE.map((x) => `st${x}`),
  ...ADJ_BASE.map((x) => `est${x}`),
  "d",
  "de",
  "den",
  "dem",
  "der",
  "des",
]);
const VERB_END = new Set([
  "",
  "e",
  "s",
  "st",
  "est",
  "t",
  "et",
  "en",
  "n",
  "te",
  "test",
  "ten",
  "tet",
  "ete",
  "etest",
  "eten",
  "etet",
]);
const ANY_END = new Set([...VERB_END, ...ADJ_END, ...NOUN_END]);
const PAST = /^(?:e?te|e?tet|e?test|e?ten)$/;

export type WordClass = "noun" | "adj" | "verb" | "participle" | "any";

function inflectionSplit(e: string, l: string, endings: Set<string>): { stem: string; ee: string; le: string } | null {
  const E = [...e];
  const L = [...l];
  let lcp = 0;
  while (lcp < E.length && lcp < L.length && E[lcp] === L[lcp]) lcp++;
  for (let s = lcp; s >= 2 && lcp - s <= 3; s--) {
    const ee = E.slice(s).join("");
    const le = L.slice(s).join("");
    if (ee !== le && endings.has(ee) && endings.has(le)) return { stem: E.slice(0, s).join(""), ee, le };
  }
  return null;
}

// ---------------------------------------------------------------- helpers

const sentTok = (x: Expected, i: number): Token | undefined => x.sentence[i];

function finding(
  tag: ErrorTag,
  variant: string,
  l: Token,
  confidence: number,
  params: MessageParams,
  s: number[],
  severity?: Severity,
): Finding {
  return {
    tag,
    severity: severity ?? DEFAULT_SEVERITY[tag],
    variant,
    params,
    start: l.start,
    end: l.end,
    suggestion: params.suggestion,
    confidence,
    kind: "pair",
    exp: s,
  };
}

/** Is the capital letter of a sentence-initial expected word intrinsic (noun, name, "Sie")? */
function intrinsicUpper(e: Token, next: Token | undefined, task: TaskInfo): boolean {
  if (!isCapitalised(e.norm)) return false;
  if (!e.sentenceStart) return true;
  if (task.voc) return !isClosedClass(e.lower);
  if (task.lemmaHint && isCapitalised(task.lemmaHint)) return true;
  if (isClosedClass(e.lower) || isFiniteParadigmForm(e.lower)) return false;
  if (next && (isPron(next.lower) || next.lower === "es")) return false; // verb first: "Kommst du"
  return task.mode !== "exact";
}

/** Suggestion text with the capitalisation the word needs at the learner's position. */
export function suggestionFor(e: Token, l: Token, next: Token | undefined, task: TaskInfo): string {
  const w = e.norm;
  if (task.mode === "exact" && task.gapMidSentence) return w;
  if (l.sentenceStart) return w.charAt(0).toUpperCase() + w.slice(1);
  if (e.sentenceStart && !intrinsicUpper(e, next, task)) return w.charAt(0).toLowerCase() + w.slice(1);
  return w;
}

function caseFinding(p: PairInput, next: Token | undefined): Finding | null {
  const { e, l, task } = p;
  if (task.mode === "tiles") return null;
  const eUp = isCapitalised(e.norm);
  const lUp = isCapitalised(l.norm);
  if (eUp === lUp) return null;
  const sugg = suggestionFor(e, l, next, task);
  if (sugg === l.norm) return null;
  if (!lUp) {
    // learner wrote lower case
    const learnerStart = l.sentenceStart;
    if (learnerStart && task.mode === "dictation") {
      return finding("GROSS_KLEIN", "sentence", l, 0.9, { suggestion: sugg }, [p.s]);
    }
    const noun =
      intrinsicUpper(e, next, task) &&
      (task.mode !== "exact" ||
        !p.firstOfAnswer ||
        task.gapMidSentence ||
        task.voc ||
        isCapitalised(task.lemmaHint ?? ""));
    if (!noun) return null;
    if (
      learnerStart &&
      task.mode !== "dictation" &&
      !(task.mode === "exact" && (task.gapMidSentence || task.voc || isCapitalised(task.lemmaHint ?? "")))
    ) {
      return null;
    }
    return finding("GROSS_KLEIN", "upper", l, 0.9, { suggestion: sugg }, [p.s]);
  }
  // learner wrote upper case where lower case is needed
  if (l.sentenceStart) return null;
  return finding("GROSS_KLEIN", "lower", l, 0.9, { suggestion: sugg }, [p.s]);
}

const eqKey = (w: string) => NUMBER_WORDS[w] ?? w;

// ---------------------------------------------------------------- umlaut and ß

interface Ortho {
  umlautDrop: boolean;
  umlautAdd: boolean;
  translit: boolean;
  eszett: boolean;
  eszettOld: boolean;
}

/** Do the words differ only in umlauts, their transliteration (ue) and ß/ss/s? */
export function orthoDiff(e: string, l: string): Ortho | null {
  const E = [...e];
  const L = [...l];
  const memo = new Map<string, Ortho | null>();
  const UML: Record<string, string> = { ä: "a", ö: "o", ü: "u" };
  const go = (i: number, j: number): Ortho | null => {
    const key = `${i},${j}`;
    if (memo.has(key)) return memo.get(key) ?? null;
    let res: Ortho | null = null;
    const none: Ortho = { umlautDrop: false, umlautAdd: false, translit: false, eszett: false, eszettOld: false };
    if (i === E.length && j === L.length) res = none;
    else {
      const ce = E[i];
      const cl = L[j];
      const tries: [number, number, Partial<Ortho>][] = [];
      if (ce !== undefined && cl !== undefined && ce === cl) tries.push([1, 1, {}]);
      if (ce !== undefined && UML[ce] !== undefined) {
        if (cl === UML[ce]) {
          tries.push([1, 1, { umlautDrop: true }]);
          if (L[j + 1] === "e") tries.push([1, 2, { translit: true }]);
        }
      }
      if (cl !== undefined && UML[cl] !== undefined && ce === UML[cl]) tries.push([1, 1, { umlautAdd: true }]);
      if (ce === "ß") {
        if (cl === "s" && L[j + 1] === "s") tries.push([1, 2, { eszett: true }]);
        if (cl === "s") tries.push([1, 1, { eszett: true }]);
      }
      if (ce === "s" && E[i + 1] === "s" && cl === "ß") tries.push([2, 1, { eszettOld: true }]);
      for (const [di, dj, flag] of tries) {
        const rest = go(i + di, j + dj);
        if (rest) {
          res = { ...rest };
          for (const [k, v] of Object.entries(flag)) if (v) res[k as keyof Ortho] = true;
          break;
        }
      }
    }
    memo.set(key, res);
    return res;
  };
  if (e === l) return null;
  const r = go(0, 0);
  if (!r) return null;
  return Object.values(r).some(Boolean) ? r : null;
}

/** Tag for a missing or added umlaut when the other form is real grammar (wurde/würde, Mutter/Mütter …). */
function grammaticalUmlaut(e: string, l: string, subj: Person[] | null, task: TaskInfo): ErrorTag | null {
  if (paradigmReadings(e).length && paradigmReadings(l).length) return paradigmTag(e, l, subj, task)?.tag ?? null;
  const listed = GRAMMATICAL_UMLAUT_WORDS[e] ?? GRAMMATICAL_UMLAUT_WORDS[l];
  if (listed) return listed;
  const um = /[äöü]/.test(e) ? e : l;
  if (UMLAUT_VERB_STEMS.some((s) => um.startsWith(s))) return "VERB.KONJUGATION";
  if (UMLAUT_COMPARATIVE_STEMS.some((s) => um.startsWith(s))) return "ENDUNG.ADJEKTIV";
  if (/[^s](?:te|test|ten|tet)$|(?:de|dest|den|det)$/.test(um) && !isCapitalised(um)) return "VERB.KONJUNKTIV";
  return null;
}

// ---------------------------------------------------------------- paradigms

function subjectPersons(p: PairInput): Person[] | null {
  for (const d of [-1, 1, -2]) {
    const t = sentTok(p.x, p.s + d);
    if (!t || p.x.clauseOf[p.s + d] !== p.x.clauseOf[p.s]) continue;
    const pers = PERSON_OF_PRONOUN[t.lower];
    if (pers) return t.norm === "Sie" && !t.sentenceStart ? ["3pl"] : pers;
  }
  return null;
}

function moodOfTarget(task: TaskInfo): "k1" | "k2" | null {
  if (/konjunktiv\s*i(?!i)\b|konjunktiv 1/i.test(task.target)) return "k1";
  if (/konjunktiv\s*(ii|2)|irreal|wunsch/i.test(task.target)) return "k2";
  return null;
}

/** Compares two forms of sein/haben/werden/modals/wissen. */
export function paradigmTag(
  e: string,
  l: string,
  subj: Person[] | null,
  task: TaskInfo,
): { tag: ErrorTag; variant: string } | null {
  let re = paradigmReadings(e);
  let rl = paradigmReadings(l);
  if (!re.length || !rl.length) return null;
  if (subj) {
    const fe = re.filter((r) => r.person === null || subj.includes(r.person));
    const fl = rl.filter((r) => r.person === null || subj.includes(r.person));
    if (fe.length) re = fe;
    if (fl.length) rl = fl;
  }
  const lemE = new Set(re.map((r) => r.lemma));
  const common = rl.filter((r) => lemE.has(r.lemma));
  if (!common.length) {
    const a = new Set([...lemE]);
    const b = new Set(rl.map((r) => r.lemma));
    const auxE = [...a].find((x) => AUXILIARIES.has(x));
    const auxL = [...b].find((x) => AUXILIARIES.has(x));
    if (auxE && auxL) {
      const pair = new Set([auxE, auxL]);
      if (pair.has("werden") && pair.has("sein")) return { tag: "VERB.PASSIV", variant: "default" };
      return { tag: "VERB.HILFSVERB", variant: "default" };
    }
    return { tag: "WORTWAHL", variant: "default" };
  }
  if ((e === "worden" && l === "geworden") || (e === "geworden" && l === "worden"))
    return { tag: "VERB.PASSIV", variant: "worden" };
  if (e === "worden" || l === "worden") return { tag: "VERB.PASSIV", variant: "default" };
  const isK = (r: Reading) => r.mood === "k1" || r.mood === "k2";
  const eK = re.filter(isK);
  const targetMood = moodOfTarget(task);
  const ePart = re.some((r) => r.mood === "part");
  const lPart = rl.some((r) => r.mood === "part");
  if (ePart !== lPart) return { tag: "VERB.PARTIZIP", variant: ePart ? "default" : "form" };
  // same person, different tense (indicative) or mood
  for (const a of re) {
    for (const b of rl) {
      if (a.lemma !== b.lemma || a.person === null || a.person !== b.person) continue;
      if (a.mood === "ind" && b.mood === "ind" && a.tense !== b.tense)
        return { tag: "VERB.TEMPUS", variant: "default" };
    }
  }
  for (const a of re) {
    for (const b of rl) {
      if (a.lemma !== b.lemma || a.person === null || a.person !== b.person) continue;
      if (a.mood !== b.mood && (isK(a) || isK(b))) {
        const v = isK(a) ? a.mood : "indicative";
        return { tag: "VERB.KONJUNKTIV", variant: v };
      }
    }
  }
  const eOnlyK = re.length > 0 && re.every(isK);
  const lHasSameK = rl.some((r) => isK(r) && eK.some((x) => x.mood === r.mood));
  if ((eOnlyK || targetMood) && !lHasSameK && (eK.length || targetMood)) {
    return { tag: "VERB.KONJUNKTIV", variant: eK[0]?.mood ?? targetMood ?? "default" };
  }
  return { tag: "VERB.KONJUGATION", variant: re.some((r) => r.mood === "inf") ? "default" : "default" };
}

// ---------------------------------------------------------------- lemma

interface LemmaInfo {
  lemma: string;
  noun: boolean;
  verb: boolean;
  det: boolean;
  adj: boolean;
  particle: string;
  core: string;
  stem: string;
  coreStem: string;
}

export function lemmaInfo(hint: string | undefined): LemmaInfo | null {
  if (!hint) return null;
  const raw = hint.trim();
  if (!raw || /\s/.test(raw)) return null;
  const lemma = raw.toLowerCase();
  const noun = isCapitalised(raw);
  const det = !noun && (isDet(lemma) || lemma === "der");
  const verb = !noun && !det && (isVerbLemma(raw) || paradigmReadings(lemma).some((r) => r.mood === "inf"));
  const adj = !noun && !det && !verb && !isClosedClass(lemma);
  let particle = "";
  let core = lemma;
  if (verb) {
    const p = [...SEPARABLE_PARTICLES]
      .filter((x) => lemma.startsWith(x) && lemma.length - x.length >= 4)
      .sort((a, b) => b.length - a.length)[0];
    if (p) {
      particle = p;
      core = lemma.slice(p.length);
    }
  }
  const stemOf = (w: string) => (w.endsWith("en") ? w.slice(0, -2) : w.endsWith("n") ? w.slice(0, -1) : w);
  return { lemma, noun, verb, det, adj, particle, core, stem: stemOf(lemma), coreStem: stemOf(core) };
}

// ---------------------------------------------------------------- main classifier

export function wordClassOf(p: PairInput, lemma: LemmaInfo | null): WordClass {
  const { e, x, s, task } = p;
  const next = sentTok(x, s + 1);
  const hasAux = x.clauseHasAux[s] ?? false;
  if (isCapitalised(e.norm) && (!e.sentenceStart || lemma?.noun || task.voc) && !isClosedClass(e.lower)) return "noun";
  if (lemma?.noun) return "noun";
  if (inAttributivePosition(e, next) || (lemma?.adj && !hasInfinitiveShape(e.lower))) return "adj";
  if (isPresentParticipleAdj(e.lower) && next && isCapitalised(next.norm)) return "adj";
  if (hasParticipleShape(e.lower) && (hasAux || lemma?.verb) && !(lemma && e.lower === lemma.lemma))
    return "participle";
  if (lemma?.verb || paradigmReadings(e.lower).length) return "verb";
  const prev = sentTok(x, s - 1);
  if ((prev && isPron(prev.lower)) || (next && isPron(next.lower))) return "verb";
  if (lemma?.adj) return "adj";
  return "any";
}

const endingsOf = (c: WordClass): Set<string> =>
  c === "noun" ? NOUN_END : c === "adj" ? ADJ_END : c === "verb" || c === "participle" ? VERB_END : ANY_END;

function relativeSlot(x: Expected, s: number): boolean {
  const e = sentTok(x, s);
  if (!e) return false;
  const w = e.lower;
  const relWord = isDet(w) || RELATIVE_ONLY.has(w) || /^welch(e|er|es|en|em)$/.test(w) || w === "was" || w === "wer";
  if (!relWord) return false;
  const next = sentTok(x, s + 1);
  if (isDet(w) && next && isCapitalised(next.norm) && !RELATIVE_ONLY.has(w)) return false;
  if (x.boundaries.get(s - 1) === ",") return true;
  const prev = sentTok(x, s - 1);
  return !!prev && isPrep(prev.lower) && x.boundaries.get(s - 2) === ",";
}

function prepBefore(x: Expected, s: number): string | null {
  for (let k = s - 1; k >= Math.max(0, s - 3); k--) {
    const t = sentTok(x, k);
    if (!t || x.boundaries.has(k)) return null;
    if (isPrep(t.lower)) return t.lower;
    if (!(isDet(t.lower) || (!isClosedClass(t.lower) && !isCapitalised(t.norm)))) return null;
  }
  return null;
}

function dativeVerbIn(x: Expected, s: number): string | null {
  const clause = x.clauseOf[s];
  for (let k = 0; k < x.sentence.length; k++) {
    if (x.clauseOf[k] !== clause) continue;
    const t = sentTok(x, k);
    if (!t || t.kind !== "word") continue;
    const w = t.lower.replace(/^ge/, "");
    if (DATIVE_VERB_STEMS.some((st) => !st.includes(" ") && (t.lower.startsWith(st) || w.startsWith(st))))
      return t.norm;
  }
  return null;
}

function collocationFinding(p: PairInput): Finding | null {
  const e = p.e.lower;
  const words = p.x.sentence.map((t) => t.lower);
  for (const [noun, verbs] of Object.entries(COLLOCATIONS)) {
    if (e === noun && words.some((w) => verbs.includes(w))) {
      const verb = p.x.sentence.find((t) => verbs.includes(t.lower));
      return finding("KOLLOKATION", "default", p.l, 0.75, { suggestion: `${p.e.norm} ${verb?.norm ?? ""}`.trim() }, [
        p.s,
      ]);
    }
    if (verbs.includes(e) && words.includes(noun)) {
      const n = p.x.sentence.find((t) => t.lower === noun);
      return finding("KOLLOKATION", "default", p.l, 0.75, { suggestion: `${n?.norm ?? noun} ${p.e.norm}` }, [p.s]);
    }
  }
  return null;
}

function typoOk(e: string, l: string, cls: WordClass): boolean {
  if (isClosedClass(l) || isFiniteParadigmForm(l)) return false;
  const len = [...e].length;
  const d = damerauLevenshtein(e, l);
  const ed = describeEdit(e, l);
  if (!ed) return false;
  if (d === 1) {
    if (ed.doubling) return true;
    const inflection = inflectionSplit(e, l, endingsOf(cls)) !== null;
    if (ed.kind === "transposition") return !inflection;
    if (ed.pos < len - 3) return !inflection || ed.pos < len - 5;
    return !inflection;
  }
  if (d === 2 && len >= 9) {
    const tail = len - ed.pos - Math.max(ed.span, 1);
    return ed.pos >= 1 && tail >= 3 && inflectionSplit(e, l, endingsOf(cls)) === null;
  }
  return false;
}

/** Classifies the learner's word against the expected word. */
export function classifyPair(p: PairInput): PairOutcome {
  const { e, l, task, x, s } = p;
  const next = sentTok(x, s + 1);
  if (e.norm === l.norm) return { kind: "same" };
  const sugg = suggestionFor(e, l, next, task);
  const base: MessageParams = { suggestion: sugg, learner: l.norm };
  const mk = (tag: ErrorTag, variant: string, conf: number, extra: MessageParams = {}, severity?: Severity) =>
    finding(tag, variant, l, conf, { ...base, ...extra }, [s], severity);
  const errs = (...f: (Finding | null)[]): PairOutcome => {
    const list = f.filter((v): v is Finding => v !== null);
    return list.length ? { kind: "errors", findings: list } : { kind: "same" };
  };

  if (e.lower === l.lower) return errs(caseFinding(p, next));
  const ek = e.lower;
  const lk = l.lower;
  if (eqKey(ek) === eqKey(lk)) return { kind: "equivalent", note: "number", confidence: 0.9 };
  if (task.swiss && ek.replace(/ß/g, "ss") === lk.replace(/ß/g, "ss")) return errs(caseFinding(p, next));
  if (task.mode === "rewrite" && WISH_PARTICLES.has(ek) && WISH_PARTICLES.has(lk)) {
    return { kind: "equivalent", note: "particle", confidence: 0.75 };
  }

  const conf = CONFUSIONS[ek]?.[lk];
  if (conf) return errs(mk(conf.tag, conf.variant, 0.9));

  const ortho = orthoDiff(ek, lk);
  if (ortho) {
    const caseErr = caseFinding(p, next);
    if (ortho.umlautDrop || ortho.umlautAdd) {
      const g = grammaticalUmlaut(ek, lk, subjectPersons(p), task);
      if (g) return errs(mk(g, g === "VERB.KONJUNKTIV" ? (moodOfTarget(task) ?? "k2") : "default", 0.85), caseErr);
      return errs(mk("RECHTSCHREIBUNG", "umlaut", 0.85), caseErr);
    }
    if (ortho.translit) return errs(mk("RECHTSCHREIBUNG", "translit", 0.9), caseErr);
    return errs(mk("RECHTSCHREIBUNG", ortho.eszettOld ? "eszett-old" : "eszett", 0.9), caseErr);
  }

  const pt = paradigmTag(ek, lk, subjectPersons(p), task);
  if (pt) return errs(mk(pt.tag, pt.variant, 0.9));

  // ---- function words
  if (relativeSlot(x, s) && (isDet(lk) || RELATIVE_ONLY.has(lk) || /^(welch|was|wer|wo|dass|wessen)/.test(lk))) {
    return errs(mk("PRONOMEN", "relative", 0.9));
  }
  const detNext =
    next && (isCapitalised(next.norm) || (!isClosedClass(next.lower) && !isFiniteParadigmForm(next.lower)));
  if (isDet(ek) && isDet(lk) && (detNext || !(isPron(ek) && isPron(lk)))) {
    const fe = detFamily(ek);
    const fl = detFamily(lk);
    if ((fe === "kein") !== (fl === "kein")) return errs(mk("NEGATION", fe === "kein" ? "kein" : "default", 0.9));
    if (fe === fl) {
      if (task.voc && next && isCapitalised(next.norm)) return errs(mk("GENUS", "suggestion", 0.9));
      return errs(mk("ENDUNG.ARTIKEL", "default", 0.9));
    }
    return errs(mk("ENDUNG.ARTIKEL", "type", 0.85));
  }
  if (isPron(ek) && isPron(lk)) {
    const rel = comparePronouns(ek, lk);
    if (rel === "reflexive") return errs(mk("VERB.REFLEXIV", "default", 0.9));
    if (rel === "person") return errs(mk("PRONOMEN", "default", 0.9));
    const cases = pronounCases(ek);
    const caseName = cases.length === 1 ? CASE_NAMES[cases[0] as "N"] : undefined;
    const prep = prepBefore(x, s);
    if (prep) return errs(mk("KASUS.PRAEPOSITION", "prep", 0.9, { prep, case: caseName }));
    const dv = cases.includes("D") && cases.length === 1 ? dativeVerbIn(x, s) : null;
    if (dv) return errs(mk("REKTION", "default", 0.9, { reason: dv, case: "Dativ" }));
    return errs(mk("KASUS.AKK_DAT", caseName ? "case" : "default", 0.9, { case: caseName }));
  }
  if (isPrep(ek) && isPrep(lk)) {
    const be = prepBase(ek);
    const bl = prepBase(lk);
    if (be === bl && ek in CONTRACTIONS && lk in CONTRACTIONS) return errs(mk("ENDUNG.ARTIKEL", "default", 0.85));
    return errs(mk("PRAEPOSITION", "default", 0.9));
  }
  const pae = pronAdvPrep(ek);
  const pal = pronAdvPrep(lk);
  if (pae && pal && pae !== pal) return errs(mk("PRAEPOSITION", "default", 0.9));
  if ((isNegation(ek) && isKeinForm(lk)) || (isKeinForm(ek) && isNegation(lk)) || (isNegation(ek) && isNegation(lk))) {
    return errs(mk("NEGATION", isKeinForm(ek) ? "kein" : ek === "nicht" ? "nicht" : "default", 0.9));
  }
  if (isConnector(ek) && isConnector(lk)) return errs(mk("KONNEKTOR", "default", 0.9));
  if (isQuestionWord(ek) && isQuestionWord(lk)) return errs(mk("WORTWAHL", "default", 0.85));
  if (isClosedClass(ek) && isClosedClass(lk) && !isAdverb(ek)) {
    if (isPrep(ek)) return errs(mk("PRAEPOSITION", "default", 0.85));
    if (isConnector(ek)) return errs(mk("KONNEKTOR", "default", 0.85));
    if (isPron(ek)) return errs(mk("PRONOMEN", "default", 0.85));
    if (isDet(ek)) return errs(mk("ENDUNG.ARTIKEL", "type", 0.8));
  }

  // ---- lemma rules
  const lemma = lemmaInfo(task.lemmaHint);
  const cls = wordClassOf(p, lemma);
  const hasAux = x.clauseHasAux[s] ?? false;
  const eParticiple = cls === "adj" && hasParticipleShape(ek.replace(/(e|en|em|er|es)$/, ""));
  const ePart = cls === "participle" || (hasParticipleShape(ek) && hasAux);
  if (lemma && (answerIsSingle(x) || lemma.verb) && !(cls === "noun" && !lemma.noun)) {
    const isLemma = lk === lemma.lemma || (lemma.verb && lk === lemma.core);
    if (isLemma && ek !== lk) {
      if (lemma.noun) return errs(mk("ENDUNG.NOMEN", "default", 0.85));
      if (lemma.det) return errs(mk("ENDUNG.ARTIKEL", "default", 0.85));
      if (lemma.verb) {
        if (ePart) return errs(mk("VERB.PARTIZIP", "default", 0.85));
        if (isSubjunctiveOnly(ek, "k2") || isSubjunctiveOnly(ek, "k1"))
          return errs(mk("VERB.KONJUNKTIV", "default", 0.85));
        return errs(mk("VERB.KONJUGATION", "infinitive", 0.85));
      }
      return errs(
        mk(
          "ENDUNG.ADJEKTIV",
          UMLAUT_COMPARATIVE_STEMS.some((st) => ek.startsWith(st)) ? "comparative" : "default",
          0.85,
        ),
      );
    }
    if (lemma.verb) {
      const ge = [`ge${lemma.lemma}`, `ge${lemma.stem}t`, `ge${lemma.stem}et`, `ge${lemma.stem}en`];
      if (lemma.particle) ge.push(`${lemma.particle}ge${lemma.coreStem}t`, `${lemma.particle}ge${lemma.coreStem}en`);
      if (ge.includes(lk) && (ePart || eParticiple)) return errs(mk("VERB.PARTIZIP", "default", 0.85));
      const weak = ["te", "test", "ten", "tet", "ete", "eten"].map((x2) => lemma.stem + x2);
      if (weak.includes(lk) && !ePart) return errs(mk("VERB.TEMPUS", "strong", 0.85));
      const st = lemma.stem.length >= 3 ? lemma.stem : "";
      if (st && lk.startsWith(st) && !ek.startsWith(st) && !ek.startsWith(`ge${st}`)) {
        if (ePart || eParticiple || /end(e|en|em|er|es)?$/.test(lk.slice(st.length)))
          return errs(mk("VERB.PARTIZIP", "default", 0.85));
        return errs(mk("VERB.KONJUGATION", "stem", 0.85));
      }
    }
  }
  for (const st of task.sourceStems) {
    if (["te", "test", "ten", "tet"].some((x2) => lk === st + x2) && !ePart)
      return errs(mk("VERB.TEMPUS", "strong", 0.8));
  }

  // ---- participle: ge- missing or added
  if (ePart) {
    const withoutGe = ek.replace(/^(ab|an|auf|aus|bei|ein|fest|her|hin|los|mit|nach|vor|weg|zu|zurück|teil)?ge/, "$1");
    if ((withoutGe !== ek && lk === withoutGe) || lk === `ge${ek}`) return errs(mk("VERB.PARTIZIP", "default", 0.85));
  }

  // ---- typo
  const ekSw = task.swiss ? ek.replace(/ß/g, "ss") : ek;
  const lkSw = task.swiss ? lk.replace(/ß/g, "ss") : lk;
  if (typoOk(ekSw, lkSw, cls)) {
    return errs(mk("RECHTSCHREIBUNG", "typo", 0.75), caseFinding(p, next));
  }

  // ---- participles
  const lPartShape = hasParticipleShape(lk);
  if (ePart && (lPartShape || inflectionSplit(ek, lk, VERB_END))) return errs(mk("VERB.PARTIZIP", "default", 0.85));
  if (!ePart && lPartShape && hasAux && !hasParticipleShape(ek)) {
    // participle where another verb form belongs
    const infinitive =
      (lemma && ek === lemma.lemma) || (hasInfinitiveShape(ek) && x.boundaries.has(s)) || isLastOfClause(x, s);
    return errs(mk(infinitive ? "VERB.PARTIZIP" : "VERB.TEMPUS", infinitive ? "form" : "default", 0.85));
  }
  if (!ePart && lPartShape && !hasParticipleShape(ek) && hasInfinitiveShape(ek) && isLastOfClause(x, s)) {
    return errs(mk("VERB.PARTIZIP", "form", 0.85));
  }
  if (!ePart && lPartShape && !hasParticipleShape(ek) && !isClosedClass(ek) && cls !== "noun" && cls !== "adj") {
    return errs(mk("VERB.TEMPUS", "default", 0.8));
  }

  // ---- ending change on the same stem
  const split = inflectionSplit(ek, lk, endingsOf(cls)) ?? inflectionSplit(e.fold, l.fold, endingsOf(cls));
  if (split) {
    const caseErr = caseFinding(p, next);
    switch (cls) {
      case "noun":
        return errs(mk("ENDUNG.NOMEN", "default", 0.9), caseErr);
      case "adj":
        return errs(mk("ENDUNG.ADJEKTIV", "default", 0.9));
      case "participle":
        return errs(mk("VERB.PARTIZIP", "default", 0.85));
      default: {
        if ((isSubjunctiveOnly(ek, "k1") || isSubjunctiveOnly(ek, "k2")) && !/[äöü]|t$/.test(split.stem)) {
          return errs(mk("VERB.KONJUNKTIV", "default", 0.85));
        }
        if (tenseDiffers(ek, lk)) return errs(mk("VERB.TEMPUS", "default", 0.85));
        if (
          cls === "any" &&
          ADJ_END.has(split.ee) &&
          ADJ_END.has(split.le) &&
          !(VERB_END.has(split.ee) && VERB_END.has(split.le))
        ) {
          return errs(mk("ENDUNG.ADJEKTIV", "default", 0.8));
        }
        if (cls === "any" && /^(em|es|er)$/.test(split.ee + split.le))
          return errs(mk("ENDUNG.ADJEKTIV", "default", 0.8));
        return errs(mk("VERB.KONJUGATION", "default", 0.85));
      }
    }
  }

  const coll = collocationFinding(p);
  if (coll) return errs(coll);

  // ---- different word
  if (isClosedClass(ek)) return errs(mk("WORTWAHL", "default", 0.8));
  return errs(mk("WORTWAHL", "default", 0.5));
}

/** Some split of the two forms into stem + ending differs in the past marker (wohnte/wohnt, erreichten/erreichen). */
function tenseDiffers(e: string, l: string): boolean {
  const E = [...e];
  const L = [...l];
  let lcp = 0;
  while (lcp < E.length && lcp < L.length && E[lcp] === L[lcp]) lcp++;
  for (let s = lcp; s >= 2 && lcp - s <= 3; s--) {
    const ee = E.slice(s).join("");
    const le = L.slice(s).join("");
    if (ee !== le && VERB_END.has(ee) && VERB_END.has(le) && PAST.test(ee) !== PAST.test(le)) return true;
  }
  return false;
}

function answerIsSingle(x: Expected): boolean {
  return x.answer.length === 1;
}

function isLastOfClause(x: Expected, s: number): boolean {
  const next = x.sentence[s + 1];
  return !next || x.boundaries.has(s) || x.clauseOf[s + 1] !== x.clauseOf[s];
}

// ---------------------------------------------------------------- missing and extra words

export function missingFinding(x: Expected, s: number, at: number, task: TaskInfo): Finding | null {
  const e = sentTok(x, s);
  if (!e) return null;
  const w = e.lower;
  const mk = (tag: ErrorTag, variant: string, conf: number, extra: MessageParams = {}): Finding => ({
    tag,
    severity: DEFAULT_SEVERITY[tag],
    variant,
    params: { suggestion: e.norm, ...extra },
    start: at,
    end: at,
    suggestion: e.norm,
    confidence: conf,
    kind: "missing",
    exp: [s],
  });
  if (
    task.mode === "rewrite" &&
    (WISH_PARTICLES.has(w) || ["doch", "mal", "ja", "eben", "halt", "wohl", "bloß"].includes(w))
  ) {
    return null;
  }
  if (relativeSlot(x, s)) return mk("PRONOMEN", "missing", 0.85);
  const lastOfClause = isLastOfClause(x, s);
  if (lastOfClause && isSeparableParticle(w) && s > 0) return mk("VERB.TRENNBAR", "missing", 0.85, { prefix: w });
  if (isDet(w) && !isPron(w)) return mk("ENDUNG.ARTIKEL", "missing", 0.85);
  if (w === "sich" || (["mich", "dich", "uns", "euch", "mir", "dir"].includes(w) && hasMatchingSubject(x, s, w))) {
    return mk("VERB.REFLEXIV", "missing", 0.85);
  }
  if (isPron(w) || w === "es") return mk("PRONOMEN", "missing", 0.85);
  if (isPrep(w)) return mk("PRAEPOSITION", "missing", 0.85);
  if (w === "zu") return mk("SONSTIGES", "zu", 0.8);
  if (isNegation(w) || isKeinForm(w)) return mk("NEGATION", "missing", 0.85);
  if (isConnector(w)) return mk("KONNEKTOR", "missing", 0.85);
  if (isFiniteParadigmForm(w) && paradigmReadings(w).some((r) => AUXILIARIES.has(r.lemma))) {
    return mk(
      paradigmReadings(w).some((r) => r.lemma === "werden") ? "VERB.PASSIV" : "VERB.TEMPUS",
      "aux-missing",
      0.85,
    );
  }
  return mk("SONSTIGES", "missing", 0.6);
}

function hasMatchingSubject(x: Expected, s: number, refl: string): boolean {
  const subj: Record<string, string> = { mich: "ich", mir: "ich", dich: "du", dir: "du", uns: "wir", euch: "ihr" };
  const want = subj[refl];
  return x.sentence.some((t, k) => x.clauseOf[k] === x.clauseOf[s] && t.lower === want);
}

export function extraFinding(l: Token, task: TaskInfo): Finding | null {
  const w = l.lower;
  const mk = (tag: ErrorTag, variant: string, conf: number): Finding => ({
    tag,
    severity: DEFAULT_SEVERITY[tag],
    variant,
    params: { learner: l.norm },
    start: l.start,
    end: l.end,
    confidence: conf,
    kind: "extra",
    exp: [],
  });
  if (task.mode === "rewrite" && ["doch", "mal", "ja", "eben", "halt", "wohl", "bloß", "nur"].includes(w)) return null;
  if (w === "sich") return mk("VERB.REFLEXIV", "extra", 0.85);
  if (isDet(w) && !isPron(w)) return mk("ENDUNG.ARTIKEL", "extra", 0.85);
  if (isPrep(w)) return mk("PRAEPOSITION", "extra", 0.85);
  if (isPron(w)) return mk("PRONOMEN", "extra", 0.85);
  if (isNegation(w) || isKeinForm(w)) return mk("NEGATION", "default", 0.85);
  if (isConnector(w)) return mk("KONNEKTOR", "extra", 0.85);
  if (isFiniteParadigmForm(w) && paradigmReadings(w).some((r) => AUXILIARIES.has(r.lemma)))
    return mk("VERB.TEMPUS", "aux-extra", 0.85);
  return mk("SONSTIGES", "extra", 0.6);
}
