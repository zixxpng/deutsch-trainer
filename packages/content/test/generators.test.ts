// Unit tests for the ported generators: decks, options, the Exercise mapping, the registry and the Kasus engine.

import { resolve } from "node:path";
import { type Exercise, ExerciseSchema, createRng } from "@dt/core";
import { describe, expect, it } from "vitest";
import {
  BANKS,
  DEFAULT_KASUS_SETTINGS,
  DeckStore,
  KASUS_MINE,
  KASUS_PHRASE,
  PRONOUN_DECK,
  SPECIAL_GENERATORS,
  VocabPools,
  answerText,
  buildKasus,
  createGenerators,
  genKasus,
  kasusKey,
  kasusPhrase,
  kasusSpot,
  legacyModes,
  legacyText,
  presentationModes,
  rewriteView,
  toExercise,
  toVocItem,
} from "../src/generators/b2c1/index.js";
import type { McItem } from "../src/generators/b2c1/types.js";
import { opts } from "../src/generators/b2c1/util.js";
import { loadPortInput } from "../src/parity/parity.js";

const repo = resolve(import.meta.dirname, "../../..");
const input = loadPortInput(repo);
const meta = { topicId: "konj2", level: "B2", skill: "grammatik", refId: "r_konj2" } as const;
const mc = (over: Partial<McItem>): McItem => ({
  t: "mc",
  q: "Ergänze.",
  s: "Ich ___ müde.",
  o: ["bin", "ist", "sind", "bist"],
  a: "bin",
  ex: "sein: ich bin",
  k: "x",
  ...over,
});

