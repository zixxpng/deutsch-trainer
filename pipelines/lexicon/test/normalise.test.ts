import { describe, expect, it } from "vitest";
import { KaikkiEntrySchema } from "../src/kaikki.ts";
import { type LemmaCandidate, cleanGloss, governmentFrom, normaliseEntry } from "../src/normalise.ts";
import { sampleEntry } from "./helpers.ts";

async function lemma(word: string, pos?: string, nth = 0): Promise<LemmaCandidate> {
  const n = normaliseEntry(await sampleEntry(word, pos, nth));
  if (n.kind !== "lemma") throw new Error(`${word} normalised to ${n.kind}`);
  return n;
}

describe("nouns", () => {
  it("reads gender, plural, genitive, IPA, glosses and an example", async () => {
    const { data } = await lemma("Tisch");
    expect(data).toEqual({
      lemma: "Tisch",
      pos: "noun",
      gender: "m",
      plural: "Tische",
      genitive: "Tisches",
      ipa: "/tɪʃ/",
      glosses: { en: ["piece of furniture with a flat top on legs", "a meal, as in being at the table"] },
      examples: [{ de: "Das Buch liegt auf dem Tisch.", en: "The book is on the table." }],
    });
  });

  it("falls back to the head expansion and the declension table when head forms are missing", async () => {
    const { data } = await lemma("Herz");
    expect(data.gender).toBe("n");
    expect(data.plural).toBe("Herzen");
    expect(data.genitive).toBe("Herzens");
  });

  it("marks plural-only and singular-only nouns", async () => {
    const leute = await lemma("Leute");
    expect(leute.data.gender).toBeUndefined();
    expect(leute.data.plural).toBe("Leute");
    const obst = await lemma("Obst");
    expect(obst.data.gender).toBe("n");
    expect(obst.data.plural).toBeNull();
  });

  it("keeps homographs apart", async () => {
    expect((await lemma("Band", "noun", 0)).data).toMatchObject({ gender: "m", plural: "Bände" });
    expect((await lemma("Band", "noun", 1)).data).toMatchObject({ gender: "n", plural: "Bänder" });
  });

  it("orders ordinary senses before archaic ones", async () => {
    expect((await lemma("Bahn")).data.glosses.en).toEqual(["railway; train", "a road or way"]);
  });

  it("reads usage qualifiers from the gloss, not from sense tags copied from the head line", async () => {
    const mai = await lemma("Mai");
    expect(mai.data).toMatchObject({ gender: "m", plural: "Maie", glosses: { en: ["May (the fifth month)"] } });
    expect(mai.forms.map((f) => f.form)).not.toContain("Maien"); // the obsolete form itself is not indexed
  });

  it("flags proper nouns", async () => {
    const berlin = await lemma("Berlin");
    expect(berlin.isName).toBe(true);
    expect(berlin.data).toMatchObject({ pos: "noun", gender: "n", genitive: "Berlins" });
  });
});

describe("verbs", () => {
  it("reads principal parts, auxiliary and the separable prefix", async () => {
    const { data, auxDefaulted } = await lemma("anfangen");
    expect(data.verb).toEqual({
      present3: "fängt an",
      preterite: "fing an",
      participle: "angefangen",
      aux: "haben",
      separable: "an",
    });
    expect(auxDefaulted).toBe(false);
  });

  it("reports both auxiliaries only when both are standard", async () => {
    expect((await lemma("fahren")).data.verb?.aux).toBe("both");
    // "haben or (Northwest German colloquial) sein": the qualified sein does not count.
    expect((await lemma("anfangen")).data.verb?.aux).toBe("haben");
  });

  it("reads principal parts from the head expansion and indexes them", async () => {
    const sagen = await lemma("sagen");
    expect(sagen.data.verb).toEqual({ present3: "sagt", preterite: "sagte", participle: "gesagt", aux: "haben" });
    expect(sagen.forms.map((f) => f.form)).toEqual(expect.arrayContaining(["sagen", "sagt", "sagte", "gesagt"]));
  });

  it("reads reflexive use and governed prepositions or cases", async () => {
    const freuen = await lemma("freuen");
    expect(freuen.data.verb?.reflexive).toBe(true);
    expect(freuen.data.governs).toEqual(["auf + A"]);
    expect(freuen.data.glosses.en?.[0]).toBe("to look forward to");
    expect((await lemma("helfen")).data.governs).toEqual(["+ D"]);
  });

  it("defaults a missing auxiliary to haben and says so", () => {
    const e = KaikkiEntrySchema.parse({
      word: "testen",
      pos: "verb",
      head_templates: [
        {
          name: "de-verb",
          expansion:
            "testen (weak, third-person singular present testet, past tense testete, past participle getestet)",
        },
      ],
      senses: [{ glosses: ["to test"] }],
    });
    const n = normaliseEntry(e);
    expect(n.kind === "lemma" && n.data.verb?.aux).toBe("haben");
    expect(n.kind === "lemma" && n.auxDefaulted).toBe(true);
  });
});

