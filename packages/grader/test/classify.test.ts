// Classifier unit tests with the German edge cases named in the WS-03 brief.

import type { GradeTask } from "@dt/core";
import { describe, expect, it } from "vitest";
import { lemmaInfo, orthoDiff, paradigmTag } from "../src/classify.js";
import { type GradeContext, gradeSync } from "../src/grader.js";
import type { TaskInfo } from "../src/types.js";

const exact = (accepted: string[], extra: Partial<{ lemmaHint: string; voc: boolean; context: string }> = {}) =>
  ({ type: "exact", exerciseId: "t", accepted, ...extra }) as GradeTask;
const ctx: GradeContext = { level: "B1" };
const grade = (task: GradeTask, answer: string, c: GradeContext = ctx) => gradeSync(task, answer, c);
const tags = (task: GradeTask, answer: string, c: GradeContext = ctx) => {
  const r = grade(task, answer, c);
  return { verdict: r.verdict, tags: [...new Set(r.errors.map((e) => e.tag))].sort() };
};
const task0: TaskInfo = { mode: "exact", voc: false, swiss: false, target: "", sourceStems: [], gapMidSentence: false };

describe("umlaut and ß", () => {
  it("Tür/Tur and Tuer are spelling slips (partial)", () => {
    expect(tags(exact(["die Tür"], { voc: true }), "die Tur")).toEqual({
      verdict: "partial",
      tags: ["RECHTSCHREIBUNG"],
    });
    expect(tags(exact(["die Tür"], { voc: true }), "die Tuer")).toEqual({
      verdict: "partial",
      tags: ["RECHTSCHREIBUNG"],
    });
  });

  it("an umlaut that carries grammar is a major error", () => {
    expect(tags(exact(["hätte"], { lemmaHint: "haben" }), "hatte")).toEqual({
      verdict: "wrong",
      tags: ["VERB.KONJUNKTIV"],
    });
    expect(tags(exact(["würde"]), "wurde")).toEqual({ verdict: "wrong", tags: ["VERB.KONJUNKTIV"] });
    expect(tags(exact(["fährt"]), "fahrt")).toEqual({ verdict: "wrong", tags: ["VERB.KONJUGATION"] });
    expect(tags(exact(["die Mütter"], { voc: true }), "die Mutter")).toEqual({
      verdict: "wrong",
      tags: ["ENDUNG.NOMEN"],
    });
    expect(tags(exact(["schön"]), "schon")).toEqual({ verdict: "wrong", tags: ["WORTWAHL"] });
    expect(tags(exact(["älter"]), "alter")).toEqual({ verdict: "wrong", tags: ["ENDUNG.ADJEKTIV"] });
  });

  it("Straße/Strasse: partial in standard spelling, correct with the Swiss option", () => {
    expect(tags(exact(["die Straße"], { voc: true }), "die Strasse")).toEqual({
      verdict: "partial",
      tags: ["RECHTSCHREIBUNG"],
    });
    expect(
      grade(exact(["die Straße"], { voc: true }), "die Strasse", { level: "A1", swissSpelling: true }).verdict,
    ).toBe("correct");
    expect(tags(exact(["dass"]), "daß")).toEqual({ verdict: "partial", tags: ["RECHTSCHREIBUNG"] });
  });

  it("orthoDiff names the kind of difference", () => {
    expect(orthoDiff("tür", "tur")).toMatchObject({ umlautDrop: true });
    expect(orthoDiff("tür", "tuer")).toMatchObject({ translit: true });
    expect(orthoDiff("bus", "büs")).toMatchObject({ umlautAdd: true });
    expect(orthoDiff("straße", "strasse")).toMatchObject({ eszett: true });
    expect(orthoDiff("dass", "daß")).toMatchObject({ eszettOld: true });
    expect(orthoDiff("haus", "maus")).toBeNull();
    expect(orthoDiff("tür", "tür")).toBeNull();
  });
});

describe("real-word confusions", () => {
  it("dass/das and seit/seid are major errors", () => {
    expect(tags(exact(["dass"], { context: "Ich hoffe, ___ du kommst." }), "das")).toEqual({
      verdict: "wrong",
      tags: ["KONNEKTOR"],
    });
    expect(tags(exact(["das"], { context: "Das Buch, ___ ich lese, ist gut." }), "dass")).toEqual({
      verdict: "wrong",
      tags: ["PRONOMEN"],
    });
    expect(tags(exact(["seit"]), "seid")).toEqual({ verdict: "wrong", tags: ["PRAEPOSITION"] });
    expect(tags(exact(["seid"]), "seit")).toEqual({ verdict: "wrong", tags: ["VERB.KONJUGATION"] });
  });
});

describe("typos versus grammar", () => {
  it("one edit outside the ending is a typo", () => {
    expect(tags(exact(["Kollegen"]), "Kolegen")).toEqual({ verdict: "partial", tags: ["RECHTSCHREIBUNG"] });
    expect(tags(exact(["Entschuldigung"]), "Entschudligung")).toEqual({
      verdict: "partial",
      tags: ["RECHTSCHREIBUNG"],
    });
  });

  it("an edit in the last three letters that changes the ending is grammar", () => {
    expect(tags(exact(["neuen"], { lemmaHint: "neu" }), "neuem")).toEqual({
      verdict: "wrong",
      tags: ["ENDUNG.ADJEKTIV"],
    });
    expect(tags(exact(["machst"]), "macht")).toEqual({ verdict: "wrong", tags: ["VERB.KONJUGATION"] });
    expect(tags(exact(["Kollegen"], { context: "mit dem ___" }), "Kollege")).toEqual({
      verdict: "wrong",
      tags: ["ENDUNG.NOMEN"],
    });
  });

  it("short function words are never typos", () => {
    expect(tags(exact(["dem"]), "den")).toEqual({ verdict: "wrong", tags: ["ENDUNG.ARTIKEL"] });
    expect(tags(exact(["ihm"]), "ihn")).toEqual({ verdict: "wrong", tags: ["KASUS.AKK_DAT"] });
    expect(tags(exact(["in"]), "an")).toEqual({ verdict: "wrong", tags: ["PRAEPOSITION"] });
  });

  it("a stem-vowel change is not a typo", () => {
    expect(tags(exact(["sprichst"], { lemmaHint: "sprechen" }), "sprechst")).toEqual({
      verdict: "wrong",
      tags: ["VERB.KONJUGATION"],
    });
    expect(tags(exact(["gingen"], { lemmaHint: "gehen" }), "gehten")).toEqual({
      verdict: "wrong",
      tags: ["VERB.TEMPUS"],
    });
  });
});

