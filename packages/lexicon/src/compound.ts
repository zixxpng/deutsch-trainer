// Compound splitting (WS-12 12.4): "Wohnungssuche" → wohnung(s) + suche, when the full word is not in the lexicon.
//
// Self-contained (no imports). The caller decides what counts as a word through `known`; this module only proposes
// splits. Fewer parts win (Kartoffel + Sorten, not Kar + Töff + El + Ort); among splits with the same number of
// parts the longest head wins (the rightmost part carries the meaning class: Haus-tür is a door).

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
  /** Shortest part in a two-part compound (default 3: Eis-bär, Tee-kanne). */
  minPart?: number;
  /** Shortest part when there are three or more parts (default 4), which keeps out chains of short words. */
  minPartMany?: number;
  /** Most parts (default 4: Bundes-verfassungs-gericht-s…). */
  maxParts?: number;
}

/** Linking elements (Fugenelemente) at the end of a modifier, tried longest first. */
const LINKS = ["ens", "es", "en", "er", "ns", "s", "n", "e"];

type Known = (spelling: string, role: PartRole) => boolean | Promise<boolean>;

/** Split a word into known parts, or null when no split into known parts exists. */
export async function splitCompound(
  word: string,
  known: Known,
  options: CompoundOptions = {},
): Promise<CompoundPart[] | null> {
  const minPart = options.minPart ?? 3;
  const minPartMany = Math.max(minPart, options.minPartMany ?? 4);
  const maxParts = options.maxParts ?? 4;
  const lower = word.toLowerCase();

  const modifier = async (left: string, min: number): Promise<CompoundPart | null> => {
    if (await known(left, "modifier")) return { surface: left, lookup: left, role: "modifier" };
    for (const link of LINKS) {
      const base = left.slice(0, -link.length);
      if (left.endsWith(link) && base.length >= min && (await known(base, "modifier"))) {
        return { surface: left, lookup: base, role: "modifier" };
      }
    }
    // Verb stems: Wohn-mobil (wohnen), Schreib-tisch (schreiben), Wechsel-kurs (wechseln).
    for (const ending of ["en", "n"]) {
      if (await known(left + ending, "stem")) return { surface: left, lookup: left + ending, role: "stem" };
    }
    return null;
  };

  /** Exactly `parts` parts, each at least `min` letters long. */
  const split = async (rest: string, parts: number, min: number): Promise<CompoundPart[] | null> => {
    if (parts === 1) {
      return rest.length >= min && (await known(rest, "head")) ? [{ surface: rest, lookup: rest, role: "head" }] : null;
    }
    for (let i = min; i <= rest.length - min * (parts - 1); i++) {
      const mod = await modifier(rest.slice(0, i), min);
      if (!mod) continue;
      const tail = await split(rest.slice(i), parts - 1, min);
      if (tail) return [mod, ...tail];
    }
    return null;
  };

  for (let parts = 2; parts <= maxParts; parts++) {
    const min = parts === 2 ? minPart : minPartMany;
    if (lower.length < min * parts) break;
    const found = await split(lower, parts, min);
    if (found) return found;
  }
  return null;
}