describe("DeckStore", () => {
  it("draws every index once per round", () => {
    const decks = new DeckStore();
    const rng = createRng(1);
    const round = Array.from({ length: 7 }, () => decks.next("d", 7, rng));
    expect([...round].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("never repeats the last index at the start of a new round", () => {
    for (let seed = 0; seed < 200; seed++) {
      const decks = new DeckStore();
      const rng = createRng(seed);
      const first = Array.from({ length: 3 }, () => decks.next("d", 3, rng));
      expect(decks.next("d", 3, rng)).not.toBe(first[2]);
    }
  });

  it("starts a new deck when the pool size changes and survives serialisation", () => {
    const rng = createRng("s");
    const decks = new DeckStore();
    decks.next("d", 4, rng);
    const copy = new DeckStore(decks.toJSON());
    const a = createRng("t");
    const b = createRng("t");
    expect(copy.next("d", 4, a)).toBe(decks.next("d", 4, b));
    expect(decks.toJSON().d?.n).toBe(4);
    decks.next("d", 9, rng);
    expect(decks.toJSON().d?.n).toBe(9);
  });
});

describe("opts", () => {
  it("puts the answer first and keeps up to three distinct distractors", () => {
    const o = opts(createRng(3), "a", ["b", "a", "", null, "b", "c", "d", "e"]);
    expect(o[0]).toBe("a");
    expect(o).toHaveLength(4);
    expect(new Set(o).size).toBe(4);
    expect(o.slice(1).every((x) => ["b", "c", "d", "e"].includes(x))).toBe(true);
  });
});

describe("Exercise mapping", () => {
  it("maps a typeable gap item to gap with one answer per gap and the options", () => {
    const ex = toExercise(
      mc({ s: "Er ___ wohl krank ___.", a: "wird … sein", o: ["wird … sein", "a", "b", "c"], h: "werden" }),
      meta,
    );
    expect(ex).toMatchObject({
      kind: "gap",
      id: "b2.konj2.x",
      key: "x",
      sentence: "Er ___ wohl krank ___.",
      answers: [["wird"], ["sein"]],
      options: ["wird … sein", "a", "b", "c"],
      lemmaHint: "werden",
      refId: "r_konj2",
    });
    expect(ex.tags).toEqual(["mode:choose", "mode:type", "mode:speak-aloud"]);
    expect(answerText(ex)).toBe("wird … sein");
    expect(ExerciseSchema.safeParse(ex).success).toBe(true);
  });

  it("keeps choose-only items as choice (meaning questions, fewer than four options, noType, '–')", () => {
    expect(toExercise(mc({ q: "Was bedeutet der Satz?" }), meta).kind).toBe("choice");
    expect(toExercise(mc({ o: ["bin", "ist"] }), meta).kind).toBe("choice");
    expect(toExercise(mc({ noType: 1 }), meta).kind).toBe("choice");
    expect(toExercise(mc({ a: "–", o: ["–", "es", "sich", "man"] }), meta).kind).toBe("choice");
    expect(toExercise(mc({ s: "" }), meta)).not.toHaveProperty("sentence");
  });

  it("keeps full-sentence writing items as choice with mode:write and offers the rewrite view", () => {
    const item = mc({
      q: "Welcher Satz ist richtig?",
      s: "Weil es regnet, bleibe ich zu Hause.",
      a: "Wegen des Regens bleibe ich zu Hause.",
      full: "Wegen des Regens bleibe ich zu Hause.",
      o: ["Wegen des Regens bleibe ich zu Hause.", "x", "y", "z"],
      bank: "nvtk",
      bi: 2,
    });
    expect(legacyModes(item)).toEqual(["mc", "write"]);
    const ex = toExercise(item, meta);
    expect(ex.kind).toBe("choice");
    expect(ex.tags).toEqual(["mode:choose", "mode:write", "mode:speak-aloud", "full", "bank:nvtk"]);
    expect(rewriteView(ex)).toEqual({
      original: "Weil es regnet, bleibe ich zu Hause.",
      instruction: "Forme den Satz um: Satz.",
      models: ["Wegen des Regens bleibe ich zu Hause."],
    });
    expect(rewriteView(toExercise(mc({}), meta))).toBeNull();
  });

  it("maps tiles and drops empty decoys", () => {
    const ex = toExercise(
      { t: "tl", q: "Ordne.", pre: "Heute", post: ".", tiles: ["koche", "ich"], decoy: [], ex: "V2", k: "ws0" },
      meta,
    );
    expect(ex).toMatchObject({ kind: "tiles", pre: "Heute", post: ".", tiles: ["koche", "ich"] });
    expect(ex).not.toHaveProperty("decoys");
    expect(ex.tags).toEqual(["mode:tiles", "mode:speak-aloud"]);
  });

  it("turns legacy HTML into plain text", () => {
    expect(legacyText("„A“<br>→ ___ B")).toBe("„A“\n→ ___ B");
    expect(legacyText("<strong>warten auf + Akkusativ</strong>")).toBe("warten auf + Akkusativ");
    const ex = toExercise(mc({ s: "A<br>B ___.", ex: "<strong>x</strong>" }), meta);
    expect(ex.kind === "gap" && ex.sentence).toBe("A\nB ___.");
    expect(ex.explanation).toBe("x");
  });

  it("marks vocabulary items and lists the modes legacy allows", () => {
    const item = mc({
      s: "„Ort, an dem man wohnt“",
      a: "die Heimat",
      full: "die Heimat",
      voc: 1,
      o: ["die Heimat", "a", "b", "c"],
    });
    expect(presentationModes(item)).toEqual(["choose", "type", "speak-aloud"]);
    expect(toExercise(item, meta).tags).toContain("voc");
  });
});

describe("registry", () => {
  const set = createGenerators(input);

  it("has a generator for every id in topics.json and for the special topics", () => {
    for (const topic of input.topics) {
      const list = topic.special ? SPECIAL_GENERATORS[topic.special] : topic.generators;
      expect(list.length, topic.id).toBeGreaterThan(0);
      for (const id of list) expect(set.get(id)?.topicId, id).toBe(topic.id);
    }
    expect(set.get(KASUS_MINE)?.topicId).toBe("kasus");
    expect(set.get(KASUS_PHRASE)?.topicId).toBe("kasus");
    expect(set.get(PRONOUN_DECK)?.topicId).toBe("pron");
  });

  it("draws schema-valid exercises for every topic, with the topic's level and skill", () => {
    const rng = createRng("draw");
    for (const topic of input.topics) {
      for (let i = 0; i < 20; i++) {
        const ex: Exercise = set.draw(topic.id, rng);
        expect(ExerciseSchema.safeParse(ex).success, `${topic.id} ${ex.key}`).toBe(true);
        expect(ex.topicId).toBe(topic.id);
        expect(ex.level).toBe(topic.level);
        expect(ex.skill).toBe(topic.category === "wo" ? "wortschatz" : "grammatik");
        expect(ex.explanation.length, ex.key).toBeGreaterThan(0);
      }
    }
  });

  it("is deterministic for the same seed and deck state", () => {
    const a = createGenerators(input);
    const b = createGenerators(input);
    const ra = createRng(42);
    const rb = createRng(42);
    for (let i = 0; i < 30; i++) expect(a.draw("passiv", ra)).toEqual(b.draw("passiv", rb));
  });

  it("rebuilds bank items by index with legacy keys", () => {
    const g = set.get("bank:k2b");
    const ex = g?.byIndex?.(3, createRng(1));
    expect(ex?.key).toBe("k2b#3");
    expect(ex?.tags).toContain("bank:k2b");
    expect(g?.byIndex?.(BANKS.k2b?.rows.length ?? 0, createRng(1))).toBeNull();
    expect(set.get(PRONOUN_DECK)?.byIndex?.(0, createRng(1))?.key).toBe("pron#0");
    expect(set.get("gPrt")?.byIndex).toBeUndefined();
  });

  it("maps 'Meine Fehler' to a typed gap with every accepted form", () => {
    const rng = createRng(5);
    const exs = Array.from({ length: 40 }, () => set.get(KASUS_MINE)?.make(rng));
    const multi = exs.find((ex) => ex?.kind === "gap" && (ex.answers[0]?.length ?? 0) > 1);
    expect(multi?.kind).toBe("gap");
    for (const ex of exs) {
      expect(ex?.kind).toBe("gap");
      expect(ex?.tags).toEqual(["mode:type", "bank:mine"]);
      if (ex?.kind === "gap") expect(ex.sentence).not.toMatch(/\)\s*$/);
    }
  });

  it("keeps the pronoun deck choose-only and lists every row of both decks", () => {
    const pron = set.rows(PRONOUN_DECK, "r");
    expect(pron.length).toBe(36);
    for (const ex of pron) {
      expect(ex.kind).toBe("choice");
      expect(ex.tags).toEqual(["mode:choose", "bank:pron"]);
    }
    expect(set.rows(KASUS_MINE, "r").map((ex) => ex.key)).toEqual(
      Array.from({ length: set.rows(KASUS_MINE, "r").length }, (_, i) => `mine#${i}`),
    );
    expect(set.rows("gPrt", "r")).toEqual([]);
  });

  it("rejects unknown generator ids and generators shared between topics", () => {
    const topic = { id: "x", level: "B2", category: "kw", generators: ["gNope"] } as const;
    expect(() => createGenerators({ topics: [topic], vocabulary: [] })).toThrow(/unknown generator gNope/);
    const twice = [
      { id: "a", level: "B2", category: "kw", generators: ["gPrt"] },
      { id: "b", level: "B2", category: "kw", generators: ["gPrt"] },
    ] as const;
    expect(() => createGenerators({ topics: twice, vocabulary: [] })).toThrow(/used by a and b/);
  });
});

describe("vocabulary", () => {
  it("rebuilds the legacy VOC entry from a compiled entry", () => {
    expect(
      toVocItem({
        id: "B2-1#0",
        chapterId: "B2-1",
        lemma: "die Heimat",
        kind: "N",
        article: "die",
        plural: null,
        definition: "d",
      }),
    ).toEqual({
      id: "B2-1#0",
      ch: "B2-1",
      full: "die Heimat",
      art: "die",
      word: "Heimat",
      pl: "",
      plOnly: false,
      kind: "N",
      d: "d",
    });
    const pl = toVocItem({
      id: "x",
      chapterId: "C1-2",
      lemma: "die Nebenkosten",
      kind: "N",
      pluralOnly: true,
      definition: "d",
    });
    expect([pl.pl, pl.plOnly]).toEqual(["nur Plural", true]);
  });

  it("serves chapter and level pools in content order", () => {
    const pools = new VocabPools(input.vocabulary);
    expect(pools.scope("B2-1")[0]?.id).toBe("B2-1#0");
    expect(pools.scope("B2").every((e) => e.ch.startsWith("B2"))).toBe(true);
    expect(pools.scope("C1").length + pools.scope("B2").length).toBe(input.vocabulary.length);
  });
});

describe("Kasus engine", () => {
  it("respects the case filter and builds phrases with all mode data", () => {
    const rng = createRng("k");
    const onlyG = { ...DEFAULT_KASUS_SETTINGS, cases: { N: false, A: false, D: false, G: true } };
    for (let i = 0; i < 50; i++) {
      const p = genKasus(rng, { settings: onlyG });
      expect(p.case).toBe("G");
      expect(p.sentence).toContain("___");
      expect(p.solution).not.toContain("___");
      expect(p.answers.length).toBeGreaterThan(0);
      expect(p.chain.map((s) => s.k)).toEqual(["Nomen", "Kasus", "Artikel", "Adjektiv", "Nomen-End."]);
      expect(p.tokens.map((t) => t.role)).toEqual(p.roles);
    }
  });

  it("rebuilds a fixed template and noun, and gives stable keys", () => {
    const rng = createRng(9);
    const c = buildKasus(rng, DEFAULT_KASUS_SETTINGS, false, { template: 2, noun: "Wohnung" });
    expect(c).not.toBeNull();
    if (!c) return;
    const p = kasusPhrase(c);
    expect(p.solution).toMatch(/^Ich wohne in (einer|meiner) .*Wohnung in der Altstadt\.$/);
    expect(kasusKey(p)).toBe(`kasus|2|Wohnung|s|${p.determiner}|${p.adjective ?? "-"}`);
  });

  it("spot mode either keeps the phrase or swaps one word for a listed wrong form", () => {
    const rng = createRng("spot");
    for (let i = 0; i < 50; i++) {
      const p = genKasus(rng);
      const spot = kasusSpot(p.tokens, rng);
      if (spot.alt >= 0) expect(p.tokens[spot.alt]?.alts).toContain(spot.word);
      else expect(spot.word).toBeNull();
    }
  });

  it("produces kasus exercises from the registry", () => {
    const set = createGenerators(input);
    const ex = set.draw("kasus", createRng(1));
    expect(ex.kind).toBe("kasus");
    expect(ex.key.startsWith("kasus|")).toBe(true);
    expect(ExerciseSchema.safeParse(ex).success).toBe(true);
  });
});
