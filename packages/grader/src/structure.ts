// Clause structure of a correct German sentence and word-order analysis of a learner's permutation of it
// (WS-03 task 3.3: V2, verb-final, sentence bracket, separable prefix, Mittelfeld, questions).
// The expected sentence is known to be correct, so its structure can be read off with closed word lists;
// the learner's order is then compared with it and with the valid variants generated from it.

import {
  RELATIVE_ONLY,
  hasInfinitiveShape,
  hasParticipleShape,
  isAdverb,
  isClosedClass,
  isConnector,
  isDet,
  isModalParticle,
  isPrep,
  isPron,
  isQuestionWord,
  isSeparableParticle,
  isVerbCandidate,
} from "./german/classes.js";
import { paradigmReadings } from "./german/paradigms.js";
import { COORDINATORS, SUBORDINATORS } from "./german/words.js";
import { type Token, isCapitalised } from "./normalise.js";

export type ClauseType = "main" | "main-v1" | "main-w" | "sub";

export interface Clause {
  type: ClauseType;
  /** Expected word indices in reference order. */
  words: number[];
  /** Leading coordinator, subordinator or relative word (with its preposition). */
  lead: number[];
  finite: number | null;
  /** Main clause: trailing non-finite verb parts. Sub clause: verb cluster before the finite verb. */
  bracket: number[];
  /** Constituents between lead/finite and bracket; for main clauses the first chunk is the Vorfeld. */
  chunks: number[][];
  /** Main clause: number of chunks before the finite verb (0 or 1). */
  vorfeld: number;
  afterSub: boolean;
  question: boolean;
  subordinator: string | null;
}

export interface Reference {
  clauses: Clause[];
  order: number[];
  /** Punctuation after an expected word index ("," or "."). */
  boundaries: Map<number, string>;
  kind: "identity" | "vorfeld" | "mittelfeld" | "clause-swap";
}

const SWAPPABLE = new Set(
  "weil obwohl obgleich wenn nachdem als bevor ehe da falls sobald solange während damit seit seitdem bis indem um ohne statt anstatt".split(
    " ",
  ),
);
const CORRELATES = new Set(["desto", "umso", "so", "dann"]);
const NOMINATIVE_PRONOUNS = new Set(["ich", "du", "er", "sie", "wir", "ihr", "man"]);

const tokAt = (words: Token[], i: number): Token => {
  const t = words[i];
  if (!t) throw new Error(`no token at ${i}`);
  return t;
};

const isRelativeWord = (w: string) =>
  isDet(w) || RELATIVE_ONLY.has(w) || /^welch(e|er|es|en|em)$/.test(w) || w === "was" || w === "wer" || w === "wo";

/** Groups tokens into constituents (NP, PP, pronoun, adverb, single word). */
export function chunk(words: Token[], idx: number[]): number[][] {
  const out: number[][] = [];
  let i = 0;
  const at = (k: number) => (k < idx.length ? tokAt(words, idx[k] as number) : undefined);
  const isNounTok = (t: Token | undefined) =>
    !!t && t.kind === "word" && isCapitalised(t.norm) && !(t.sentenceStart && isClosedClass(t.lower));
  const nounPhrase = (k: number): number => {
    // returns index after the NP starting at k
    let j = k;
    const first = at(j);
    if (!first) return k + 1;
    if (isDet(first.lower) || first.kind === "number") j++;
    while (j < idx.length) {
      const t = at(j);
      if (!t) break;
      if (isNounTok(t)) break;
      if (
        t.kind === "number" ||
        (!isClosedClass(t.lower) && !paradigmReadings(t.lower).length && isNounTok(at(j + 1)))
      ) {
        j++;
        continue;
      }
      if (t.lower === "sehr" || t.lower === "zu") {
        j++;
        continue;
      }
      break;
    }
    if (isNounTok(at(j))) {
      j++;
      while (isNounTok(at(j)) && !isDet(at(j)?.lower ?? "")) j++;
      // genitive attribute: "der Unterzeichnung der Verträge"
      const g = at(j);
      if (
        g &&
        /^(des|der|eines|einer|meines|meiner|seines|seiner|ihres|ihrer|unseres|unserer|dieses|dieser)$/.test(g.lower)
      ) {
        let h = j + 1;
        while (h < idx.length && !isNounTok(at(h)) && at(h) && !isClosedClass(at(h)?.lower ?? "")) h++;
        if (isNounTok(at(h))) j = h + 1;
      }
      return j;
    }
    return j > k ? j : k + 1;
  };
  while (i < idx.length) {
    const t = at(i) as Token;
    let end = i + 1;
    if (isPrep(t.lower) && i + 1 < idx.length && !isSeparableParticleAtEnd(i, idx.length, t)) {
      const nxt = at(i + 1) as Token;
      if (isPron(nxt.lower) || isQuestionWord(nxt.lower)) end = i + 2;
      else end = nounPhrase(i + 1);
    } else if (isDet(t.lower) || t.kind === "number" || isNounTok(t)) {
      end = nounPhrase(i);
    } else if (!isClosedClass(t.lower) && isNounTok(at(i + 1)) && !paradigmReadings(t.lower).length) {
      end = nounPhrase(i);
    } else if (t.lower === "desto" || t.lower === "umso" || t.lower === "je") {
      end = Math.min(i + 2, idx.length);
    }
    out.push(idx.slice(i, end) as number[]);
    i = end;
  }
  return out;
}