describe("other parts of speech", () => {
  it("reads case government of prepositions from templates and categories", async () => {
    expect((await lemma("mit")).data.governs).toEqual(["+ D"]);
    expect((await lemma("in")).data.governs).toEqual(["+ A", "+ D"]);
  });

  it("keeps abbreviations with their dot and indexes them without it", async () => {
    const bzw = await lemma("bzw.");
    expect(bzw.data).toMatchObject({
      lemma: "bzw.",
      pos: "other",
      glosses: { en: ["respectively (short for beziehungsweise)"] },
    });
    expect(bzw.forms).toEqual([{ form: "bzw." }, { form: "bzw" }]);
    // Also when Wiktionary files the abbreviation under another part of speech.
    const usw = await lemma("usw.");
    expect(usw.data).toMatchObject({ lemma: "usw.", pos: "adv" });
    expect(usw.forms.map((f) => f.form)).toEqual(["usw.", "usw"]);
  });

  it("keeps contractions as entries even though their senses point elsewhere", async () => {
    expect((await lemma("im")).data).toMatchObject({
      lemma: "im",
      pos: "other",
      glosses: { en: ["in the (in + dem)"] },
    });
  });
});

describe("pages that only feed the index, and skipped entries", () => {
  it("turns inflected-form and alternative-spelling pages into form-of records", async () => {
    expect(normaliseEntry(await sampleEntry("Tische"))).toEqual({
      kind: "form-of",
      form: "Tische",
      pos: "noun",
      targets: ["Tisch"],
    });
    expect(normaliseEntry(await sampleEntry("daß"))).toEqual({
      kind: "form-of",
      form: "daß",
      pos: "conj",
      targets: ["dass"],
    });
  });

  it("keeps lemma pages whose only sense is a derivation (agent nouns)", () => {
    const e = KaikkiEntrySchema.parse({
      word: "Fahrer",
      pos: "noun",
      head_templates: [{ name: "de-noun", expansion: "Fahrer m (strong, genitive Fahrers, plural Fahrer)" }],
      forms: [{ form: "Fahrer", tags: ["plural"] }],
      senses: [
        { glosses: ["agent noun of fahren; driver"], tags: ["agent", "form-of"], form_of: [{ word: "fahren" }] },
      ],
    });
    expect(normaliseEntry(e)).toMatchObject({ kind: "lemma", data: { gender: "m", plural: "Fahrer" } });
  });

  it("skips obsolete-only entries, other parts of speech and multi-word lemmas", async () => {
    expect(normaliseEntry(await sampleEntry("Altwort"))).toEqual({ kind: "skip", reason: "obsolete" });
    expect(normaliseEntry(KaikkiEntrySchema.parse({ word: "über-", pos: "prefix", senses: [{}] }))).toEqual({
      kind: "skip",
      reason: "pos",
    });
    expect(normaliseEntry(KaikkiEntrySchema.parse({ word: "Erste Hilfe", pos: "noun", senses: [{}] }))).toEqual({
      kind: "skip",
      reason: "lemma-shape",
    });
    expect(
      normaliseEntry(KaikkiEntrySchema.parse({ word: "Haus", pos: "noun", lang_code: "nds", senses: [{}] })),
    ).toEqual({
      kind: "skip",
      reason: "pos",
    });
  });
});

describe("helpers", () => {
  it("cleans glosses: grammar notes out, long glosses cut at a boundary", () => {
    expect(cleanGloss(["providing care", "[with genitive ‘something’]"])).toBe("providing care");
    expect(cleanGloss(["to help [with dative ‘someone’]"])).toBe("to help");
    const long = `to do ${"something rather long, ".repeat(8)}end`;
    const cut = cleanGloss([long]) ?? "";
    expect(cut.length).toBeLessThanOrEqual(100);
    expect(cut.endsWith(",")).toBe(false);
  });

  it("parses government notes", () => {
    expect(governmentFrom("[with auf (+ accusative) ‘for something’]", "verb")).toEqual(["auf + A"]);
    expect(governmentFrom("[with accusative or dative]", "prep")).toEqual(["+ A", "+ D"]);
    expect(governmentFrom("[with accusative ‘something’]", "verb")).toEqual([]);
    expect(governmentFrom("[with zu (+ infinitive) ‘doing something’]", "verb")).toEqual([]);
    expect(governmentFrom("someone (+ dative)", "verb")).toEqual([]);
  });
});
