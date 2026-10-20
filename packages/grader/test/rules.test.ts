// L3 lexicon rules against the hand-written fixture lexicon.

import type { GradeTask, LexEntry, Lexicon } from "@dt/core";
import { describe, expect, it } from "vitest";
import { createGrader } from "../src/index.js";
import { createFixtureLexicon } from "./fixtures/lexicon.js";

const grader = createGrader({ lexicon: createFixtureLexicon() });
const exact = (accepted: string, context?: string, extra: Partial<{ lemmaHint: string; voc: boolean }> = {}) =>
  ({ type: "exact", exerciseId: "t", accepted: [accepted], context, ...extra }) as GradeTask;
const first = async (task: GradeTask, answer: string) => {
  const r = await grader.grade(task, answer, { level: "B1" });
  return { verdict: r.verdict, tag: r.errors[0]?.tag, message: r.errors[0]?.message };
};

describe("noun phrases", () => {
  it("names the case after a preposition", async () => {
    expect(await first(exact("dem", "Ich fahre mit ___ Bus."), "den")).toEqual({
      verdict: "wrong",
      tag: "KASUS.PRAEPOSITION",
      message: "Nach „mit“ steht hier der Dativ: „dem“.",
    });
    expect((await first(exact("den", "Ich lege es auf ___ Tisch."), "dem")).tag).toBe("KASUS.PRAEPOSITION");
  });

  it("tells gender errors from case errors", async () => {
    expect(await first(exact("die", "Das ist ___ Lampe."), "der")).toMatchObject({
      tag: "GENUS",
      message: "„Lampe“ ist feminin: die Lampe.",
    });
    expect((await first(exact("einen", "Ich habe ___ Bruder."), "ein")).tag).toBe("KASUS.AKK_DAT");
    expect((await first(exact("einen", "Ich habe ___ Bruder."), "eine")).tag).toBe("GENUS");
    expect((await first(exact("zum", "Ich gehe ___ Arzt."), "zur")).tag).toBe("GENUS");
  });

  it("Genitiv and verb government", async () => {
    expect((await first(exact("des", "Man beschuldigte ihn ___ Diebstahls."), "dem")).tag).toBe("KASUS.GENITIV");
    expect((await first(exact("der", "Die Meinung ___ Experten ist umstritten."), "den")).tag).toBe("KASUS.GENITIV");
    expect((await first(exact("der Nachbarin", "Ich danke ___ für die Hilfe."), "die Nachbarin")).tag).toBe("REKTION");
  });

  it("explains adjective and noun endings", async () => {
    expect((await first(exact("guten", "Ich suche einen ___ Job.", { lemmaHint: "gut" }), "gute")).message).toContain(
      "nach „einen“: -en",
    );
    expect((await first(exact("Kindern", "Ich helfe den ___.", { lemmaHint: "Kind" }), "Kinder")).message).toContain(
      "Dativ Plural",
    );
    expect(
      (await first(exact("Kollegen", "Ich spreche mit dem ___.", { lemmaHint: "Kollege" }), "Kollege")).message,
    ).toContain("n-Deklination");
  });

  it("keeps the L2 result when the noun is unknown", async () => {
    expect((await first(exact("dem", "Ich fahre mit ___ Zeppelin."), "den")).tag).toBe("ENDUNG.ARTIKEL");
  });
});

describe("words and verbs", () => {
  it("a typo that is another word is a wrong word", async () => {
    expect(await first(exact("Studenten", "Kennst du den ___?"), "Studentin")).toMatchObject({
      verdict: "wrong",
      tag: "WORTWAHL",
    });
    expect((await first(exact("Kollegen", "mit dem ___"), "Kolegen")).verdict).toBe("partial");
  });

  it("an umlaut that marks the plural is grammar", async () => {
    expect((await first(exact("Verträge", "Wir lesen die ___."), "Vertrage")).tag).toBe("ENDUNG.NOMEN");
    expect((await first(exact("Tür", "Mach die ___ zu."), "Tur")).verdict).toBe("partial");
  });

  it("names the verb for participles, auxiliaries and irregular forms", async () => {
    expect((await first(exact("gegessen", "Ich habe ___.", { lemmaHint: "essen" }), "geessen")).message).toBe(
      "Das Partizip II von „essen“ heißt „gegessen“.",
    );
    expect((await first(exact("ist", "Sie ___ nach Wien geflogen."), "hat")).message).toBe(
      "„fliegen“ bildet das Perfekt mit „sein“: „ist“.",
    );
    expect((await first(exact("gingen", "Gestern ___ wir ins Kino.", { lemmaHint: "gehen" }), "gehten")).message).toBe(
      "„gehen“ ist unregelmäßig: „gingen“.",
    );
    const rw: GradeTask = {
      type: "rewrite",
      exerciseId: "r",
      source: "Ich gehe nach Hause.",
      instruction: "Präteritum",
      models: ["Ich ging nach Hause."],
    };
    expect((await first(rw, "Ich gehte nach Hause.")).message).toBe("„gehen“ ist unregelmäßig: „ging“.");
  });

  it("survives a failing lexicon", async () => {
    const broken: Lexicon = { lookup: () => Promise.reject(new Error("offline")) };
    const g = createGrader({ lexicon: broken });
    const r = await g.grade(exact("dem", "Ich fahre mit ___ Bus."), "den", { level: "A1" });
    expect(r.errors[0]?.tag).toBe("ENDUNG.ARTIKEL");
    const empty: Lexicon = { lookup: () => Promise.resolve([] as LexEntry[]) };
    expect((await createGrader({ lexicon: empty }).grade(exact("dem"), "dem", { level: "A1" })).verdict).toBe(
      "correct",
    );
  });
});