function isSeparableParticleAtEnd(k: number, len: number, t: Token): boolean {
  return k === len - 1 && isSeparableParticle(t.lower);
}

function isBracketLike(t: Token, prev: Token | undefined, isLast: boolean): boolean {
  if (t.kind !== "word") return false;
  if (isCapitalised(t.norm) && !t.sentenceStart) return false;
  if (prev && isDet(prev.lower)) return false;
  const w = t.lower;
  if (isLast && isSeparableParticle(w)) return true;
  if (paradigmReadings(w).some((r) => r.mood === "part" || r.mood === "inf")) return true;
  if (isClosedClass(w)) return false;
  return hasParticipleShape(w) || hasInfinitiveShape(w);
}

function splitSegments(order: number[], boundaries: Map<number, string>): { idx: number[]; end: string | null }[] {
  const segs: { idx: number[]; end: string | null }[] = [];
  let cur: number[] = [];
  for (const i of order) {
    cur.push(i);
    const b = boundaries.get(i);
    if (b !== undefined) {
      segs.push({ idx: cur, end: b });
      cur = [];
    }
  }
  if (cur.length) segs.push({ idx: cur, end: null });
  return segs;
}

/** Analyses the clauses of a correct sentence given in `order` (expected word indices) with its punctuation. */
export function analyse(words: Token[], order: number[], boundaries: Map<number, string>): Clause[] {
  const segs = splitSegments(order, boundaries);
  const clauses: Clause[] = [];
  let sentenceFirst = true;
  let allSubSoFar = true;
  // question mark at the end of the sentence the segment belongs to
  const questionOf: boolean[] = [];
  {
    let pending: number[] = [];
    segs.forEach((s, k) => {
      pending.push(k);
      if (s.end !== "," || k === segs.length - 1) {
        const q = s.end === "?";
        for (const p of pending) questionOf[p] = q;
        pending = [];
      }
    });
  }
  segs.forEach((seg, k) => {
    const idx = seg.idx;
    const toks = idx.map((i) => tokAt(words, i));
    const question = questionOf[k] ?? false;
    const first = toks[0] as Token;
    const second = toks[1];
    const last = toks[toks.length - 1] as Token;
    const lastIsVerb = isVerbCandidate(last, undefined) || (toks.length >= 2 && toks[toks.length - 2]?.lower === "zu");
    const secondIsFinite =
      !!second && paradigmReadings(second.lower).some((r) => r.mood !== "inf" && r.mood !== "part");

    let type: ClauseType = "main";
    const lead: number[] = [];
    let subordinator: string | null = null;
    let bodyStart = 0;

    const firstIsSub =
      SUBORDINATORS.has(first.lower) &&
      !(sentenceFirst && (first.lower === "wie" || first.lower === "da")) &&
      lastIsVerb &&
      !secondIsFinite &&
      toks.length >= 2;
    const infClause =
      (first.lower === "um" || first.lower === "ohne" || first.lower === "statt" || first.lower === "anstatt") &&
      toks.some((t) => t.lower === "zu");
    const relative =
      !sentenceFirst &&
      lastIsVerb &&
      toks.length >= 3 &&
      (isRelativeWord(first.lower) ||
        isQuestionWord(first.lower) ||
        (isPrep(first.lower) && !!second && isRelativeWord(second.lower))) &&
      !secondIsFinite;

    if (firstIsSub || infClause) {
      type = "sub";
      lead.push(idx[0] as number);
      subordinator = first.lower;
      bodyStart = 1;
    } else if (relative) {
      type = "sub";
      const n = isPrep(first.lower) && second && isRelativeWord(second.lower) ? 2 : 1;
      lead.push(...idx.slice(0, n));
      subordinator = isQuestionWord(first.lower) ? first.lower : "relativ";
      bodyStart = n;
    } else {
      if (COORDINATORS.has(first.lower) && toks.length > 1) {
        lead.push(idx[0] as number);
        bodyStart = 1;
      }
    }

    if (type === "sub") {
      const body = idx.slice(bodyStart);
      const finite = body.length ? (body[body.length - 1] as number) : null;
      const cluster: number[] = [];
      for (let j = body.length - 2; j >= 0 && cluster.length < 2; j--) {
        const t = tokAt(words, body[j] as number);
        if (t.lower === "zu" || isBracketLike(t, j > 0 ? tokAt(words, body[j - 1] as number) : undefined, false)) {
          cluster.unshift(body[j] as number);
        } else break;
      }
      const mid = body.slice(0, body.length - 1 - cluster.length);
      clauses.push({
        type,
        words: idx,
        lead,
        finite,
        bracket: cluster,
        chunks: chunk(words, mid),
        vorfeld: 0,
        afterSub: false,
        question,
        subordinator,
      });
    } else {
      const body = idx.slice(bodyStart);
      const bodyToks = body.map((i) => tokAt(words, i));
      const b0 = bodyToks[0];
      const b1 = bodyToks[1];
      const afterSub = !sentenceFirst && allSubSoFar && !!b0 && !CORRELATES.has(b0.lower) && lead.length === 0;
      let finitePos = -1;
      let vorfeldIdx: number[] = [];
      if (afterSub) {
        finitePos = 0;
      } else if (
        sentenceFirst &&
        b0 &&
        isVerbCandidate(b0, b1) &&
        !isQuestionWord(b0.lower) &&
        b1 &&
        (isPron(b1.lower) || b1.lower === "es" || isDet(b1.lower) || b1.lower === "man")
      ) {
        type = "main-v1";
        finitePos = 0;
      } else if (sentenceFirst && b0 && isQuestionWord(b0.lower)) {
        type = "main-w";
        finitePos = b1 && isVerbCandidate(b1, bodyToks[2]) ? 1 : 2;
        vorfeldIdx = body.slice(0, finitePos);
      } else {
        const ch = chunk(words, body);
        const vf = ch[0] ?? [];
        const candidatePos = vf.length;
        const cand = bodyToks[candidatePos];
        // right after the first constituent of a main clause comes the finite verb
        if (
          cand &&
          (isVerbCandidate(cand, undefined) ||
            (!isClosedClass(cand.lower) && !isCapitalised(cand.norm) && cand.kind === "word"))
        ) {
          finitePos = candidatePos;
        } else {
          for (let j = 1; j < bodyToks.length; j++) {
            const t = bodyToks[j] as Token;
            if (isVerbCandidate(t, bodyToks[j + 1])) {
              finitePos = j;
              break;
            }
          }
        }
        vorfeldIdx = body.slice(0, Math.max(finitePos, 0));
      }
      const finite = finitePos >= 0 ? (body[finitePos] as number) : null;
      const bracket: number[] = [];
      if (finitePos >= 0) {
        for (let j = body.length - 1; j > finitePos && bracket.length < 3; j--) {
          const t = tokAt(words, body[j] as number);
          const prev = j > 0 ? tokAt(words, body[j - 1] as number) : undefined;
          if (isBracketLike(t, prev, j === body.length - 1 && bracket.length === 0)) bracket.unshift(body[j] as number);
          else break;
        }
      }
      const mid = finitePos >= 0 ? body.slice(finitePos + 1, body.length - bracket.length) : body;
      const vfChunks = vorfeldIdx.length ? [vorfeldIdx] : [];
      clauses.push({
        type,
        words: idx,
        lead,
        finite,
        bracket,
        chunks: [...vfChunks, ...chunk(words, mid)],
        vorfeld: vfChunks.length,
        afterSub,
        question,
        subordinator: null,
      });
    }
    if (type !== "sub") allSubSoFar = false;
    sentenceFirst = seg.end !== null && seg.end !== ",";
    if (sentenceFirst) allSubSoFar = true;
  });
  return clauses;
}

