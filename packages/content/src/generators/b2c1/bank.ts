// Sentence banks (legacy `bankItem` / `bankMC` in verben.js): every row has a fixed key "<bank id>#<index>", so a
// specific item can be rebuilt for spaced repetition.

import type { Rng } from "@dt/core";
import type { BankRow, McItem } from "./types.js";
import { type GenContext, opts } from "./util.js";

export interface Bank {
  id: string;
  /** Default question when a row has no own question. */
  q: string;
  rows: readonly BankRow[];
}

/** The item for row `i`, or null if the bank has no such row. */
export function bankItem(bank: Bank, i: number, rng: Rng): McItem | null {
  const b = bank.rows[i];
  if (!b) return null;
  const it: McItem = {
    t: "mc",
    q: b[4] || bank.q,
    s: b[0],
    o: opts(rng, b[1], b[2]),
    a: b[1],
    ex: b[3],
    k: `${bank.id}#${i}`,
    bank: bank.id,
    bi: i,
  };
  if (!/___/.test(b[0])) it.full = b[1];
  return it;
}

/** Next item of the bank's deck (every row once before any repeats). */
export function bankDraw(bank: Bank, { rng, decks }: GenContext): McItem {
  const i = decks.next(bank.id, bank.rows.length, rng);
  const it = bankItem(bank, i, rng);
  if (!it) throw new Error(`bank ${bank.id} has no row ${i}`);
  return it;
}
