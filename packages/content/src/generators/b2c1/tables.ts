// Grammar tables (legacy/src/js/10-tables.js). Rows: case (N, A, D, G); columns: gender (m, f, n, plural).

import type { CaseLetter, EndingTable } from "./types.js";

export const CI: Readonly<Record<CaseLetter, number>> = { N: 0, A: 1, D: 2, G: 3 };
export const CN = ["Nominativ", "Akkusativ", "Dativ", "Genitiv"] as const;
export const GN = ["maskulin", "feminin", "neutral", "Plural"] as const;

export const DER: EndingTable = [
  ["der", "die", "das", "die"],
  ["den", "die", "das", "die"],
  ["dem", "der", "dem", "den"],
  ["des", "der", "des", "der"],
];
export const SIG: EndingTable = [
  ["er", "e", "es", "e"],
  ["en", "e", "es", "e"],
  ["em", "er", "em", "en"],
  ["es", "er", "es", "er"],
];
export const EIN: EndingTable = [
  ["", "e", "", "e"],
  ["en", "e", "", "e"],
  ["em", "er", "em", "en"],
  ["es", "er", "es", "er"],
];
export const STRONG: EndingTable = [
  ["er", "e", "es", "e"],
  ["en", "e", "es", "e"],
  ["em", "er", "em", "en"],
  ["en", "er", "en", "er"],
];

/** Weak adjective ending: -e in Nom. Sg. and in Akk. f/n Sg., otherwise -en. */
export const weakEnd = (ci: number, gi: number): string => (gi < 3 && (ci === 0 || (ci === 1 && gi > 0)) ? "e" : "en");

/** Cell of a table; the tables are complete, so a miss is a programming error. */
export function cell(table: EndingTable, ci: number, gi: number): string {
  const v = table[ci]?.[gi];
  if (v === undefined) throw new Error(`table cell ${ci}/${gi} missing`);
  return v;
}