const isPronChunk = (words: Token[], c: number[]) => c.length === 1 && isPron(tokAt(words, c[0] as number).lower);
const isNegChunk = (words: Token[], c: number[]) => c.length === 1 && tokAt(words, c[0] as number).lower === "nicht";
const isAdverbChunk = (words: Token[], c: number[]) => {
  if (c.length !== 1) return false;
  const t = tokAt(words, c[0] as number);
  return (
    (isAdverb(t.lower) || (!isClosedClass(t.lower) && !isCapitalised(t.norm))) &&
    !isModalParticle(t.lower) &&
    t.lower !== "nicht"
  );
};
const isNpChunk = (words: Token[], c: number[]) => {
  const t = tokAt(words, c[0] as number);
  return isDet(t.lower) || (isCapitalised(t.norm) && !isClosedClass(t.lower));
};
const frontable = (words: Token[], c: number[]) => {
  if (c.length === 1) {
    const w = tokAt(words, c[0] as number).lower;
    if (isPron(w)) return NOMINATIVE_PRONOUNS.has(w);
    if (w === "nicht" || w === "es" || w === "sich" || isModalParticle(w)) return false;
  }
  return true;
};

function rebuildMain(words: Token[], c: Clause, front: number[], rest: number[][], vorfeld: number[]): Clause {
  // insert the old Vorfeld after leading pronoun chunks (or first if it is itself a pronoun)
  let at = 0;
  if (!isPronChunk(words, vorfeld)) while (at < rest.length && isPronChunk(words, rest[at] as number[])) at++;
  const mid = [...rest.slice(0, at), vorfeld, ...rest.slice(at)];
  const finite = c.finite as number;
  return {
    ...c,
    type: "main",
    afterSub: false,
    words: [...c.lead, ...front, finite, ...mid.flat(), ...c.bracket],
    chunks: [front, ...mid],
    vorfeld: 1,
  };
}

