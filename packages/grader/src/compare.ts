// Compares a learner answer with one expected answer (L1 accepted answers + L2 German-aware diff).

import { type Alignment, align } from "./align.js";
import { classifyPair, extraFinding, missingFinding } from "./classify.js";
import { hasParticipleShape, isDet, isSeparableParticle } from "./german/classes.js";
import { paradigmReadings } from "./german/paradigms.js";
import { CONTRACTIONS, SPELLING_VARIANTS } from "./german/words.js";
import { type Token, gapIsSentenceInitial, tokenize } from "./normalise.js";
import {
  type OrderIssue,
  type Reference,
  diagnose,
  identityReference,
  kendall,
  sameOrder,
  variants,
} from "./structure.js";
import { DEFAULT_SEVERITY } from "./taxonomy.js";
import type { Expected, Finding, TaskInfo } from "./types.js";

export interface Comparison {
  candidate: string;
  findings: Finding[];
  /** Reasons the answer is acceptable rather than identical (variants, equivalences). */
  notes: string[];
  noteConfidence: number;
  /** Expected answer words matched exactly. */
  matched: number;
  total: number;
  /** Learner and expected text are identical after trimming. */
  identical: boolean;
  /** The expected sentence the findings refer to (absent for a fast exact match). */
  expected?: Expected | undefined;
}

const STOP = new Set([".", "!", "?", ";", ":"]);
const AUX_LEMMAS = new Set(["sein", "haben", "werden", "können", "müssen", "dürfen", "wollen", "sollen", "mögen"]);
const AUX_TENSE = new Set(["sein", "haben"]);

// ---------------------------------------------------------------- expected sentence

export function buildExpected(candidate: string, context: string | undefined, mode: TaskInfo["mode"]): Expected {
  let text = candidate;
  const ranges: [number, number][] = [];
  if (mode === "exact" && context?.includes("___")) {
    const ctx = context.replace(/\s*\([^()]*\)\s*$/, "").trim();
    const parts = candidate.split(/\s*(?:…|\.\.\.)\s*/).filter((p) => p.trim() !== "");
    const gaps = ctx.split("___");
    let out = gaps[0] ?? "";
    for (let g = 1; g < gaps.length; g++) {
      const part = gaps.length - 1 === parts.length ? (parts[g - 1] ?? "") : g === 1 ? parts.join(" ") : "";
      ranges.push([out.length, out.length + part.length]);
      out += part + (gaps[g] ?? "");
    }
    text = out;
  }
  const toks = tokenize(text);
  const sentence: Token[] = [];
  const boundaries = new Map<number, string>();
  for (const t of toks) {
    if (t.kind === "punct") {
      if (sentence.length) {
        const prev = boundaries.get(sentence.length - 1);
        if (!prev || STOP.has(t.text)) boundaries.set(sentence.length - 1, t.text);
      }
    } else sentence.push(t);
  }
  const answer = ranges.length
    ? sentence.map((t, i) => (ranges.some(([a, b]) => t.start >= a && t.end <= b) ? i : -1)).filter((i) => i >= 0)
    : sentence.map((_, i) => i);
  const clauseOf: number[] = [];
  let c = 0;
  sentence.forEach((_, i) => {
    clauseOf.push(c);
    if (boundaries.has(i)) c++;
  });
  const auxIn = new Set<number>();
  sentence.forEach((t, i) => {
    const rs = paradigmReadings(t.lower);
    if (
      rs.some((r) => AUX_LEMMAS.has(r.lemma) && r.mood !== "inf" && r.mood !== "part") ||
      /^l(ä|a)ss(t|e|en|st)?$/.test(t.lower)
    ) {
      auxIn.add(clauseOf[i] as number);
    }
  });
  return { sentence, answer, boundaries, clauseOf, clauseHasAux: clauseOf.map((k) => auxIn.has(k)) };
}

// ---------------------------------------------------------------- units (words, merged where the other side has one word)

type Flag = "variant" | "split" | "contraction" | "contracted" | "apostrophe" | "trennbar-zu";

