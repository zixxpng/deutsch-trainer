// Nouns of a text with their gender, found without a lexicon (WS-05 task 5.4).
//
// A determiner tells the case as well as the gender: "der Nähe" is feminine (dative), "die Händler" is a plural.
// So each determiner only narrows the possible genders, every occurrence of the noun narrows them further, and a
// gender is given only when one is left (or a reliable suffix decides between the rest). When the evidence is not
// enough the gender stays unknown: a noun without a gender is never quizzed, because a wrong article taught as right
// is worse than one item fewer. The lexicon (WS-12) overrides all of this where it knows the word.

import type { LexEntry, Lexicon } from "@dt/core";
import { splitSentences } from "./text.js";

export type Gender = "m" | "f" | "n";
type Reading = Gender | "pl";

/** Every gender (or plural) a determiner directly before a noun allows, across all cases. */
const DETERMINERS: Record<string, readonly Reading[]> = {
  der: ["m", "f", "pl"],
  die: ["f", "pl"],
  das: ["n"],
  dem: ["m", "n"],
  den: ["m", "pl"],
  des: ["m", "n"],
  ein: ["m", "n"],
  eine: ["f"],
  einen: ["m"],
  einem: ["m", "n"],
  eines: ["m", "n"],
  einer: ["f"],
};

/** Determiners after which the noun stands in its dictionary form for that gender (feminine nouns never inflect). */
const BASE_FORM: Record<Gender, ReadonlySet<string>> = {
  m: new Set(["der", "ein"]),
  f: new Set(["die", "der", "eine", "einer"]),
  n: new Set(["das", "ein"]),
};

const FEMININE = /(?:ung|heit|keit|schaft|tion|sion|tät)$/;
const NOT_FEMININE = /(?:sprung|schwung|dung)$/i;
const MASCULINE = /(?:ismus|ling)$/;

/** The gender a suffix makes almost certain, if any. */
export function suffixGender(noun: string): Gender | undefined {
  if (FEMININE.test(noun) && !NOT_FEMININE.test(noun)) return "f";
  if (MASCULINE.test(noun)) return "m";
  return undefined;
}

export const ARTICLE: Record<Gender, "der" | "die" | "das"> = { m: "der", f: "die", n: "das" };

export interface NounCandidate {
  /** The noun as written after a base-form determiner (its dictionary form); undefined when never seen so. */
  lemma: string;
  gender?: Gender | undefined;
  /** How often the written form occurs in the text. */
  count: number;
  /** The first sentence it occurs in. */
  example: string;
  /** Meaning in the helper language and plural, when a lexicon knows the word. */
  meaning?: string | undefined;
  plural?: string | null | undefined;
}

const TOKEN = /\p{L}+(?:-\p{L}+)*|[^\s\p{L}]/gu;
const isCapitalised = (w: string) => /^\p{Lu}\p{Ll}/u.test(w);
const ADJECTIVE_ENDING = /(?:e|en|er|es|em)$/;
/** Name particles: "Mies van der Rohe", "Walther von der Vogelweide". */
const NAME_PARTICLES = new Set(["van", "von", "de", "zu", "vom"]);

interface Evidence {
  readings: Set<Reading> | null;
  determiners: Set<string>;
  example: string;
}

function resolve(ev: Evidence, noun: string): Gender | undefined {
  const left = ev.readings ? [...ev.readings] : [];
  if (left.length === 0) return undefined;
  const genders = left.filter((r): r is Gender => r !== "pl");
  if (genders.length === 1 && left.length === 1) return genders[0];
  const bySuffix = suffixGender(noun);
  return bySuffix && ev.readings?.has(bySuffix) ? bySuffix : undefined;
}

/**
 * Nouns that follow a determiner (optionally with one adjective between: "die große Stadt"), with the gender the
 * text proves. A gender is only given for a form seen in its dictionary form; nouns seen only in inflected forms
 * ("des Landes", "den Kindern") stay without one, for the lexicon to resolve.
 */
export function findNouns(text: string): NounCandidate[] {
  const evidence = new Map<string, Evidence>();
  for (const sentence of splitSentences(text)) {
    const tokens = sentence.match(TOKEN) ?? [];
    for (let i = 0; i < tokens.length; i++) {
      const det = tokens[i]?.toLowerCase() ?? "";
      const allowed = DETERMINERS[det];
      if (!allowed) continue;
      if (NAME_PARTICLES.has(tokens[i - 1]?.toLowerCase() ?? "")) continue;
      let j = i + 1;
      const next = tokens[j] ?? "";
      if (/^\p{Ll}/u.test(next) && ADJECTIVE_ENDING.test(next)) j++;
      const noun = tokens[j] ?? "";
      if (!isCapitalised(noun) || noun.length < 4) continue;
      // "der Französischen Revolution": a capitalised adjective in a name, the noun comes after it.
      const after = tokens[j + 1] ?? "";
      if (isCapitalised(after) && ADJECTIVE_ENDING.test(noun)) continue;

      // "den" before a plural is the dative plural, whose nouns end in -n or -s ("den Kindern", "den Autos").
      const readings = det === "den" && !/[ns]$/.test(noun) ? allowed.filter((r) => r !== "pl") : allowed;
      const ev = evidence.get(noun) ?? { readings: null, determiners: new Set<string>(), example: sentence };
      ev.readings = ev.readings ? new Set(readings.filter((r) => ev.readings?.has(r))) : new Set(readings);
      ev.determiners.add(det);
      evidence.set(noun, ev);
    }
  }

  const all = text.match(TOKEN) ?? [];
  const out: NounCandidate[] = [];
  for (const [noun, ev] of evidence) {
    const gender = resolve(ev, noun);
    // Keep the written form as the lemma only when it was seen in its dictionary form.
    const base = gender ? [...ev.determiners].some((d) => BASE_FORM[gender].has(d)) : false;
    if (gender && !base) continue;
    out.push({
      lemma: noun,
      gender: base ? gender : undefined,
      count: all.filter((t) => t === noun).length,
      example: ev.example,
    });
  }
  return out;
}

const GENDER_OF: Record<string, Gender> = { m: "m", f: "f", n: "n" };

/**
 * Corrects and completes the candidates with a lexicon: its gender wins, the lemma becomes its dictionary form, and
 * meaning and plural are added. Words the lexicon does not know keep what the text proved.
 */
export async function withLexicon(
  nouns: readonly NounCandidate[],
  lexicon: Lexicon,
  helper: string,
): Promise<NounCandidate[]> {
  const resolved = await Promise.all(
    nouns.map(async (n) => {
      let entries: LexEntry[] = [];
      try {
        entries = await lexicon.lookup(n.lemma);
      } catch {
        return n;
      }
      const e = entries.find((x) => x.pos === "noun");
      if (!e) return n;
      const gloss = (e.glosses as Record<string, string[] | undefined>)[helper]?.[0];
      return {
        ...n,
        lemma: e.lemma,
        gender: e.gender ? GENDER_OF[e.gender] : n.gender,
        ...(gloss ? { meaning: gloss } : {}),
        ...(e.plural !== undefined ? { plural: e.plural } : {}),
      };
    }),
  );
  // "Land" and "Landes" are one entry once the lexicon names the lemma.
  const byLemma = new Map<string, NounCandidate>();
  for (const n of resolved) {
    const prev = byLemma.get(n.lemma);
    byLemma.set(n.lemma, prev ? { ...prev, count: prev.count + n.count } : n);
  }
  return [...byLemma.values()];
}