function toAfterSub(words: Token[], c: Clause): Clause {
  const finite = c.finite as number;
  const vf = c.chunks.slice(0, c.vorfeld).flat();
  const rest = c.chunks.slice(c.vorfeld);
  let at = 0;
  if (vf.length && !isPronChunk(words, vf)) while (at < rest.length && isPronChunk(words, rest[at] as number[])) at++;
  const mid = vf.length ? [...rest.slice(0, at), vf, ...rest.slice(at)] : rest;
  return {
    ...c,
    type: "main",
    afterSub: true,
    words: [finite, ...mid.flat(), ...c.bracket],
    chunks: mid,
    vorfeld: 0,
  };
}

function fromAfterSub(words: Token[], c: Clause): Clause | null {
  const first = c.chunks[0];
  if (!first || !frontable(words, first) || c.finite === null) return null;
  return {
    ...c,
    type: "main",
    afterSub: false,
    words: [...first, c.finite, ...c.chunks.slice(1).flat(), ...c.bracket],
    chunks: c.chunks,
    vorfeld: 1,
  };
}

const swapMittelfeld = (words: Token[], chunks: number[][], from: number): number[][][] => {
  const out: number[][][] = [];
  for (let i = from; i + 1 < chunks.length; i++) {
    const a = chunks[i] as number[];
    const b = chunks[i + 1] as number[];
    if ((isAdverbChunk(words, a) && isNpChunk(words, b)) || (isNpChunk(words, a) && isAdverbChunk(words, b))) {
      const copy = chunks.slice();
      copy[i] = b;
      copy[i + 1] = a;
      out.push(copy);
    }
  }
  return out;
};

function makeRef(clauses: Clause[], kind: Reference["kind"], sentenceEnd: string | undefined): Reference {
  const order = clauses.flatMap((c) => c.words);
  const boundaries = new Map<number, string>();
  clauses.forEach((c, k) => {
    const last = c.words[c.words.length - 1];
    if (last === undefined) return;
    if (k < clauses.length - 1) boundaries.set(last, ",");
    else if (sentenceEnd) boundaries.set(last, sentenceEnd);
  });
  return { clauses, order, boundaries, kind };
}

