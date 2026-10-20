import { describe, expect, it } from "vitest";
import { cleanForm, inflectionsOf } from "../src/forms.ts";
import { sampleEntry } from "./helpers.ts";

describe("cleanForm", () => {
  it("keeps single words and strips leading pronouns, articles, zu and am", () => {
    expect(cleanForm("Tische", "Tisch", "noun")).toEqual({ form: "Tische" });
    expect(cleanForm("ich kaufe", "kaufen", "verb")).toEqual({ form: "kaufe" });
    expect(cleanForm("dass er kauft", "kaufen", "verb")).toEqual({ form: "kauft" });
    expect(cleanForm("zu kaufen", "kaufen", "verb")).toEqual({ form: "kaufen" });
    expect(cleanForm("am größten", "groß", "adj")).toEqual({ form: "größten" });
    expect(cleanForm("dem größeren", "groß", "adj")).toEqual({ form: "größeren" });
    expect(cleanForm("(keine) großen", "groß", "adj")).toEqual({ form: "großen" });
    expect(cleanForm("kauf!", "kaufen", "verb")).toEqual({ form: "kauf" });
    expect(cleanForm("er/sie/es kauft", "kaufen", "verb")).toEqual({ form: "kauft" });
  });

  it("turns separable verb cells into split-position forms", () => {
    expect(cleanForm("fängt an", "anfangen", "verb")).toEqual({ form: "fängt", particle: "an" });
    expect(cleanForm("ich fange an", "anfangen", "verb")).toEqual({ form: "fange", particle: "an" });
    expect(cleanForm("kommt zurück", "zurückkommen", "verb")).toEqual({ form: "kommt", particle: "zurück" });
  });

  it("rejects periphrastic tenses, honorific imperatives and other multi-word cells", () => {
    expect(cleanForm("habe gekauft", "kaufen", "verb")).toBeNull();
    expect(cleanForm("wird kaufen", "kaufen", "verb")).toBeNull();
    expect(cleanForm("gekauft zu haben", "kaufen", "verb")).toBeNull();
    expect(cleanForm("kaufen Sie", "kaufen", "verb")).toBeNull();
    expect(cleanForm("siegen Sie", "siegen", "verb")).toBeNull();
    expect(cleanForm("er ist groß", "groß", "adj")).toBeNull();
    expect(cleanForm("-", "Obst", "noun")).toBeNull();
    expect(cleanForm("x2", "Obst", "noun")).toBeNull();
  });
});

describe("inflectionsOf", () => {
  it("collects head-line and table forms but not derived lemmas", async () => {
    const tisch = await sampleEntry("Tisch");
    const forms = inflectionsOf("Tisch", "noun", tisch.forms).map((f) => f.form);
    expect(forms).toEqual(expect.arrayContaining(["Tisch", "Tische", "Tisches", "Tischs", "Tischen"]));
    expect(forms).not.toContain("Tischchen");
    expect(forms).not.toContain("strong");
    expect(forms).not.toContain("de-ndecl");

    const lehrer = await sampleEntry("Lehrer");
    expect(inflectionsOf("Lehrer", "noun", lehrer.forms).map((f) => f.form)).not.toContain("Lehrerin");
  });

  it("keeps split-position cells of separable verbs and drops auxiliaries", async () => {
    const anfangen = await sampleEntry("anfangen");
    const forms = inflectionsOf("anfangen", "verb", anfangen.forms);
    expect(forms).toContainEqual({ form: "fängt", particle: "an" });
    expect(forms).toContainEqual({ form: "fang", particle: "an" });
    expect(forms).toContainEqual({ form: "anfängt" });
    expect(forms).toContainEqual({ form: "anzufangen" });
    expect(forms.map((f) => f.form)).not.toContain("haben");
    expect(forms.map((f) => f.form)).not.toContain("habe");
  });

  it("drops other pronouns' rows from a shared pronoun table", async () => {
    const er = await sampleEntry("er");
    const forms = inflectionsOf("er", "pron", er.forms).map((f) => f.form);
    expect(forms).toEqual(expect.arrayContaining(["er", "seiner", "ihm", "ihn"]));
    expect(forms).not.toContain("sie");
    expect(forms).not.toContain("ihr");
    expect(forms).not.toContain("ihnen");
  });

  it("ignores error cells and keeps adjective comparison", async () => {
    const mit = await sampleEntry("mit");
    expect(inflectionsOf("mit", "prep", mit.forms)).toEqual([{ form: "mit" }]);
    const gross = await sampleEntry("groß");
    expect(inflectionsOf("groß", "adj", gross.forms).map((f) => f.form)).toEqual(
      expect.arrayContaining(["größer", "größten", "größeren", "großen"]),
    );
  });
});