interface Unit {
  tok: Token;
  /** Learner: learner word positions. Expected: sentence indices. */
  idx: number[];
  flag?: Flag | undefined;
}

function synth(toks: Token[], lower: string, joinNorm: string): Token {
  const first = toks[0] as Token;
  const last = toks[toks.length - 1] as Token;
  return {
    text: joinNorm,
    norm: joinNorm,
    lower,
    fold: lower.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss"),
    start: first.start,
    end: last.end,
    kind: "word",
    sentenceStart: first.sentenceStart,
  };
}

const isVariantPair = (spaced: string) => SPELLING_VARIANTS.some(([a, b]) => a === spaced || b === spaced);

function mergeUnits(L: Token[], E: Token[], eIdx: number[]): { lu: Unit[]; eu: Unit[] } {
  const eu: Unit[] = eIdx.map((i) => ({ tok: E[i] as Token, idx: [i] }));
  const lu: Unit[] = [];
  const eLowers = new Set(eu.map((u) => u.tok.lower));
  const learnerLowers = new Set(L.map((t) => t.lower));
  for (let i = 0; i < L.length; i++) {
    const a = L[i] as Token;
    const b = L[i + 1];
    let merged: Unit | null = null;
    if (b && !(eLowers.has(a.lower) && eLowers.has(b.lower))) {
      for (const u of eu) {
        const w = u.tok.lower;
        if (learnerLowers.has(w)) continue;
        let flag: Flag | null = null;
        if (w === a.lower + b.lower) flag = isVariantPair(`${a.lower} ${b.lower}`) ? "variant" : "split";
        else if (CONTRACTIONS[w]?.prep === a.lower && CONTRACTIONS[w]?.article === b.lower) flag = "contraction";
        else if (w === `${a.lower}'s` && b.lower === "es") flag = "apostrophe";
        else if (a.lower === "zu") {
          const m = /^(.+?)zu(.+)$/.exec(w);
          if (m && isSeparableParticle(m[1] as string) && b.lower === `${m[1]}${m[2]}`) flag = "trennbar-zu";
        }
        if (flag) {
          merged = { tok: synth([a, b], w, `${a.norm} ${b.norm}`), idx: [i, i + 1], flag };
          break;
        }
      }
    }
    if (merged) {
      lu.push(merged);
      i++;
    } else lu.push({ tok: a, idx: [i] });
  }
  // expected pairs written as one word by the learner
  const lLowers = new Map(lu.map((u) => [u.tok.lower, u]));
  const out: Unit[] = [];
  for (let k = 0; k < eu.length; k++) {
    const c = eu[k] as Unit;
    const d = eu[k + 1];
    if (d && d.idx[0] === (c.idx[0] as number) + 1 && !(lLowers.has(c.tok.lower) && lLowers.has(d.tok.lower))) {
      const joined = c.tok.lower + d.tok.lower;
      let flag: Flag | null = null;
      let lower = joined;
      if (lLowers.has(joined)) flag = isVariantPair(`${c.tok.lower} ${d.tok.lower}`) ? "variant" : "split";
      else {
        for (const [contr, v] of Object.entries(CONTRACTIONS)) {
          if (v.prep === c.tok.lower && v.article === d.tok.lower && lLowers.has(contr)) {
            flag = "contracted";
            lower = contr;
          }
        }
      }
      if (flag) {
        out.push({ tok: synth([c.tok, d.tok], lower, `${c.tok.norm} ${d.tok.norm}`), idx: [...c.idx, ...d.idx], flag });
        k++;
        continue;
      }
    }
    out.push(c);
  }
  return { lu, eu: out };
}

// ---------------------------------------------------------------- comparison

export interface CompareOptions {
  task: TaskInfo;
  context?: string | undefined;
  /** Rewrite: required first words from the instruction ("Beginne mit …"). */
  requiredStart?: string[] | undefined;
}

