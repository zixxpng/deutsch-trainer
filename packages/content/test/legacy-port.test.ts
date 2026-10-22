// Acceptance for task 2.2: the committed content/ matches the legacy data.
// The legacy data is loaded by executing legacy/src in a vm; the expectations below map legacy field names to the
// new ones independently of the converter (src/legacy-import/convert.ts), so a converter bug cannot hide itself.

import { join, resolve } from "node:path";
import { createRng } from "@dt/core";
import { describe, expect, it } from "vitest";
import type {
  CompiledChapterChunk,
  ExamsChunk,
  GrammarChunk,
  LevelsChunk,
  RedemittelChunk,
  ScenarioMetaChunk,
  ScenariosChunk,
  TopicsChunk,
  VocabChunk,
} from "../src/chunks.js";
import { buildChunks, checkContent, readContentDir } from "../src/compiler/index.js";
import { examBand } from "../src/exam.js";
import { htmlToText } from "../src/html.js";
import type { LegacyVocabLine } from "../src/legacy-import/legacy-types.js";
import { loadLegacy } from "../src/legacy-import/legacy-vm.js";
import type { VocabEntry } from "../src/schemas.js";

const repo = resolve(import.meta.dirname, "../../..");
const legacy = loadLegacy(join(repo, "legacy"));
const checked = checkContent(readContentDir(join(repo, "content")));
const chunks = buildChunks(checked.model);
const chunk = <T>(id: string): T => {
  const data = chunks.get(id as never);
  if (data === undefined) throw new Error(`chunk ${id} missing`);
  return data as T;
};

const SOURCE = { kind: "original", license: "proprietary-own" };
const LEVELS = ["B2", "C1"] as const;
const level = (lv: string) => (lv === "G" ? "B1" : lv);
const basis = (lv: string) => (lv === "G" ? true : undefined);
const chapters = LEVELS.flatMap((lv) => legacy.KURS[lv].ch.map((c) => ({ lv, c, id: `${lv}-${c.n}` })));
const compiledChapter = (id: string) => chunk<CompiledChapterChunk>(`chapter/${id}`);
const scenarios = LEVELS.flatMap((lv) => chunk<ScenariosChunk>(`scenarios/${lv}`).scenarios);
const vocab = LEVELS.flatMap((lv) => chunk<VocabChunk>(`vocab/${lv}`).entries);
const grammar = chunk<GrammarChunk>("grammar");
const pages = grammar.groups.flatMap((g) => g.pages);
const redemittel = chunk<RedemittelChunk>("redemittel");
const topics = chunk<TopicsChunk>("topics");
const exams = chunk<ExamsChunk>("exams");
const meta = chunk<ScenarioMetaChunk>("scenarios/meta");
const kasusExam = exams.exams.find((e) => e.kind === "kasus");
const quotedClasses = (html: string) => html.replace(/ class=([A-Za-z0-9_-]+)/g, ' class="$1"');

/** A legacy word line "Wort|Plural oder V/Adj/A/Pl|Erklärung" against a converted entry. */
function expectWord(key: string, entry: VocabEntry | undefined, line: LegacyVocabLine): void {
  const [w, second, d] = line.split("|");
  const noun = !["V", "Adj", "A"].includes(second ?? "");
  expect(entry?.lemma, `${key} lemma`).toBe(w);
  expect(entry?.definition, `${key} definition`).toBe(d);
  expect(entry?.kind, `${key} kind`).toBe(noun ? "N" : second);
  expect(entry?.article, `${key} article`).toBe(noun ? /^(der|die|das) /.exec(w ?? "")?.[1] : undefined);
  expect(entry?.plural, `${key} plural`).toBe(noun && second !== "Pl" ? second || null : undefined);
  expect(entry?.pluralOnly, `${key} pluralOnly`).toBe(second === "Pl" ? true : undefined);
}

function expectWords(key: string, entries: VocabEntry[] | undefined, lines: LegacyVocabLine[] | undefined): void {
  expect(entries?.length, `${key} count`).toBe((lines ?? []).length);
  (lines ?? []).forEach((line, i) => expectWord(`${key}[${i}]`, entries?.[i], line));
}

interface Entry {
  kind: string;
  key: string;
  check(): void;
}