describe("verbs", () => {
  it("separable verbs", () => {
    expect(tags(exact(["kommt … an"]), "ankommt")).toEqual({ verdict: "wrong", tags: ["VERB.TRENNBAR"] });
    expect(tags(exact(["anzurufen"], { lemmaHint: "anrufen" }), "zu anrufen")).toEqual({
      verdict: "wrong",
      tags: ["VERB.TRENNBAR"],
    });
    const task: GradeTask = { type: "tiles", exerciseId: "t", accepted: [["weil", "ich", "dich", "morgen", "anrufe"]] };
    expect(tags(task, "weil ich dich morgen rufe an")).toEqual({ verdict: "wrong", tags: ["VERB.TRENNBAR"] });
  });

  it("participles and auxiliaries", () => {
    const ctxt = "Ich habe gestern ___.";
    expect(tags(exact(["gegessen"], { lemmaHint: "essen", context: ctxt }), "geessen")).toEqual({
      verdict: "wrong",
      tags: ["VERB.PARTIZIP"],
    });
    expect(tags(exact(["ist"], { context: "Sie ___ nach Wien gefahren." }), "hat")).toEqual({
      verdict: "wrong",
      tags: ["VERB.HILFSVERB"],
    });
    expect(tags(exact(["wird"], { context: "Das Haus ___ gebaut." }), "ist")).toEqual({
      verdict: "wrong",
      tags: ["VERB.PASSIV"],
    });
  });

  it("paradigmTag separates person, tense and mood", () => {
    expect(paradigmTag("bin", "war", null, task0)).toEqual({ tag: "VERB.TEMPUS", variant: "default" });
    expect(paradigmTag("sind", "seid", null, task0)?.tag).toBe("VERB.KONJUGATION");
    expect(paradigmTag("habe", "hat", ["3sg"], task0)?.tag).toBe("VERB.KONJUNKTIV");
    expect(paradigmTag("haben", "sind", null, task0)?.tag).toBe("VERB.HILFSVERB");
    expect(paradigmTag("worden", "geworden", null, task0)).toEqual({ tag: "VERB.PASSIV", variant: "worden" });
    expect(paradigmTag("können", "gekonnt", null, task0)?.tag).toBe("VERB.PARTIZIP");
    expect(paradigmTag("kann", "muss", null, task0)?.tag).toBe("WORTWAHL");
    expect(paradigmTag("tisch", "muss", null, task0)).toBeNull();
  });

  it("lemma hints are analysed", () => {
    expect(lemmaInfo("anrufen")).toMatchObject({ verb: true, particle: "an", core: "rufen", stem: "anruf" });
    expect(lemmaInfo("Kind")).toMatchObject({ noun: true });
    expect(lemmaInfo("neu")).toMatchObject({ adj: true });
    expect(lemmaInfo("der")).toMatchObject({ det: true });
    expect(lemmaInfo("sich freuen")).toBeNull();
    expect(lemmaInfo(undefined)).toBeNull();
  });
});

describe("accepted variants", () => {
  it("vocabulary without article or object is acceptable", () => {
    const r = grade(exact(["der Tisch"], { voc: true }), "Tisch");
    expect(r.verdict).toBe("acceptable");
    expect(r.explanation).toContain("mit Artikel");
    expect(grade(exact(["sich freuen"], { voc: true }), "freuen").verdict).toBe("acceptable");
  });

  it("digits, contractions and allowed spellings", () => {
    expect(grade(exact(["zwei"]), "2").verdict).toBe("acceptable");
    expect(grade(exact(["zum"]), "zu dem").verdict).toBe("acceptable");
    expect(grade(exact(["an dem"]), "am").verdict).toBe("acceptable");
    expect(grade(exact(["nach Hause"]), "nachhause").verdict).toBe("acceptable");
    expect(grade(exact(["geht's"]), "geht es").verdict).toBe("acceptable");
    expect(tags(exact(["zufolge"]), "zu folge")).toEqual({ verdict: "partial", tags: ["RECHTSCHREIBUNG"] });
  });
});

describe("capitalisation", () => {
  it("nouns in the middle of a sentence must be capitalised; a capital first letter is fine", () => {
    expect(tags(exact(["Tür"], { context: "Mach die ___ zu." }), "tür")).toEqual({
      verdict: "partial",
      tags: ["GROSS_KLEIN"],
    });
    expect(grade(exact(["dem"], { context: "auf ___ Tisch" }), "Dem").verdict).toBe("correct");
    expect(grade(exact(["Wo"], { context: "___ wohnst du?" }), "wo").verdict).toBe("correct");
    expect(tags(exact(["den neuen Film"]), "den neuen film")).toEqual({ verdict: "partial", tags: ["GROSS_KLEIN"] });
  });
});