/** Valid alternative word orders of a single correct sentence (Vorfeld, Mittelfeld adverb/NP swap, clause swap). */
export function variants(words: Token[], identity: Reference): Reference[] {
  const out: Reference[] = [];
  const clauses = identity.clauses;
  // only for a single sentence (one sentence-final boundary at most, at the end)
  const stops = [...identity.boundaries.entries()].filter(([, b]) => b !== ",");
  if (stops.length > 1 || (stops.length === 1 && stops[0]?.[0] !== identity.order[identity.order.length - 1]))
    return out;
  const end = stops[0]?.[1];

  clauses.forEach((c, k) => {
    const replace = (nc: Clause, kind: Reference["kind"]) =>
      out.push(
        makeRef(
          clauses.map((x, j) => (j === k ? nc : x)),
          kind,
          end,
        ),
      );
    if (c.type === "main" && !c.afterSub && !c.question && c.finite !== null) {
      const vf = c.chunks.slice(0, c.vorfeld).flat();
      const mids = c.chunks.slice(c.vorfeld);
      mids.forEach((m, i) => {
        if (!frontable(words, m) || !vf.length) return;
        if (isCorrelate(words, vf)) return;
        const rest = mids.filter((_, j) => j !== i);
        replace(rebuildMain(words, c, m, rest, vf), "vorfeld");
      });
      for (const sw of swapMittelfeld(words, c.chunks, c.vorfeld)) {
        replace(
          {
            ...c,
            words: [...c.lead, ...sw.slice(0, c.vorfeld).flat(), c.finite, ...sw.slice(c.vorfeld).flat(), ...c.bracket],
            chunks: sw,
          },
          "mittelfeld",
        );
      }
    }
    if (c.type === "sub" && c.finite !== null) {
      for (const sw of swapMittelfeld(words, c.chunks, 0)) {
        replace({ ...c, words: [...c.lead, ...sw.flat(), ...c.bracket, c.finite], chunks: sw }, "mittelfeld");
      }
    }
  });

  if (clauses.length === 2) {
    const [a, b] = clauses as [Clause, Clause];
    if (
      a.type === "main" &&
      !a.afterSub &&
      !a.question &&
      a.finite !== null &&
      b.type === "sub" &&
      SWAPPABLE.has(b.subordinator ?? "")
    ) {
      out.push(makeRef([b, toAfterSub(words, a)], "clause-swap", end));
    }
    if (a.type === "sub" && SWAPPABLE.has(a.subordinator ?? "") && b.type === "main" && b.afterSub) {
      const main = fromAfterSub(words, b);
      if (main) out.push(makeRef([main, a], "clause-swap", end));
    }
  }
  return out;
}

function isCorrelate(words: Token[], vf: number[]): boolean {
  const t = words[vf[0] as number];
  return !!t && (CORRELATES.has(t.lower) || isConnector(t.lower));
}

export function identityReference(words: Token[], boundaries: Map<number, string>): Reference {
  const order = words.map((_, i) => i);
  return { clauses: analyse(words, order, boundaries), order, boundaries, kind: "identity" };
}

/** Number of pairs in different relative order (Kendall tau distance) between learner order and a reference. */
export function kendall(learner: number[], ref: number[]): number {
  const pos = new Map(ref.map((v, i) => [v, i]));
  const seq = learner.filter((v) => pos.has(v)).map((v) => pos.get(v) as number);
  let d = 0;
  for (let i = 0; i < seq.length; i++)
    for (let j = i + 1; j < seq.length; j++) if ((seq[i] as number) > (seq[j] as number)) d++;
  return d;
}

export function sameOrder(learner: number[], ref: number[]): boolean {
  const present = new Set(learner);
  const r = ref.filter((v) => present.has(v));
  const l = learner.filter((v) => ref.includes(v));
  return r.length === l.length && r.every((v, i) => v === l[i]);
}

export type OrderIssue =
  | { tag: "WORTSTELLUNG.V2"; variant: "default" | "after-sub"; at: number }
  | { tag: "WORTSTELLUNG.VERBENDE"; variant: "default" | "bracket" | "cluster"; at: number }
  | { tag: "WORTSTELLUNG.FRAGE"; variant: "default" | "w"; at: number }
  | { tag: "WORTSTELLUNG.MITTELFELD"; variant: "default" | "pronoun"; at: number; weak: boolean }
  | { tag: "NEGATION"; variant: "position"; at: number }
  | { tag: "VERB.TRENNBAR"; variant: "position"; at: number };

/** Finds the word-order violations of the learner order (expected indices) against a reference structure. */
export function diagnose(words: Token[], ref: Reference, learner: number[]): OrderIssue[] {
  const pos = new Map(learner.map((v, i) => [v, i]));
  const issues: OrderIssue[] = [];
  for (const c of ref.clauses) {
    const present = c.words.filter((w) => pos.has(w));
    const lo = [...present].sort((a, b) => (pos.get(a) as number) - (pos.get(b) as number));
    if (lo.every((v, i) => v === present[i])) continue;
    const issue = diagnoseClause(words, c, lo, pos);
    if (issue) issues.push(issue);
  }
  if (issues.length === 0 && !sameOrder(learner, ref.order)) {
    const firstOff = learner.find((v, i) => {
      const r = ref.order.filter((x) => pos.has(x));
      return r[i] !== v;
    });
    if (firstOff !== undefined)
      issues.push({ tag: "WORTSTELLUNG.MITTELFELD", variant: "default", at: firstOff, weak: true });
  }
  return issues;
}

