// Token alignment (WS-03 task 3.3): exact anchors by longest common subsequence, Needleman–Wunsch with a
// German-aware similarity between anchors, then pairing of moved words (same word, other position).

import { damerauLevenshtein } from "./distance.js";
import { isConnector, isDet, isPrep, isPron } from "./german/classes.js";
import { paradigmReadings } from "./german/paradigms.js";
import { CONFUSIONS, NUMBER_WORDS } from "./german/words.js";

export interface AlignItem {
  lower: string;
  fold: string;
}

export interface Pair {
  l: number;
  e: number;
  moved: boolean;
}

export interface Alignment {
  pairs: Pair[];
  extraL: number[];
  missingE: number[];
}

const key = (w: string) => NUMBER_WORDS[w] ?? w;

/** Similarity of two words for alignment (0..1). */
export function pairScore(e: AlignItem, l: AlignItem): number {
  if (key(e.lower) === key(l.lower)) return 1;
  if (e.fold === l.fold) return 0.95;
  if (CONFUSIONS[e.lower]?.[l.lower]) return 0.85;
  const d = damerauLevenshtein(e.lower, l.lower);
  const len = Math.max([...e.lower].length, [...l.lower].length);
  if (d === 1) return 0.85;
  let lcp = 0;
  while (lcp < e.lower.length && e.lower[lcp] === l.lower[lcp]) lcp++;
  const minLen = Math.min(e.lower.length, l.lower.length);
  if (lcp >= 3 && minLen >= 4 && lcp >= minLen - 3) return 0.8;
  if (minLen >= 4 && (e.lower.endsWith(l.lower) || l.lower.endsWith(e.lower))) return 0.8;
  const sameClass =
    (isDet(e.lower) && isDet(l.lower)) ||
    (isPron(e.lower) && isPron(l.lower)) ||
    (isPrep(e.lower) && isPrep(l.lower)) ||
    (isConnector(e.lower) && isConnector(l.lower)) ||
    (paradigmReadings(e.lower).length > 0 && paradigmReadings(l.lower).length > 0);
  if (sameClass) return 0.6;
  if (d === 2 && len >= 6) return 0.6;
  return Math.max(0, 0.5 * (1 - d / Math.max(len, 1)));
}

function lcs(a: string[], b: string[]): [number, number][] {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      const row = dp[i] as number[];
      row[j] =
        a[i] === b[j]
          ? ((dp[i + 1] as number[])[j + 1] as number) + 1
          : Math.max((dp[i + 1] as number[])[j] as number, row[j + 1] as number);
    }
  }
  const out: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push([i, j]);
      i++;
      j++;
    } else if (((dp[i + 1] as number[])[j] as number) >= ((dp[i] as number[])[j + 1] as number)) i++;
    else j++;
  }
  return out;
}

const GAP = 0.6;

function needlemanWunsch(L: AlignItem[], E: AlignItem[], li: number[], ei: number[]): Alignment {
  const m = li.length;
  const n = ei.length;
  const cost: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i + j) * GAP),
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const s = 1 - pairScore(E[ei[j - 1] as number] as AlignItem, L[li[i - 1] as number] as AlignItem);
      const row = cost[i] as number[];
      row[j] = Math.min(
        ((cost[i - 1] as number[])[j - 1] as number) + s,
        ((cost[i - 1] as number[])[j] as number) + GAP,
        (row[j - 1] as number) + GAP,
      );
    }
  }
  const pairs: Pair[] = [];
  const extraL: number[] = [];
  const missingE: number[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    const c = (cost[i] as number[])[j] as number;
    if (i > 0 && j > 0) {
      const s = 1 - pairScore(E[ei[j - 1] as number] as AlignItem, L[li[i - 1] as number] as AlignItem);
      if (Math.abs(c - (((cost[i - 1] as number[])[j - 1] as number) + s)) < 1e-9) {
        pairs.push({ l: li[i - 1] as number, e: ei[j - 1] as number, moved: false });
        i--;
        j--;
        continue;
      }
    }
    if (i > 0 && Math.abs(c - (((cost[i - 1] as number[])[j] as number) + GAP)) < 1e-9) {
      extraL.push(li[i - 1] as number);
      i--;
    } else {
      missingE.push(ei[j - 1] as number);
      j--;
    }
  }
  return { pairs: pairs.reverse(), extraL: extraL.reverse(), missingE: missingE.reverse() };
}