const population: Entry[] = [
  ...chapters.map(
    ({ lv, c, id }): Entry => ({
      kind: "chapter",
      key: `chapter ${id}`,
      check() {
        const ch = compiledChapter(id);
        const kd = legacy.KD[id];
        if (!kd) throw new Error(`legacy KD ${id} missing`);
        expect([ch.id, ch.level, ch.number, ch.title, ch.themes]).toEqual([id, lv, c.n, c.t, c.th]);
        expect(ch.intro.summary).toBe(kd.auf.sum);
        expectWords(`${id} intro`, ch.intro.words, kd.auf.ws);
        expect(ch.modules).toHaveLength(kd.m.length);
        kd.m.forEach((m, i) => {
          const mod = ch.modules[i];
          const k = `${id} module ${i}`;
          expect(mod?.title, k).toBe(c.m[i]?.[0]);
          expect(mod?.goal, k).toBe(c.m[i]?.[1]);
          expect(mod?.skills.join(""), k).toBe(m.sk);
          expect(mod?.summary, k).toBe(m.sum);
          expectWords(k, mod?.words, m.ws);
          expect(mod?.redemittel, k).toEqual(m.red ?? []);
          expect(mod?.scenarioIds, k).toEqual(m.sz ?? []);
          expect(mod?.everyday, k).toBe(m.alltag);
          expect(mod?.reading?.title, k).toBe(m.lesen?.t);
          expect(mod?.reading?.text, k).toBe(m.lesen?.x);
          expect(
            mod?.reading?.questions.map((q) => [q.q, q.answer, q.distractors]),
            k,
          ).toEqual(m.lesen?.q);
        });
        expect(
          ch.grammar.map((g) => [
            g.title,
            g.refId,
            g.practice.map((p) => [p.topicId, p.generatorIdx].filter((x) => x !== undefined)),
          ]),
        ).toEqual(c.g);
        expect(ch.portrait).toEqual(kd.por && { title: kd.por.t, summary: kd.por.sum });
        expect(ch.film?.title).toBe(kd.film?.t);
        expect(ch.film?.summary).toBe(kd.film?.sum);
        if (kd.film) expectWords(`${id} film`, ch.film?.words, kd.film.ws);
        expect(ch.exam).toBe(kd.pruef);
        expect([ch.strategy?.title, ch.strategy?.tip]).toEqual(c.s);
        expect(ch.redemittel).toEqual(c.r);
        expect(ch.source).toEqual(SOURCE);
        // Legacy built the chapter word list (VOC) at load time; the compiler must build the same list.
        expect(ch.vocabulary.map((v) => [v.lemma, v.definition])).toEqual(legacy.VOC[id]?.map((v) => [v.full, v.d]));
      },
    }),
  ),
  ...Object.values(legacy.VOC)
    .flat()
    .map(
      (l): Entry => ({
        kind: "vocabulary",
        key: `vocabulary ${l.id} ${l.full}`,
        check() {
          const e = vocab.find((v) => v.id === l.id);
          const k = `vocabulary ${l.id}`;
          expect([e?.id, e?.chapterId, e?.lemma, e?.kind, e?.definition], k).toEqual([l.id, l.ch, l.full, l.kind, l.d]);
          expect(e?.article, k).toBe(l.kind === "N" ? (l.art ?? undefined) : undefined);
          expect(e?.plural, k).toBe(l.kind === "N" && !l.plOnly ? (l.pl === "" ? null : l.pl) : undefined);
          expect(e?.pluralOnly, k).toBe(l.plOnly ? true : undefined);
          expect(e?.source, k).toEqual(SOURCE);
        },
      }),
    ),
  ...legacy.SZ.map(
    (s): Entry => ({
      kind: "scenario",
      key: `scenario ${s.id}`,
      check() {
        const c = scenarios.find((x) => x.id === s.id);
        expect(c).toBeDefined();
        if (!c) return;
        expect(c.id).toBe(s.id);
        expect(c.level).toBe(s.lv);
        expect(c.group).toBe(s.grp ?? (s.ch ? "kapitel" : "alltag"));
        expect(c.chapterId).toBe(s.ch);
        expect(c.type).toBe(s.typ);
        expect(c.title).toBe(s.t);
        expect(c.situation).toBe(s.sit);
        expect(c.goals.map((g) => g.text)).toEqual(s.pts);
        if (s.rolle !== undefined) {
          expect(c.persona).toBeDefined();
          expect(c.persona?.role).toBeDefined();
          expect(c.persona?.name).toBeDefined();
        }
        if (s.start !== undefined) {
          expect(c.persona?.opening).toBe(s.start);
        }
        expect(c.redemittel).toEqual(s.red);
        expect(c.grammarFocus).toBe(s.gram);
        expect(c.minWords).toBe(s.min);
        expect(c.model).toBe(s.muster);
        expect(c.example).toBe(s.beispiel);
        expect(c.source).toEqual(SOURCE);
      },
    }),
  ),
  ...legacy.REF.map(
    (r): Entry => ({
      kind: "grammar page",
      key: `grammar ${r.id}`,
      check() {
        const p = pages.find((x) => x.id === r.id);
        const k = `grammar ${r.id}`;
        expect([p?.group, p?.level, p?.basis, p?.title, p?.keywords], k).toEqual([
          r.grp,
          level(r.lv),
          basis(r.lv),
          r.t,
          r.kw,
        ]);
        expect([p?.topicIds, p?.bookChapter], k).toEqual([r.t2, r.src]);
        // Only attribute quoting may change; the visible text must be identical.
        expect(p?.bodyHtml, k).toBe(quotedClasses(r.body ?? ""));
        expect(htmlToText(p?.bodyHtml ?? ""), k).toBe(htmlToText(r.body ?? ""));
        expect(p?.short, k).toBe(quotedClasses(r.short));
        expect(p?.examples, k).toEqual(r.ex?.map(quotedClasses));
        expect(p?.source, k).toEqual(SOURCE);
      },
    }),
  ),
  ...legacy.CH.map(
    ([categoryId, text], i): Entry => ({
      kind: "redemittel",
      key: `redemittel #${i} ${text}`,
      check() {
        expect(redemittel.items[i]).toEqual({ categoryId, text, source: SOURCE });
      },
    }),
  ),
  ...Object.entries(legacy.CHC).map(
    ([id, c]): Entry => ({
      kind: "redemittel category",
      key: `redemittel category ${id}`,
      check() {
        expect(redemittel.categories.find((x) => x.id === id)).toEqual({
          id,
          side: c.s,
          title: c.l,
          description: c.d,
          source: SOURCE,
        });
      },
    }),
  ),
  ...legacy.TOPICS.map(
    (t, i): Entry => ({
      kind: "topic",
      key: `topic ${t.id}`,
      check() {
        expect(topics.topics[i]).toEqual({
          id: t.id,
          level: level(t.lv),
          basis: basis(t.lv),
          category: t.cat,
          title: t.l,
          subtitle: t.sub,
          rule: t.rule,
          refId: t.ref ?? undefined,
          generators: t.g ?? [],
          special: t.special,
          hidden: t.hidden,
          source: SOURCE,
        });
      },
    }),
  ),
  ...legacy.EX.map(
    (x, i): Entry => ({
      kind: "exam item",
      key: `Kasus exam item ${x.id}`,
      check() {
        expect(kasusExam?.kind === "kasus" && kasusExam.items[i]).toEqual({
          id: x.id,
          part: x.p,
          group: legacy.EXR[i]?.g,
          text: x.t,
          note: x.n,
          tokens: x.k.map((t) => ({ base: t.base, answers: t.ans, skill: t.sk || undefined })),
          explanation: x.ex,
        });
      },
    }),
  ),
  ...legacy.EXAMS.map(
    (x): Entry => ({
      kind: "exam",
      key: `exam ${x.id}`,
      check() {
        const e = exams.exams.find((y) => y.id === x.id);
        expect([e?.title, e?.description, e?.legacyHistoryKey]).toEqual([x.l, x.d, x.hist]);
        if (e?.kind === "grammar-check") {
          expect(e.tiers).toEqual(x.lv?.map((l) => (l === "G" ? "basis" : l)));
          expect(e.topicWeights).toEqual(legacy.B2W);
        } else {
          expect(x.id).toBe("k");
          expect(e?.quota).toEqual(legacy.QUOTA);
          expect(e?.skills).toEqual(
            Object.fromEntries(
              Object.entries(legacy.SK).map(([k, s]) => [k, { title: s.l, tip: s.tip, train: s.train, ref: s.ref }]),
            ),
          );
        }
      },
    }),
  ),
  ...legacy.TAGESFRAGEN.map(
    ([lv, question, grammarHint], i): Entry => ({
      kind: "daily question",
      key: `daily question #${i}`,
      check() {
        expect(meta.dailyQuestions[i]).toEqual({ level: lv, question, grammarHint, source: SOURCE });
      },
    }),
  ),
  ...legacy.SZGROUPS.map(
    (g, i): Entry => ({
      kind: "scenario group",
      key: `scenario group ${g.id}`,
      check() {
        expect(meta.groups[i]).toEqual({ id: g.id, title: g.l, description: g.d, source: SOURCE });
      },
    }),
  ),
];

