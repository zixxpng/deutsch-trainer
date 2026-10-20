// Edit distances used by the German-aware diff (WS-03 task 3.3).

/** Damerau–Levenshtein distance (optimal string alignment: adjacent transpositions count as one edit). */
export function damerauLevenshtein(a: string, b: string): number {
  const A = [...a];
  const B = [...b];
  const m = A.length;
  const n = B.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= m; i++) {
    const row = d[i] as number[];
    const prev = d[i - 1] as number[];
    for (let j = 1; j <= n; j++) {
      const cost = A[i - 1] === B[j - 1] ? 0 : 1;
      let v = Math.min((prev[j] as number) + 1, (row[j - 1] as number) + 1, (prev[j - 1] as number) + cost);
      if (i > 1 && j > 1 && A[i - 1] === B[j - 2] && A[i - 2] === B[j - 1]) {
        v = Math.min(v, ((d[i - 2] as number[])[j - 2] as number) + 1);
      }
      row[j] = v;
    }
  }
  return (d[m] as number[])[n] as number;
}

export type EditKind = "substitution" | "insertion" | "deletion" | "transposition";

export interface EditInfo {
  kind: EditKind;
  /** Position of the edit in the expected word. */
  pos: number;
  /** The inserted or deleted letter repeats a neighbour (doubled or de-doubled consonant/vowel). */
  doubling: boolean;
  /** Length of the differing middle part in the expected word (for two-edit typos). */
  span: number;
}

function commonPrefix(a: string[], b: string[]): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

/**
 * Describes the difference between two words when it is confined to one region.
 * Returns null when the words are equal. `kind` describes a single edit; for larger differences the
 * kind is "substitution" and `span` gives the size of the differing region.
 */
export function describeEdit(expected: string, learner: string): EditInfo | null {
  if (expected === learner) return null;
  const E = [...expected];
  const L = [...learner];
  const p = commonPrefix(E, L);
  let q = 0;
  while (q < E.length - p && q < L.length - p && E[E.length - 1 - q] === L[L.length - 1 - q]) q++;
  const me = E.slice(p, E.length - q);
  const ml = L.slice(p, L.length - q);
  if (me.length === 1 && ml.length === 1) return { kind: "substitution", pos: p, doubling: false, span: 1 };
  if (me.length === 1 && ml.length === 0) {
    const ch = me[0];
    return { kind: "deletion", pos: p, doubling: ch === E[p - 1] || ch === E[p + 1], span: 1 };
  }
  if (me.length === 0 && ml.length === 1) {
    const ch = ml[0];
    return { kind: "insertion", pos: p, doubling: ch === L[p - 1] || ch === L[p + 1], span: 0 };
  }
  if (me.length === 2 && ml.length === 2 && me[0] === ml[1] && me[1] === ml[0]) {
    return { kind: "transposition", pos: p, doubling: false, span: 2 };
  }
  return { kind: "substitution", pos: p, doubling: false, span: me.length };
}

/** Similarity in 0..1 based on the edit distance relative to the longer word. */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const max = Math.max([...a].length, [...b].length);
  return max === 0 ? 1 : 1 - damerauLevenshtein(a, b) / max;
}