export function compare(answer: string, candidate: string, opts: CompareOptions): Comparison {
  const { task } = opts;
  const x = buildExpected(candidate, opts.context, task.mode);
  const learnerAll = tokenize(answer);
  const L = learnerAll.filter((t) => t.kind !== "punct");
  const E = x.sentence;
  const findings: Finding[] = [];
  const notes: string[] = [];
  let noteConfidence = 1;
  const note = (n: string, c: number) => {
    notes.push(n);
    noteConfidence = Math.min(noteConfidence, c);
  };
  const taskInfo: TaskInfo = { ...task, gapMidSentence: task.mode === "exact" && !gapIsSentenceInitial(opts.context) };

  const { lu, eu } = mergeUnits(L, E, x.answer);
  const al: Alignment = align(
    lu.map((u) => u.tok),
    eu.map((u) => u.tok),
  );
  const pairs = al.pairs.map((p) => ({ ...p, done: false }));
  let missing = [...al.missingE];
  let extra = [...al.extraL];

  // separable verbs written together or apart
  for (const p of pairs) {
    const l = (lu[p.l] as Unit).tok;
    const e = (eu[p.e] as Unit).tok;
    for (const m of missing) {
      const part = (eu[m] as Unit).tok.lower;
      if (isSeparableParticle(part) && l.lower === part + e.lower) {
        findings.push(pairFinding("VERB.TRENNBAR", "split", l, { suggestion: e.norm, prefix: part }, [p.e, m], 0.85));
        missing = missing.filter((v) => v !== m);
        p.done = true;
        break;
      }
    }
    if (p.done) continue;
    for (const k of extra) {
      const part = (lu[k] as Unit).tok;
      if (isSeparableParticle(part.lower) && e.lower === part.lower + l.lower) {
        findings.push({
          ...pairFinding("VERB.TRENNBAR", "joined", l, { suggestion: e.norm, prefix: part.lower }, [p.e], 0.85),
          end: Math.max(l.end, part.end),
          start: Math.min(l.start, part.start),
        });
        extra = extra.filter((v) => v !== k);
        p.done = true;
        break;
      }
    }
  }

  // Perfekt where Präteritum is expected ("bin … gegangen" for "ging") and the other way round
  const isAuxForm = (w: string) =>
    paradigmReadings(w).some((r) => AUX_TENSE.has(r.lemma) && r.mood !== "inf" && r.mood !== "part");
  for (const p of pairs) {
    if (p.done) continue;
    const l = (lu[p.l] as Unit).tok;
    const e = (eu[p.e] as Unit).tok;
    if (isAuxForm(l.lower) && !paradigmReadings(e.lower).length) {
      const part = extra.find((k) => hasParticipleShape((lu[k] as Unit).tok.lower));
      if (part !== undefined) {
        const pt = (lu[part] as Unit).tok;
        findings.push(pairFinding("VERB.TEMPUS", "default", l, { suggestion: e.norm }, (eu[p.e] as Unit).idx, 0.85));
        findings.push(pairFinding("VERB.TEMPUS", "part-extra", pt, {}, [], 0.85));
        extra = extra.filter((k) => k !== part);
        p.done = true;
      }
    } else if (isAuxForm(e.lower) && !paradigmReadings(l.lower).length) {
      const part = missing.find((m) => hasParticipleShape((eu[m] as Unit).tok.lower));
      if (part !== undefined) {
        const pt = (eu[part] as Unit).tok;
        findings.push(
          pairFinding(
            "VERB.TEMPUS",
            "default",
            l,
            { suggestion: `${e.norm} … ${pt.norm}` },
            (eu[p.e] as Unit).idx,
            0.85,
          ),
        );
        missing = missing.filter((m) => m !== part);
        p.done = true;
      }
    }
  }

  let matched = 0;
  for (const p of pairs) {
    const lUnit = lu[p.l] as Unit;
    const eUnit = eu[p.e] as Unit;
    const l = lUnit.tok;
    const e = eUnit.tok;
    if (p.done) continue;
    const flag = lUnit.flag ?? eUnit.flag;
    if (flag && l.lower === e.lower) {
      if (flag === "split")
        findings.push(pairFinding("RECHTSCHREIBUNG", "split", l, { suggestion: e.norm }, eUnit.idx, 0.85));
      else if (flag === "trennbar-zu")
        findings.push(pairFinding("VERB.TRENNBAR", "zu", l, { suggestion: e.norm }, eUnit.idx, 0.85));
      else note(flag, flag === "contracted" ? 0.6 : 0.9);
      continue;
    }
    const s = eUnit.idx[0] as number;
    const out = classifyPair({ s, e, l, x, task: taskInfo, firstOfAnswer: s === x.answer[0] });
    if (out.kind === "same") {
      if (e.lower === l.lower) matched++;
    } else if (out.kind === "equivalent") note(out.note, out.confidence);
    else findings.push(...out.findings);
  }

  // missing and extra words
  for (const m of missing) {
    const eUnit = eu[m] as Unit;
    const s = eUnit.idx[0] as number;
    const e = eUnit.tok;
    if (
      task.voc &&
      s === x.answer[0] &&
      (isDet(e.lower) || /^(jemanden|jemandem|jemands|etwas|sich|jdn\.?|jdm\.?)$/.test(e.lower))
    ) {
      note(isDet(e.lower) ? "article" : "object", 0.9);
      continue;
    }
    const at = insertionPoint(m, pairs, lu, L);
    const f = missingFinding(x, s, at, taskInfo);
    if (f) findings.push(f);
    else note("particle", 0.75);
  }
  for (const k of extra) {
    const f = extraFinding((lu[k] as Unit).tok, taskInfo);
    if (f) findings.push(f);
    else note("particle", 0.75);
  }

  // word order
  const orderFindings = orderAnalysis(pairs, x, E, lu, eu, taskInfo, opts.requiredStart);
  findings.push(...orderFindings.findings);
  if (orderFindings.variant) note(`order:${orderFindings.variant}`, orderFindings.variant === "mittelfeld" ? 0.7 : 0.8);

  // punctuation inside the sentence
  if (task.mode === "rewrite" || task.mode === "dictation") {
    findings.push(...punctuation(learnerAll, lu, pairs, eu, orderFindings.reference));
  }

  return {
    candidate,
    findings: dedupe(findings),
    notes,
    noteConfidence,
    matched,
    total: x.answer.length,
    identical: answer.trim() === candidate.trim(),
    expected: x,
  };
}

