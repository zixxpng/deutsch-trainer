// All sentence banks with their bank ids and default questions (legacy `bankMC(BANK, id, q)` calls in topics.js), and
// the two decks of the special topics: the pronoun deck (legacy pronNew) and "Meine Fehler" (legacy mineNew).

import type { Bank } from "./bank.js";
import {
  ADJP,
  ALSOB,
  GENF,
  GENP,
  INDEF,
  MODSATZ,
  NEGW,
  NEGWB,
  NOMS,
  NOMV,
  NVV,
  TEXTZ,
  VERGL,
  WER,
} from "./data/buch-b2.js";
import {
  INFZ,
  KON1,
  KON2,
  KONDC1,
  MODALIT,
  MODC1,
  MODPART,
  NVKF,
  NVPE,
  NVTK,
  PASSC1,
  REDE,
  SUBJOBJ,
  WEITERF,
  ZUALS,
} from "./data/buch-c1.js";
import { PR } from "./data/pronomen.js";
import { SATZBAU_BANKS } from "./satzbau.js";
import type { BankRow, McItem } from "./types.js";
import type { GenContext } from "./util.js";
import { VERB_BANKS } from "./verben.js";

const pickRows = (rows: readonly BankRow[], idx: readonly number[]): BankRow[] =>
  idx.map((i) => {
    const r = rows[i];
    if (!r) throw new Error(`bank row ${i} missing`);
    return r;
  });

/** Subjective modal verbs (buch-c1.js): one list, split into claims and assumptions. */
export const MODBEH: readonly BankRow[] = pickRows(MODC1, [0, 1, 2, 7, 8, 9, 11]);
export const MODVER: readonly BankRow[] = pickRows(MODC1, [3, 4, 5, 6, 10, 12]);

const bank = (id: string, rows: readonly BankRow[], q: string): Bank => ({ id, rows, q });

/** Banks by id, in legacy registration order. */
export const BANKS: Readonly<Record<string, Bank>> = Object.fromEntries(
  [
    bank("komp", SATZBAU_BANKS.komp, "Komparativ & Superlativ"),
    bank("es", SATZBAU_BANKS.es, "es: ja oder nein?"),
    bank("k2b", VERB_BANKS.k2b, "Konjunktiv II im Alltag"),
    bank("lassen", VERB_BANKS.lassen, "lassen"),
    bank("umzu", SATZBAU_BANKS.umzu, "um … zu, damit, ohne … zu"),
    bank("mp", SATZBAU_BANKS.mp, "Welche Partikel passt?"),
    bank("negwb", NEGWB, "Negation durch Wortbildung"),
    bank("negw", NEGW, "Welches Negationswort passt?"),
    bank("modbeh", MODBEH, "Behauptung mit sollen / wollen"),
    bank("modver", MODVER, "Vermutung mit Modalverb"),
    bank("vergl", VERGL, "Vergleich: Welches Wort passt?"),
    bank("alsob", ALSOB, "Irrealer Vergleich (Konjunktiv II)"),
    bank("wer", WER, "Relativsatz mit wer"),
    bank("indef", INDEF, "Welches Indefinitpronomen passt?"),
    bank("adjp", ADJP, "Welche Präposition passt?"),
    bank("genp", GENP, "Welche Präposition passt?"),
    bank("genf", GENF, "Genitiv und während"),
    bank("nvv", NVV, "Welches Verb passt?"),
    bank("textz", TEXTZ, "Welches Wort stellt den Zusammenhang her?"),
    bank("modsatz", MODSATZ, "Modalsatz"),
    bank("nomv", NOMV, "Nominalisierung"),
    bank("noms", NOMS, "Nominalisierung"),
    bank("kon1", KON1, "Welcher Konnektor passt?"),
    bank("kon2", KON2, "Welcher Konnektor passt?"),
    bank("rede", REDE, "Redewiedergabe"),
    bank("subjobj", SUBJOBJ, "Subjekt- und Objektsätze"),
    bank("weiterf", WEITERF, "Weiterführender Nebensatz"),
    bank("nvtk", NVTK, "Nominal- und Verbalstil"),
    bank("nvkf", NVKF, "Nominal- und Verbalstil"),
    bank("nvpe", NVPE, "Präpositionalergänzungen"),
    bank("zuals", ZUALS, "Negative Folge"),
    bank("infz", INFZ, "Infinitivsätze"),
    bank("passc1", PASSC1, "Passiv für Fortgeschrittene"),
    bank("modpart", MODPART, "Modales Partizip"),
    bank("kondc1", KONDC1, "Konditionalsätze und Partizipialgruppen"),
    bank("modalit", MODALIT, "Modalitätsverben"),
  ].map((b) => [b.id, b]),
);

// ---------- Pronoun deck (topic "pron") ----------

/** The pronoun item at row `i` (options in data order; the view shuffles them, as legacy pronNew did). */
export function pronounItem(i: number): McItem | null {
  const row = PR[i];
  if (!row) return null;
  const [s, hint, options, answer, ex] = row;
  return {
    t: "mc",
    q: "Welches Pronomen passt?",
    s,
    o: [...options],
    a: answer,
    ex,
    k: `pron#${i}`,
    h: hint,
    bank: "pron",
    bi: i,
  };
}

export function gPron({ rng, decks }: GenContext): McItem {
  const i = decks.next("pron", PR.length, rng);
  const it = pronounItem(i);
  if (!it) throw new Error(`PR ${i} missing`);
  return it;
}
