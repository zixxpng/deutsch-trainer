import { describe, expect, it } from "vitest";
import { assemble } from "../src/assemble.ts";
import { frequencyTable } from "../src/frequency.ts";
import { type FormOfCandidate, type LemmaCandidate, normaliseEntry } from "../src/normalise.ts";
import { freqLines, sampleEntries } from "./helpers.ts";

async function candidates() {
  const lemmas: LemmaCandidate[] = [];
  const formOf: FormOfCandidate[] = [];
  for (const e of await sampleEntries()) {
    const n = normaliseEntry(e);
    if (n.kind === "lemma") lemmas.push(n);
    if (n.kind === "form-of") formOf.push(n);
  }
  return { lemmas, formOf };
}

describe("assemble", () => {
  it("numbers homographs and maps every form to its lemmas", async () => {
    const { lemmas, formOf } = await candidates();
    const lex = assemble(lemmas, formOf);
    expect(lex.entries.get("Band:noun")?.gender).toBe("m");
    expect(lex.entries.get("Band:noun:1")?.gender).toBe("n");
    expect(lex.forms.get("band")).toEqual(["Band:noun", "Band:noun:1"]);
    expect(lex.forms.get("bänder")).toEqual(["Band:noun:1"]);
    expect(lex.forms.get("tische")).toEqual(["Tisch:noun"]);
    expect(lex.forms.get("daß")).toEqual(["dass:conj"]);
  });

  it("puts plain readings before split-position readings", async () => {
    const { lemmas, formOf } = await candidates();
    const lex = assemble(lemmas, formOf);
    expect(lex.forms.get("fängt")).toEqual(["fangen:verb", ["anfangen:verb", "an"]]);
    expect(lex.forms.get("fang")).toEqual([["anfangen:verb", "an"]]);
    expect(lex.forms.get("anfängt")).toEqual(["anfangen:verb"]);
    expect(lex.stats.splitRefs).toBeGreaterThan(0);
  });

  it("keeps proper nouns for lookup but never ranks them", async () => {
    const { lemmas, formOf } = await candidates();
    const { counts } = frequencyTable(freqLines(), "counts");
    const lex = assemble(lemmas, formOf, { frequency: counts });
    expect(lex.entries.has("Berlin:noun")).toBe(true);
    expect(lex.entries.has("Musterhausen:noun")).toBe(true);
    expect(lex.entries.get("Berlin:noun")?.frequencyRank).toBeUndefined(); // "berlin" is in the list, still no rank
    expect(lex.entries.get("Berlin:noun")?.level).toBeUndefined();
    expect(lex.forms.get("berlins")).toEqual(["Berlin:noun"]);
    expect(lex.stats.names).toBe(2);
  });

  it("ranks lemmas through their inflected forms and estimates levels", async () => {
    const { lemmas, formOf } = await candidates();
    const { counts } = frequencyTable(freqLines(), "counts");
    const lex = assemble(lemmas, formOf, { frequency: counts, overrides: new Map([["Obst|noun", "A2" as const]]) });
    const rank = (id: string) => lex.entries.get(id)?.frequencyRank;
    // er (9000 + ihn 3000) is the most frequent lemma in the sample.
    expect(rank("er:pron")).toBe(1);
    // Tisch gets tisch (1500) + tische (800); Herz only herz (1100).
    expect(rank("Tisch:noun")).toBeLessThan(rank("Herz:noun") ?? Number.POSITIVE_INFINITY);
    // fängt counts for fangen (plain reading), not for anfangen (split reading).
    expect(rank("fangen:verb")).toBeLessThan(rank("anfangen:verb") ?? Number.POSITIVE_INFINITY);
    // Homographs share one rank.
    expect(rank("Band:noun")).toBe(rank("Band:noun:1"));
    expect(lex.entries.get("Obst:noun")?.level).toBe("A2");
    expect(lex.stats.overridesApplied).toBe(1);
    // All but the two proper nouns and the three lemmas the sample list does not contain.
    expect(lex.stats.ranked).toBe(lex.stats.lemmas - 5);
    for (const id of ["bzw.:other", "usw.:adv", "Mai:noun"]) expect(lex.entries.get(id)?.frequencyRank).toBeUndefined();
  });
});
