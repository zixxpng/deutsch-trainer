// Declension tables ported from the legacy Kasus engine (legacy/src/js/10-tables.js and the determiner
// list in legacy/src/data/kasus.js). Rows: Nominativ, Akkusativ, Dativ, Genitiv. Columns: m, f, n, Plural.

export type Case = "N" | "A" | "D" | "G";
export type GenderNum = "m" | "f" | "n" | "p";

export const CASES: Case[] = ["N", "A", "D", "G"];
export const GENDER_NUMS: GenderNum[] = ["m", "f", "n", "p"];

export const CASE_NAMES: Record<Case, string> = { N: "Nominativ", A: "Akkusativ", D: "Dativ", G: "Genitiv" };
export const GENDER_NAMES: Record<GenderNum, string> = { m: "maskulin", f: "feminin", n: "neutral", p: "Plural" };
export const GENDER_ARTICLE: Record<"m" | "f" | "n", string> = { m: "der", f: "die", n: "das" };

type Table = [string, string, string, string][];

/** Definite article. */
export const DER: Table = [
  ["der", "die", "das", "die"],
  ["den", "die", "das", "die"],
  ["dem", "der", "dem", "den"],
  ["des", "der", "des", "der"],
];
/** Signal endings (der-words: dieser, jeder, alle …). */
export const SIG: Table = [
  ["er", "e", "es", "e"],
  ["en", "e", "es", "e"],
  ["em", "er", "em", "en"],
  ["es", "er", "es", "er"],
];
/** Endings of ein-words (ein, kein, mein …); "" = no ending. */
export const EIN: Table = [
  ["", "e", "", "e"],
  ["en", "e", "", "e"],
  ["em", "er", "em", "en"],
  ["es", "er", "es", "er"],
];
/** Strong adjective endings (no article). */
export const STRONG: Table = [
  ["er", "e", "es", "e"],
  ["en", "e", "es", "e"],
  ["em", "er", "em", "en"],
  ["en", "er", "en", "er"],
];

const ci = (c: Case) => CASES.indexOf(c);
const gi = (g: GenderNum) => GENDER_NUMS.indexOf(g);

/** Weak adjective ending after a der-word: -e in Nom. Sg. and Akk. f/n Sg., otherwise -en. */
export function weakEnd(c: Case, g: GenderNum): "e" | "en" {
  const c0 = ci(c);
  const g0 = gi(g);
  return g0 < 3 && (c0 === 0 || (c0 === 1 && g0 > 0)) ? "e" : "en";
}

export type DetGroup = "der" | "ein" | "null";

interface DetFamily {
  id: string;
  group: DetGroup;
  stem: string;
  table: Table | "definite";
  sgOnly?: boolean;
  plOnly?: boolean;
}

const FAMILIES: DetFamily[] = [
  { id: "der", group: "der", stem: "", table: "definite" },
  { id: "dies", group: "der", stem: "dies", table: SIG },
  { id: "jed", group: "der", stem: "jed", table: SIG, sgOnly: true },
  { id: "jen", group: "der", stem: "jen", table: SIG },
  { id: "manch", group: "der", stem: "manch", table: SIG },
  { id: "welch", group: "der", stem: "welch", table: SIG },
  { id: "solch", group: "der", stem: "solch", table: SIG },
  { id: "all", group: "der", stem: "all", table: SIG, plOnly: true },
  { id: "ein", group: "ein", stem: "ein", table: EIN, sgOnly: true },
  { id: "kein", group: "ein", stem: "kein", table: EIN },
  { id: "mein", group: "ein", stem: "mein", table: EIN },
  { id: "dein", group: "ein", stem: "dein", table: EIN },
  { id: "sein", group: "ein", stem: "sein", table: EIN },
  { id: "ihr", group: "ein", stem: "ihr", table: EIN },
  { id: "unser", group: "ein", stem: "unser", table: EIN },
  { id: "euer", group: "ein", stem: "eur", table: EIN },
  { id: "viel", group: "null", stem: "viel", table: SIG, plOnly: true },
  { id: "einig", group: "null", stem: "einig", table: SIG, plOnly: true },
  { id: "wenig", group: "null", stem: "wenig", table: SIG, plOnly: true },
  { id: "mehrer", group: "null", stem: "mehrer", table: SIG, plOnly: true },
];

export interface DetCell {
  family: string;
  group: DetGroup;
  case: Case;
  gender: GenderNum;
}

const CELLS = new Map<string, DetCell[]>();

for (const fam of FAMILIES) {
  for (const c of CASES) {
    for (const g of GENDER_NUMS) {
      if (fam.sgOnly && g === "p") continue;
      if (fam.plOnly && g !== "p") continue;
      const form =
        fam.table === "definite" ? (DER[ci(c)]?.[gi(g)] ?? "") : fam.stem + (fam.table[ci(c)]?.[gi(g)] ?? "");
      const list = CELLS.get(form) ?? [];
      list.push({ family: fam.id, group: fam.group, case: c, gender: g });
      CELLS.set(form, list);
    }
  }
}
// "euer" keeps its e when there is no ending.
for (const c of [
  { case: "N", gender: "m" },
  { case: "N", gender: "n" },
  { case: "A", gender: "n" },
] as const) {
  const list = CELLS.get("euer") ?? [];
  list.push({ family: "euer", group: "ein", ...c });
  CELLS.set("euer", list);
}
CELLS.delete("eur");

/** All (case, gender) cells a determiner form can stand for; empty if it is not a determiner. */
export function detCells(formLower: string): DetCell[] {
  return CELLS.get(formLower) ?? [];
}

export function isDeterminerForm(formLower: string): boolean {
  return CELLS.has(formLower);
}

export function detFamily(formLower: string): string | null {
  return detCells(formLower)[0]?.family ?? null;
}

/** The form of a determiner family for a cell, e.g. ("kein", "A", "m") → "keinen". */
export function detForm(family: string, c: Case, g: GenderNum): string | null {
  const fam = FAMILIES.find((f) => f.id === family);
  if (!fam) return null;
  if (fam.table === "definite") return DER[ci(c)]?.[gi(g)] ?? null;
  if (fam.id === "euer" && fam.table[ci(c)]?.[gi(g)] === "") return "euer";
  return fam.stem + (fam.table[ci(c)]?.[gi(g)] ?? "");
}

/** Expected adjective ending after a determiner (or without one) and why. */
export function adjectiveEnding(
  family: string | null,
  c: Case,
  g: GenderNum,
): { ending: string; mode: "weak" | "strong" | "mixed" } {
  const fam = family ? FAMILIES.find((f) => f.id === family) : undefined;
  if (!fam || fam.group === "null") {
    return { ending: STRONG[ci(c)]?.[gi(g)] ?? "en", mode: "strong" };
  }
  if (fam.group === "der") return { ending: weakEnd(c, g), mode: "weak" };
  const own = EIN[ci(c)]?.[gi(g)] ?? "";
  return own === ""
    ? { ending: STRONG[ci(c)]?.[gi(g)] ?? "en", mode: "mixed" }
    : { ending: weakEnd(c, g), mode: "weak" };
}
