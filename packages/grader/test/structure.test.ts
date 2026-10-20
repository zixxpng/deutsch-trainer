import { describe, expect, it } from "vitest";
import { buildExpected } from "../src/compare.js";
import { analyse, chunk, diagnose, identityReference, kendall, sameOrder, variants } from "../src/structure.js";

const ref = (sentence: string) => {
  const x = buildExpected(sentence, undefined, "rewrite");
  return { x, id: identityReference(x.sentence, x.boundaries) };
};
const words = (sentence: string, order: number[]) => {
  const { x } = ref(sentence);
  return order.map((i) => x.sentence[i]?.norm).join(" ");
};

describe("clause analysis", () => {
  it("finds the finite verb, the Vorfeld and the sentence bracket of a main clause", () => {
    const { id } = ref("Am Wochenende haben wir lange Fußball gespielt.");
    const [c] = id.clauses;
    expect(c?.type).toBe("main");
    expect(c?.finite).toBe(2);
    expect(c?.chunks[0]).toEqual([0, 1]);
    expect(c?.bracket).toEqual([6]);
  });

  it("recognises subordinate, relative and question clauses", () => {
    expect(ref("Ich bleibe zu Hause, weil ich krank bin.").id.clauses.map((c) => c.type)).toEqual(["main", "sub"]);
    expect(ref("Das ist die Frau, die neben mir wohnt.").id.clauses.map((c) => c.type)).toEqual(["main", "sub"]);
    expect(ref("Kommst du morgen?").id.clauses[0]?.type).toBe("main-v1");
    expect(ref("Wo wohnst du?").id.clauses[0]?.type).toBe("main-w");
    const fronted = ref("Wenn ich Zeit habe, komme ich.").id.clauses;
    expect(fronted.map((c) => c.type)).toEqual(["sub", "main"]);
    expect(fronted[1]?.afterSub).toBe(true);
  });

  it("chunks noun phrases, prepositional phrases and genitive attributes", () => {
    const { x } = ref("nach der Unterzeichnung der Verträge mit dem neuen Kollegen gestern");
    expect(
      chunk(
        x.sentence,
        x.sentence.map((_, i) => i),
      ),
    ).toEqual([[0, 1, 2, 3, 4], [5, 6, 7, 8], [9]]);
  });

  it("analyse works on any order of the words", () => {
    const { x } = ref("Ich komme, wenn ich Zeit habe.");
    const clauses = analyse(x.sentence, [0, 1, 2, 3, 4, 5], x.boundaries);
    expect(clauses).toHaveLength(2);
  });
});

describe("valid word-order variants", () => {
  it("fronts a Mittelfeld constituent and moves the old Vorfeld behind the verb", () => {
    const s = "Heute gehe ich ins Kino.";
    const { x, id } = ref(s);
    const vs = variants(x.sentence, id).map((v) => words(s, v.order));
    expect(vs).toContain("ich gehe Heute ins Kino");
    expect(vs).toContain("ins Kino gehe ich Heute");
  });

  it("swaps a main and a subordinate clause", () => {
    const s = "Ich lerne Deutsch, weil ich in Wien studieren möchte.";
    const { x, id } = ref(s);
    const swap = variants(x.sentence, id).find((v) => v.kind === "clause-swap");
    expect(words(s, swap?.order ?? [])).toBe("weil ich in Wien studieren möchte lerne Ich Deutsch");
  });

  it("swaps an adverb and a noun phrase in the Mittelfeld", () => {
    const s = "Ich habe meine Freundin gestern angerufen.";
    const { x, id } = ref(s);
    expect(variants(x.sentence, id).some((v) => v.kind === "mittelfeld")).toBe(true);
  });

  it("generates nothing for questions and for several sentences", () => {
    const q = ref("Kommst du morgen?");
    expect(variants(q.x.sentence, q.id)).toEqual([]);
    const two = ref("Ich bin krank. Deshalb kann ich nicht kommen.");
    expect(variants(two.x.sentence, two.id)).toEqual([]);
  });
});

describe("diagnosis", () => {
  it("reports V2, verb-final, bracket, question and Mittelfeld violations", () => {
    const main = ref("Heute gehe ich ins Kino.");
    expect(diagnose(main.x.sentence, main.id, [0, 2, 1, 3, 4])[0]).toMatchObject({ tag: "WORTSTELLUNG.V2" });
    expect(diagnose(main.x.sentence, main.id, [0, 1, 3, 4, 2])[0]).toMatchObject({
      tag: "WORTSTELLUNG.MITTELFELD",
      variant: "pronoun",
    });
    const sub = ref("Ich glaube, dass er morgen kommt.");
    expect(diagnose(sub.x.sentence, sub.id, [0, 1, 2, 3, 5, 4])[0]).toMatchObject({
      tag: "WORTSTELLUNG.VERBENDE",
      at: 5,
    });
    const br = ref("Wir haben gestern Fußball gespielt.");
    expect(diagnose(br.x.sentence, br.id, [0, 1, 4, 2, 3])[0]).toMatchObject({
      tag: "WORTSTELLUNG.VERBENDE",
      variant: "bracket",
    });
    const sep = ref("Ich rufe dich morgen an.");
    expect(diagnose(sep.x.sentence, sep.id, [0, 1, 4, 2, 3])[0]).toMatchObject({ tag: "VERB.TRENNBAR" });
    const q = ref("Kommst du morgen?");
    expect(diagnose(q.x.sentence, q.id, [1, 0, 2])[0]).toMatchObject({ tag: "WORTSTELLUNG.FRAGE" });
    const neg = ref("Ich habe das Buch nicht gelesen.");
    expect(diagnose(neg.x.sentence, neg.id, [0, 1, 4, 2, 3, 5])[0]).toMatchObject({ tag: "NEGATION" });
    const after = ref("Wenn ich Zeit habe, komme ich.");
    expect(diagnose(after.x.sentence, after.id, [0, 1, 2, 3, 5, 4])[0]).toMatchObject({
      tag: "WORTSTELLUNG.V2",
      variant: "after-sub",
    });
  });

  it("measures order distance", () => {
    expect(kendall([2, 1, 0], [0, 1, 2])).toBe(3);
    expect(kendall([0, 1, 2], [0, 1, 2])).toBe(0);
    expect(sameOrder([0, 2], [0, 1, 2])).toBe(true);
    expect(sameOrder([2, 0], [0, 1, 2])).toBe(false);
  });
});