function diagnoseClause(words: Token[], c: Clause, lo: number[], pos: Map<number, number>): OrderIssue | null {
  const has = (i: number | null): i is number => i !== null && pos.has(i);
  const leadN = c.lead.filter((i) => pos.has(i)).length;
  if (c.type === "sub") {
    if (has(c.finite) && lo[lo.length - 1] !== c.finite)
      return { tag: "WORTSTELLUNG.VERBENDE", variant: "default", at: c.finite };
    const cl = c.bracket.filter((i) => pos.has(i));
    if (cl.length) {
      const tail = lo.slice(lo.length - 1 - cl.length, lo.length - 1);
      if (!cl.every((v, i) => tail[i] === v)) {
        const at = cl.find((v, i) => tail[i] !== v) ?? (cl[0] as number);
        return { tag: "WORTSTELLUNG.VERBENDE", variant: "cluster", at };
      }
    }
    return mittelfeld(words, c, lo, 0);
  }
  if (!has(c.finite)) return mittelfeld(words, c, lo, 0);
  const fAt = lo.indexOf(c.finite);
  if (c.type === "main-v1" || c.afterSub) {
    if (fAt !== leadN) {
      return c.type === "main-v1"
        ? { tag: "WORTSTELLUNG.FRAGE", variant: "default", at: c.finite }
        : { tag: "WORTSTELLUNG.V2", variant: "after-sub", at: c.finite };
    }
  } else if (c.type === "main-w") {
    const w = c.chunks[0] ?? [];
    const pre = lo.slice(leadN, fAt);
    if (pre.length !== w.length || !w.every((v, i) => pre[i] === v))
      return { tag: "WORTSTELLUNG.FRAGE", variant: "w", at: c.finite };
  } else {
    const pre = lo.slice(leadN, fAt).filter((i) => !c.lead.includes(i));
    const isChunk = c.chunks.some((ch) => {
      const p = ch.filter((i) => pos.has(i));
      return p.length > 0 && p.length === pre.length && p.every((v, i) => pre[i] === v);
    });
    if (!isChunk)
      return { tag: c.question ? "WORTSTELLUNG.FRAGE" : "WORTSTELLUNG.V2", variant: "default", at: c.finite };
  }
  const br = c.bracket.filter((i) => pos.has(i));
  if (br.length) {
    const tail = lo.slice(lo.length - br.length);
    if (!br.every((v, i) => tail[i] === v)) {
      const lastB = br[br.length - 1] as number;
      if (isSeparableParticle(tokAt(words, lastB).lower) && tail[tail.length - 1] !== lastB) {
        return { tag: "VERB.TRENNBAR", variant: "position", at: lastB };
      }
      const at = br.find((v, i) => tail[i] !== v) ?? (br[0] as number);
      return { tag: "WORTSTELLUNG.VERBENDE", variant: "bracket", at };
    }
  }
  return mittelfeld(words, c, lo, c.type === "main" && !c.afterSub ? c.vorfeld : 0);
}

function mittelfeld(words: Token[], c: Clause, lo: number[], skip: number): OrderIssue | null {
  const pos = new Map(lo.map((v, i) => [v, i]));
  const chunks = c.chunks.slice(skip).filter((ch) => ch.some((i) => pos.has(i)));
  const first = (ch: number[]) => Math.min(...ch.filter((i) => pos.has(i)).map((i) => pos.get(i) as number));
  for (let i = 0; i < chunks.length; i++) {
    for (let j = i + 1; j < chunks.length; j++) {
      const a = chunks[i] as number[];
      const b = chunks[j] as number[];
      if (first(a) < first(b)) continue;
      // a came before b in the reference, but after it in the learner's answer
      if (isPronChunk(words, a))
        return { tag: "WORTSTELLUNG.MITTELFELD", variant: "pronoun", at: a[0] as number, weak: false };
      if (isNegChunk(words, a) || isNegChunk(words, b)) {
        const n = isNegChunk(words, a) ? a : b;
        return { tag: "NEGATION", variant: "position", at: n[0] as number };
      }
      return { tag: "WORTSTELLUNG.MITTELFELD", variant: "default", at: b[0] as number, weak: true };
    }
  }
  return null;
}