describe("legacy port: counts", () => {
  it("validates without problems", () => {
    expect(checked.problems).toEqual([]);
  });

  it("has every chapter, scenario, grammar page, word, Redemittel, topic and exam", () => {
    const counts = {
      chapters: LEVELS.reduce(
        (n, lv) => n + (chunk<LevelsChunk>("levels").levels.find((l) => l.level === lv)?.chapters.length ?? 0),
        0,
      ),
      scenarios: scenarios.length,
      grammarPages: pages.length,
      grammarGroups: grammar.groups.length,
      vocabulary: vocab.length,
      coreVocabulary: checked.model.vocab.reduce((n, v) => n + Object.values(v.data.chapters).flat().length, 0),
      chapterWordLines: chapters.reduce((n, { id }) => {
        const ch = compiledChapter(id);
        return (
          n + ch.intro.words.length + ch.modules.reduce((m, x) => m + x.words.length, 0) + (ch.film?.words.length ?? 0)
        );
      }, 0),
      redemittel: redemittel.items.length,
      redemittelCategories: redemittel.categories.length,
      topics: topics.topics.length,
      topicCategories: topics.categories.length,
      exams: exams.exams.length,
      kasusExamItems: kasusExam?.kind === "kasus" ? kasusExam.items.length : 0,
      dailyQuestions: meta.dailyQuestions.length,
      scenarioGroups: meta.groups.length,
    };
    const kdLines = Object.values(legacy.KD).reduce(
      (n, k) =>
        n + (k.auf.ws?.length ?? 0) + k.m.reduce((m, x) => m + (x.ws?.length ?? 0), 0) + (k.film?.ws?.length ?? 0),
      0,
    );
    expect(counts).toEqual({
      chapters: legacy.KURS.B2.ch.length + legacy.KURS.C1.ch.length,
      scenarios: legacy.SZ.length,
      grammarPages: legacy.REF.length,
      grammarGroups: legacy.RGRP.length,
      vocabulary: Object.values(legacy.VOC).flat().length,
      coreVocabulary: Object.values(legacy.VOC_RAW).flat().length,
      chapterWordLines: kdLines,
      redemittel: legacy.CH.length,
      redemittelCategories: Object.keys(legacy.CHC).length,
      topics: legacy.TOPICS.length,
      topicCategories: legacy.CATS.length,
      exams: legacy.EXAMS.length,
      kasusExamItems: legacy.EX.length,
      dailyQuestions: legacy.TAGESFRAGEN.length,
      scenarioGroups: meta.groups.length,
    });
    // The numbers the brief names, plus the ones measured when the port was made.
    expect(counts).toMatchObject({
      chapters: 20,
      scenarios: 112,
      grammarPages: 52,
      vocabulary: 798,
      coreVocabulary: 260,
    });
    expect(counts).toMatchObject({ redemittel: 415, redemittelCategories: 47, topics: 77, kasusExamItems: 98 });
  });

  it("keeps the legacy order wherever progress or display depends on it", () => {
    expect(scenarios.filter((s) => s.level === "B2").map((s) => s.id)).toEqual(
      legacy.SZ.filter((s) => s.lv === "B2").map((s) => s.id),
    );
    expect(grammar.groups.map((g) => [g.id, g.title])).toEqual(legacy.RGRP);
    for (const g of grammar.groups) {
      expect(g.pages.map((p) => p.id)).toEqual(legacy.REF.filter((r) => r.grp === g.id).map((r) => r.id));
    }
    expect(redemittel.categories.map((c) => c.id)).toEqual(Object.keys(legacy.CHC));
    expect(topics.categories.map((c) => [c.id, c.title])).toEqual(legacy.CATS.map((c) => [c.id, c.l]));
    expect(vocab.map((v) => v.id)).toEqual(
      Object.values(legacy.VOC)
        .flat()
        .map((v) => v.id),
    );
  });

  it("reproduces the legacy result bands and pass marks", () => {
    for (const { score, min, band } of legacy.LEVELOF) {
      const b = examBand(exams.bands.bands, score, min);
      expect([b.title, b.text], `${score}/${min}`).toEqual(band);
    }
    expect(exams.exams.map((e) => [e.id, e.pass.minScore, e.pass.minArea])).toEqual([
      ["b2", 80, 70],
      ["c1", 80, 70],
      ["k", 85, 70],
    ]);
  });
});

// Seeded: the same 20 entries every run. At least one of each kind, the rest drawn from all entries.
function spotSample(size: number): Entry[] {
  const rng = createRng("ws-02 legacy port spot check");
  const kinds = [...new Set(population.map((e) => e.kind))];
  const picked = kinds.map((k) => rng.pick(population.filter((e) => e.kind === k)));
  const rest = rng.shuffle(population.filter((e) => !picked.includes(e)));
  return [...picked, ...rest].slice(0, size);
}

describe("legacy port: spot check of 20 seeded random entries", () => {
  const sample = spotSample(20);
  it("draws 20 distinct entries", () => {
    expect(new Set(sample.map((e) => e.key)).size).toBe(20);
  });
  it.each(sample.map((e) => [e.key, e] as const))("%s", (_key, entry) => entry.check());
});

describe("legacy port: every entry", () => {
  it(`matches legacy field by field (${population.length} entries)`, () => {
    for (const entry of population) entry.check();
  });
});
