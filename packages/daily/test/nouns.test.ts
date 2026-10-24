import type { LexEntry, Lexicon } from "@dt/core";
import { describe, expect, it } from "vitest";
import { findNouns, suffixGender, withLexicon } from "../src/articles/nouns.js";
import { EASY } from "./fixtures.js";

const genderOf = (text: string, noun: string) => findNouns(text).find((n) => n.lemma === noun)?.gender;
const has = (text: string, noun: string) => findNouns(text).some((n) => n.lemma === noun);

describe("noun genders from the text", () => {
  // The cases the first version of this branch got wrong.
  it("never reads a dative or genitive feminine as masculine", () => {
    expect(genderOf("Wir wohnen in der Nähe.", "Nähe")).toBeUndefined();
    expect(genderOf("Das ist gut für der Medizin Fortschritt.", "Medizin")).toBeUndefined();
    expect(genderOf("Die Kosten der Programmierung steigen.", "Programmierung")).toBe("f");
  });

  it("never reads a plural as feminine", () => {
    expect(genderOf("Die Händler bauen auf.", "Händler")).toBeUndefined();
  });

  it("never guesses neuter for an unknown noun", () => {
    expect(genderOf("Wir parken auf dem Parkplatz.", "Parkplatz")).toBeUndefined();
  });

  it("gives no gender to nouns seen only in inflected forms", () => {
    expect(genderOf("Die Mitte des Landes ist flach.", "Landes")).toBeUndefined();
    expect(genderOf("Wir helfen den Kindern.", "Kindern")).toBeUndefined();
    expect(genderOf("Das Land ist groß. Die Mitte des Landes ist flach.", "Land")).toBe("n");
  });

  it("skips adjectives in names and name particles", () => {
    expect(has("Das war vor der Französischen Revolution.", "Französischen")).toBe(false);
    expect(has("Das Haus baute Mies van der Rohe.", "Rohe")).toBe(false);
  });

  it("uses unambiguous determiners and combines occurrences", () => {
    expect(genderOf("Das Kind spielt.", "Kind")).toBe("n");
    expect(genderOf("Sie hat eine Katze.", "Katze")).toBe("f");
    expect(genderOf("Der Bahnhof ist alt. Wir treffen uns vor dem Bahnhof.", "Bahnhof")).toBe("m");
    expect(genderOf("Die große Stadt schläft nie. Er wohnt in einer Stadt.", "Stadt")).toBe("f");
    // "das Mädchen" and the plural "die Mädchen" contradict each other: no gender rather than a guess.
    expect(genderOf("Das Mädchen lacht. Die Mädchen lachen.", "Mädchen")).toBeUndefined();
  });

  it("lets a reliable suffix decide only between what the determiners allow", () => {
    expect(suffixGender("Zeitung")).toBe("f");
    expect(suffixGender("Absprung")).toBeUndefined();
    expect(suffixGender("Frühling")).toBe("m");
    expect(suffixGender("Haus")).toBeUndefined();
    expect(genderOf("Er liest die Zeitung.", "Zeitung")).toBe("f");
    expect(genderOf("Wir lachen über den Frühling.", "Frühling")).toBeUndefined();
  });

  it("finds the right nouns in a longer text", () => {
    const found = Object.fromEntries(findNouns(EASY).map((n) => [n.lemma, n.gender]));
    expect(found.Stadt).toBe("f");
    expect(found.Markt).toBe("m");
    expect(found.Zeitung).toBe("f");
    expect(found.Händlerin).toBe("f");
    expect(found.Händler).toBeUndefined();
    expect(found.Rathaus).toBeUndefined();
    const markt = findNouns(EASY).find((n) => n.lemma === "Markt");
    expect(markt?.count).toBe(3);
    expect(markt?.example).toContain("Markt");
  });
});

describe("lexicon", () => {
  const entry = (lemma: string, gender: LexEntry["gender"], glosses: Record<string, string[]>): LexEntry => ({
    lemma,
    pos: "noun",
    gender,
    plural: `${lemma}e`,
    glosses,
    source: { kind: "external", license: "CC-BY-SA", attribution: "Test", sourceUrl: "https://example.org" },
  });
  const lexicon: Lexicon = {
    lookup: async (form) => {
      if (form === "Parkplatz") return [entry("Parkplatz", "m", { en: ["car park"] })];
      if (form === "Fehler") throw new Error("offline");
      return [];
    },
  };

  it("adds gender, meaning and plural where it knows the word, and keeps the rest", async () => {
    const nouns = findNouns("Wir parken auf dem Parkplatz. Das Kind spielt. Der Fehler passiert.");
    const out = await withLexicon(nouns, lexicon, "en");
    const parkplatz = out.find((n) => n.lemma === "Parkplatz");
    expect(parkplatz).toMatchObject({ gender: "m", meaning: "car park", plural: "Parkplatze" });
    expect(out.find((n) => n.lemma === "Kind")?.gender).toBe("n");
    expect(out.find((n) => n.lemma === "Fehler")?.gender).toBeUndefined();
  });

  it("merges inflected forms into the lemma it names", async () => {
    const lex: Lexicon = {
      lookup: async (form) => (form === "Landes" || form === "Land" ? [entry("Land", "n", {})] : []),
    };
    const out = await withLexicon(findNouns("Das Land ist groß. Die Mitte des Landes ist flach."), lex, "en");
    expect(out.filter((n) => n.lemma === "Land")).toHaveLength(1);
    expect(out.find((n) => n.lemma === "Land")?.count).toBe(2);
  });
});