function pairFinding(
  tag: Finding["tag"],
  variant: string,
  l: Token,
  params: Finding["params"],
  exp: number[],
  confidence: number,
): Finding {
  return {
    tag,
    severity: DEFAULT_SEVERITY[tag],
    variant,
    params: { learner: l.norm, ...params },
    start: l.start,
    end: l.end,
    suggestion: params.suggestion,
    confidence,
    kind: "pair",
    exp,
  };
}

function insertionPoint(m: number, pairs: { l: number; e: number }[], lu: Unit[], L: Token[]): number {
  // after the learner word paired with the closest preceding expected unit, else before the next one
  let best: { l: number; e: number } | null = null;
  for (const p of pairs) if (p.e < m && (!best || p.e > best.e)) best = p;
  if (best) return (lu[best.l] as Unit).tok.end;
  const firstAfter = pairs.filter((p) => p.e > m).sort((a, b) => a.e - b.e)[0];
  if (firstAfter) return (lu[firstAfter.l] as Unit).tok.start;
  return L[0]?.start ?? 0;
}

function dedupe(fs: Finding[]): Finding[] {
  const seen = new Set<string>();
  return fs
    .filter((f) => {
      const k = `${f.tag}|${f.start}|${f.end}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);
}

// ---------------------------------------------------------------- order

interface OrderPair {
  l: number;
  e: number;
}

/**
 * Learner order as expected word indices. Words that occur more than once ("der … der") are assigned to their
 * twins in the order that fits the given reference best, so a valid variant is recognised.
 */
function learnerSequence(pairs: OrderPair[], lu: Unit[], eu: Unit[], refOrder: number[]): number[] {
  const refPos = new Map(refOrder.map((v, i) => [v, i]));
  const sorted = [...pairs].sort((a, b) => a.l - b.l);
  const assigned = sorted.map((p) => p.e);
  const groups = new Map<string, number[]>();
  sorted.forEach((p, k) => {
    const lt = (lu[p.l] as Unit).tok.lower;
    if (lt !== (eu[p.e] as Unit).tok.lower) return;
    const g = groups.get(lt) ?? [];
    g.push(k);
    groups.set(lt, g);
  });
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const es = g
      .map((k) => assigned[k] as number)
      .sort(
        (a, b) =>
          (refPos.get(Math.min(...(eu[a] as Unit).idx)) ?? 0) - (refPos.get(Math.min(...(eu[b] as Unit).idx)) ?? 0),
      );
    g.forEach((k, i) => {
      assigned[k] = es[i] as number;
    });
  }
  return assigned.flatMap((e) => (eu[e] as Unit).idx);
}

function orderAnalysis(
  pairs: OrderPair[],
  x: Expected,
  E: Token[],
  lu: Unit[],
  eu: Unit[],
  task: TaskInfo,
  requiredStart: string[] | undefined,
): { findings: Finding[]; variant: string | null; reference: Reference | null } {
  const findings: Finding[] = [];
  const learnerTokOf = (expIdx: number, seq: number[]): Token | undefined => {
    const k = seq.indexOf(expIdx);
    if (k < 0) return undefined;
    // the k-th expected index belongs to the learner unit that produced it
    let count = 0;
    for (const p of [...pairs].sort((a, b) => a.l - b.l)) {
      count += (eu[p.e] as Unit).idx.length;
      if (count > k) return (lu[p.l] as Unit).tok;
    }
    return undefined;
  };

  if (task.mode === "exact") {
    const seq = learnerSequence(pairs, lu, eu, x.answer);
    const sorted = [...seq].sort((a, b) => a - b);
    const off = seq.find((v, i) => v !== sorted[i]);
    if (off !== undefined) {
      const particle = isSeparableParticle(E[off]?.lower ?? "");
      findings.push(
        orderFinding(
          particle ? "VERB.TRENNBAR" : "WORTSTELLUNG.MITTELFELD",
          "default",
          learnerTokOf(off, seq),
          0.6,
          off,
        ),
      );
    }
    return { findings, variant: null, reference: null };
  }

  const identity = identityReference(E, x.boundaries);
  const all = task.mode === "dictation" ? [] : variants(E, identity);
  const k = requiredStart?.length ?? 0;
  const startsRight = (order: number[]) => order.slice(0, k).every((v, i) => v === i);
  const identitySeq = learnerSequence(pairs, lu, eu, identity.order);

  if (k > 0) {
    const modelStarts = E.slice(0, k).every((t, i) => t.fold === requiredStart?.[i]);
    if (modelStarts && !startsRight(identitySeq)) {
      const first = lu[0]?.tok;
      const want = E.slice(0, k)
        .map((t) => t.norm)
        .join(" ");
      findings.push({
        tag: "INHALT",
        severity: "major",
        variant: "instruction",
        params: { suggestion: want },
        start: first?.start ?? 0,
        end: first?.end ?? 0,
        suggestion: want,
        confidence: 0.9,
        kind: "task",
        exp: [],
      });
      // a valid sentence that only ignores the instruction gets no extra word-order error
      if (all.some((r) => sameOrder(learnerSequence(pairs, lu, eu, r.order), r.order))) {
        return { findings, variant: null, reference: identity };
      }
    }
  }
  if (sameOrder(identitySeq, identity.order)) return { findings, variant: null, reference: identity };
  const refs = k > 0 ? all.filter((r) => startsRight(r.order)) : all;
  for (const r of refs) {
    if (sameOrder(learnerSequence(pairs, lu, eu, r.order), r.order)) return { findings, variant: r.kind, reference: r };
  }
  let best: Reference = identity;
  let bestSeq = identitySeq;
  let bestD = kendall(identitySeq, identity.order);
  for (const r of refs) {
    const seq = learnerSequence(pairs, lu, eu, r.order);
    const d = kendall(seq, r.order);
    if (d < bestD) {
      best = r;
      bestSeq = seq;
      bestD = d;
    }
  }
  for (const issue of diagnose(E, best, bestSeq)) {
    const t = learnerTokOf(issue.at, bestSeq);
    const weak = issue.tag === "WORTSTELLUNG.MITTELFELD" && issue.weak;
    const params = issue.tag === "VERB.TRENNBAR" ? { prefix: E[issue.at]?.norm } : {};
    findings.push({ ...orderFinding(issue.tag, issue.variant, t, weak ? 0.6 : 0.85, issue.at), params });
  }
  return { findings, variant: null, reference: best };
}

function orderFinding(
  tag: OrderIssue["tag"],
  variant: string,
  t: Token | undefined,
  confidence: number,
  at: number | undefined,
): Finding {
  return {
    tag,
    severity: DEFAULT_SEVERITY[tag],
    variant,
    params: {},
    start: t?.start ?? 0,
    end: t?.end ?? 0,
    confidence,
    kind: "order",
    exp: at === undefined ? [] : [at],
  };
}

// ---------------------------------------------------------------- punctuation

function punctuation(
  all: Token[],
  lu: Unit[],
  pairs: { l: number; e: number }[],
  eu: Unit[],
  ref: Reference | null,
): Finding[] {
  if (!ref) return [];
  const out: Finding[] = [];
  const pairOfUnit = new Map(pairs.map((p) => [p.l, p.e]));
  // punctuation between consecutive learner words
  const between = new Map<number, Token>(); // learner word position → punct after it
  let wi = -1;
  for (const t of all) {
    if (t.kind === "punct") {
      if (wi >= 0 && !between.has(wi)) between.set(wi, t);
      else if (wi >= 0 && STOP.has(t.text)) between.set(wi, t);
    } else wi++;
  }
  const refPos = new Map(ref.order.map((v, i) => [v, i]));
  for (let k = 0; k + 1 < lu.length; k++) {
    const a = pairOfUnit.get(k);
    const b = pairOfUnit.get(k + 1);
    if (a === undefined || b === undefined) continue;
    const lastA = Math.max(...(eu[a] as Unit).idx);
    const firstB = Math.min(...(eu[b] as Unit).idx);
    const pa = refPos.get(lastA);
    const pb = refPos.get(firstB);
    if (pa === undefined || pb === undefined || pb !== pa + 1) continue;
    const want = ref.boundaries.get(lastA);
    const lastWordPos = Math.max(...(lu[k] as Unit).idx);
    const got = between.get(lastWordPos);
    const wantKind = want === undefined ? null : want === "," ? "," : ".";
    const gotKind = got === undefined ? null : got.text === "," ? "," : ".";
    if (wantKind === gotKind) continue;
    const nextTok = (lu[k + 1] as Unit).tok;
    const prevTok = (lu[k] as Unit).tok;
    if (wantKind === "," && gotKind === null) {
      out.push(punctFinding("missing-comma", prevTok.end, prevTok.end, nextTok.norm));
    } else if (wantKind === null && got) {
      out.push(punctFinding("extra-comma", got.start, got.end, nextTok.norm));
    } else if (got) {
      out.push(punctFinding(wantKind === "," ? "missing-comma" : "sentence-end", got.start, got.end, nextTok.norm));
    } else {
      out.push(punctFinding("sentence-end", prevTok.end, prevTok.end, nextTok.norm));
    }
  }
  return out;
}

function punctFinding(variant: string, start: number, end: number, word: string): Finding {
  return {
    tag: "ZEICHENSETZUNG",
    severity: "minor",
    variant,
    params: { word },
    start,
    end,
    confidence: 0.85,
    kind: "punct",
    exp: [],
  };
}