/** Aligns learner items with expected items. */
export function align(L: AlignItem[], E: AlignItem[]): Alignment {
  const lk = L.map((t) => key(t.lower));
  const ek = E.map((t) => key(t.lower));
  const anchors = lcs(lk, ek);
  const pairs: Pair[] = anchors.map(([l, e]) => ({ l, e, moved: false }));
  const usedL = new Set(anchors.map(([l]) => l));
  const usedE = new Set(anchors.map(([, e]) => e));
  // the same word at another position: a moved word, not a substitution
  for (let l = 0; l < L.length; l++) {
    if (usedL.has(l)) continue;
    let best = -1;
    for (let e = 0; e < E.length; e++) {
      if (usedE.has(e) || ek[e] !== lk[l]) continue;
      if (best < 0 || Math.abs(e - l) < Math.abs(best - l)) best = e;
    }
    if (best >= 0) {
      pairs.push({ l, e: best, moved: true });
      usedL.add(l);
      usedE.add(best);
    }
  }
  // similarity alignment of the rest, segment by segment between anchors
  let extraL: number[] = [];
  let missingE: number[] = [];
  const bounds: [number, number][] = [[-1, -1], ...anchors, [L.length, E.length]];
  for (let k = 0; k + 1 < bounds.length; k++) {
    const [l0, e0] = bounds[k] as [number, number];
    const [l1, e1] = bounds[k + 1] as [number, number];
    const li: number[] = [];
    const ei: number[] = [];
    for (let x = l0 + 1; x < l1; x++) if (!usedL.has(x)) li.push(x);
    for (let y = e0 + 1; y < e1; y++) if (!usedE.has(y)) ei.push(y);
    if (!li.length && !ei.length) continue;
    const nw = needlemanWunsch(L, E, li, ei);
    pairs.push(...nw.pairs);
    extraL.push(...nw.extraL);
    missingE.push(...nw.missingE);
  }
  // near-identical words elsewhere (umlaut, typo): moved as well
  for (const threshold of [0.95, 0.85]) {
    for (const x of [...extraL]) {
      let best = -1;
      let bestScore = threshold;
      for (const y of missingE) {
        const s = pairScore(E[y] as AlignItem, L[x] as AlignItem);
        if (s >= bestScore) {
          bestScore = s;
          best = y;
        }
      }
      if (best >= 0) {
        pairs.push({ l: x, e: best, moved: true });
        extraL = extraL.filter((v) => v !== x);
        missingE = missingE.filter((v) => v !== best);
      }
    }
  }
  pairs.sort((a, b) => a.l - b.l);
  untangleRepeats(pairs, lk, ek);
  return { pairs, extraL: extraL.sort((a, b) => a - b), missingE: missingE.sort((a, b) => a - b) };
}

function inversions(pairs: Pair[]): number {
  let d = 0;
  for (let i = 0; i < pairs.length; i++) {
    for (let j = i + 1; j < pairs.length; j++) if ((pairs[i] as Pair).e > (pairs[j] as Pair).e) d++;
  }
  return d;
}

/** A word paired with a different word while its exact twin is paired elsewhere: swap partners. */
function untangleRepeats(pairs: Pair[], lk: string[], ek: string[]): void {
  let improved = true;
  let guard = 0;
  while (improved && guard++ < 20) {
    improved = false;
    // a repeated word paired with the wrong partner: swap with an exact match elsewhere
    for (let i = 0; i < pairs.length; i++) {
      for (let j = 0; j < pairs.length; j++) {
        if (i === j) continue;
        const p = pairs[i] as Pair;
        const q = pairs[j] as Pair;
        if (lk[p.l] === ek[q.e] && lk[q.l] === ek[p.e] && lk[p.l] !== ek[p.e]) {
          const before = inversions(pairs);
          [p.e, q.e] = [q.e, p.e];
          if (inversions(pairs) <= before) improved = true;
          else [p.e, q.e] = [q.e, p.e];
        }
      }
    }
  }
}
