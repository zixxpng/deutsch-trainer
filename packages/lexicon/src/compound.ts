// Compound splitting (WS-12 12.4): "Wohnungssuche" → wohnung(s) + suche, when the full word is not in the lexicon.
//
// Self-contained (no imports) so the build pipeline can load it with Node's type stripping for its coverage check.
// The caller decides what counts as a word through `known`; this module only proposes splits.

/** Where a part sits: the last part is the head (it decides gender and word class), the others modify it. */
export type PartRole = "head" | "modifier" | "stem";

export interface CompoundPart {
  /** The part as written inside the compound, lowercase ("wohnungs"). */
  surface: string;
  /** The spelling to look up ("wohnung", or "wohnen" for the verb stem "wohn"). */
  lookup: string;
  role: PartRole;
}

export interface CompoundOptions {
  /** Shortest part (default 3: Eis-bär, Tee-kanne). */
  minPart?: number;
  /** Most parts (default 4: Bundes-verfassungs-gericht-s…). */
  maxParts?: number;
}

/** Linking elements (Fugenelemente) at the end of a modifier, tried longest first. */
const LINKS = ["ens", "es", "en", "er", "ns", "s", "n", "e"];

type Known = (spelling: string, role: PartRole) => boolean | Promise<boolean>;

/**
 * Split a lowercase word into known parts, preferring the longest head (the rightmost part carries the meaning
 * class: Haus-tür is a door). Returns null when no split into known parts exists.
 */
export async function splitCompound(
  word: string,
  known: Known,
  options: CompoundOptions = {},
): Promise<CompoundPart[] | null> {
  const minPart = options.minPart ?? 3;
  const maxParts = options.maxParts ?? 4;
  const lower = word.toLowerCase();

  const modifier = async (left: string): Promise<CompoundPart | null> => {
    if (await known(left, "modifier")) return { surface: left, lookup: left, role: "modifier" };
    for (const link of LINKS) {
      const base = left.slice(0, -link.length);
      if (left.endsWith(link) && base.length >= minPart && (await known(base, "modifier"))) {
        return { surface: left, lookup: base, role: "modifier" };
      }
    }
    // Verb stems: Wohn-mobil (wohnen), Schreib-tisch (schreiben), Wechsel-kurs (wechseln).
    for (const ending of ["en", "n"]) {
      if (await known(left + ending, "stem")) return { surface: left, lookup: left + ending, role: "stem" };
    }
    return null;
  };

  const split = async (rest: string, partsLeft: number): Promise<CompoundPart[] | null> => {
    if (partsLeft < 2) return null;
    for (let i = minPart; i <= rest.length - minPart; i++) {
      const left = rest.slice(0, i);
      const right = rest.slice(i);
      const mod = await modifier(left);
      if (!mod) continue;
      if (await known(right, "head")) return [mod, { surface: right, lookup: right, role: "head" }];
      const tail = await split(right, partsLeft - 1);
      if (tail) return [mod, ...tail];
    }
    return null;
  };

  if (lower.length < minPart * 2) return null;
  return split(lower, maxParts);
}
