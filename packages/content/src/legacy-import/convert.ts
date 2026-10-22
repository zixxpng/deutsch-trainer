// Legacy objects → content/ files. Pure; every value is carried over unchanged, only renamed into the v1 shapes.
// Documented deviations (all lossless): legacy level "G" becomes level "B1" + basis: true (CCR-004); vocabulary
// articles are set for nouns only (legacy computed them for every line but used them only for nouns);
// HTML in the grammar pages is passed through the sanitiser (attribute quotes normalised, nothing else changes).

import type { Level, SourceRef } from "@dt/core";
import { sanitizeHtml } from "../html.js";
import type {
  ChapterSource,
  DailyQuestionsFile,
  Exam,
  ExamBandsFile,
  GrammarFile,
  GrammarPage,
  KasusExam,
  LevelFile,
  RedemittelFile,
  ScenarioFile,
  ScenarioGroupsFile,
  ScenarioV1,
  TopicEntry,
  TopicsFile,
  VocabEntry,
  VocabFile,
} from "../schemas.js";
import type {
  LegacyData,
  LegacyKdChapter,
  LegacyKursChapter,
  LegacyRedemittelCategory,
  LegacyScenario,
  LegacyTopic,
} from "./legacy-types.js";

/** Legacy content is the owner's own material (contracts: SourceRef). */
export const LEGACY_SOURCE: SourceRef = { kind: "original", license: "proprietary-own" };

const source = (): SourceRef => ({ ...LEGACY_SOURCE });
const pad2 = (n: number): string => String(n).padStart(2, "0");
const chapterFileName = (chapterId: string): string => {
  const [level = "", n = "0"] = chapterId.split("-");
  return `${level.toLowerCase()}-${pad2(Number(n))}`;
};

/** Legacy "G" (Basis) has no CEFR level in v1; it is the tier below B2 (LVBASE G < B2 < C1). */
export function convertLevel(lv: string): { level: Level; basis?: true } {
  if (lv === "G") return { level: "B1", basis: true };
  if (lv === "B2" || lv === "C1") return { level: lv };
  throw new Error(`unexpected legacy level "${lv}"`);
}

/** "Wort|Plural oder V/Adj/A/Pl|Erklärung", parsed the way legacy wortschatz.js parsed it. */
export function convertVocabLine(line: string): VocabEntry {
  const parts = line.split("|");
  if (parts.length !== 3) throw new Error(`vocabulary line needs 3 fields: ${line}`);
  const [lemma = "", second = "", definition = ""] = parts;
  const kind = second === "V" ? "V" : second === "Adj" ? "Adj" : second === "A" ? "A" : "N";
  if (kind !== "N") return { lemma, kind, definition };
  const article = /^(der|die|das) /.exec(lemma)?.[1];
  return {
    lemma,
    kind,
    ...(article === "der" || article === "die" || article === "das" ? { article } : {}),
    ...(second === "Pl" ? { pluralOnly: true as const } : { plural: second === "" ? null : second }),
    definition,
  };
}

const vocab = (lines: readonly string[] | undefined): VocabEntry[] => (lines ?? []).map(convertVocabLine);

export function convertChapter(level: "B2" | "C1", kurs: LegacyKursChapter, kd: LegacyKdChapter): ChapterSource {
  if (kd.m.length !== kurs.m.length) throw new Error(`${level}-${kurs.n}: KURS and KD module counts differ`);
  const chapter: ChapterSource = {
    id: `${level}-${kurs.n}`,
    level,
    number: kurs.n,
    title: kurs.t,
    themes: kurs.th,
    intro: { summary: kd.auf.sum, words: vocab(kd.auf.ws) },
    modules: kd.m.map((m, i) => {
      const [title = "", goal = ""] = kurs.m[i] ?? [];
      const module: ChapterSource["modules"][number] = {
        title,
        goal,
        skills: [...m.sk].map((s) => {
          if (s === "L" || s === "H" || s === "S" || s === "W") return s;
          throw new Error(`${level}-${kurs.n} module ${i}: unknown skill "${s}"`);
        }),
        summary: m.sum,
        words: vocab(m.ws),
        redemittel: m.red ?? [],
        scenarioIds: m.sz ?? [],
      };
      if (m.alltag !== undefined) module.everyday = m.alltag;
      if (m.lesen) {
        module.reading = {
          title: m.lesen.t,
          text: m.lesen.x,
          questions: m.lesen.q.map(([q, answer, distractors]) => ({ q, answer, distractors })),
        };
      }
      return module;
    }),
    grammar: kurs.g.map(([title, refId, practice]) => ({
      title,
      refId,
      practice: practice.map(([topicId, generatorIdx]) => (generatorIdx ? { topicId, generatorIdx } : { topicId })),
    })),
    ...(kd.por ? { portrait: { title: kd.por.t, summary: kd.por.sum } } : {}),
    ...(kd.film ? { film: { title: kd.film.t, summary: kd.film.sum, words: vocab(kd.film.ws) } } : {}),
    ...(kd.pruef === undefined ? {} : { exam: kd.pruef }),
    strategy: { title: kurs.s[0], tip: kurs.s[1] },
    redemittel: kurs.r,
    source: source(),
  };
  return chapter;
}

const groupOf = (s: LegacyScenario): ScenarioV1["group"] => {
  // Same default as legacy 57-sprechen-view.js: chapter scenarios are "kapitel", the rest "alltag".
  const group = s.grp ?? (s.ch ? "kapitel" : "alltag");
  if (group === "alltag" || group === "pruefung" || group === "kapitel") return group;
  throw new Error(`scenario ${s.id}: unknown group "${group}"`);
};

export function convertScenario(s: LegacyScenario): ScenarioV1 {
  const goals = (s.pts ?? []).map((p, idx) => ({ id: `g${idx + 1}`, text: p }));
  return {
    id: s.id,
    level: s.lv,
    group: groupOf(s),
    ...(s.ch === undefined ? {} : { chapterId: s.ch }),
    type: s.typ,
    title: s.t,
    situation: s.sit,
    learnerRole: "Lernende/r",
    ...(s.rolle === undefined
      ? {}
      : {
          persona: {
            name: s.rolle,
            role: s.rolle,
            register: "Sie" as const,
            traits: ["höflich"],
            speakingStyle: "natürlich und authentisch",
            opening: s.start ?? "Guten Tag.",
          },
        }),
    goals,
    redemittel: s.red,
    ...(s.gram === undefined ? {} : { grammarFocus: s.gram }),
    ...(s.min === undefined ? {} : { minWords: s.min }),
    ...(s.muster === undefined ? {} : { model: s.muster }),
    ...(s.beispiel === undefined ? {} : { example: s.beispiel }),
    source: source(),
  };
}

export function convertTopic(t: LegacyTopic): TopicEntry {
  const { level, basis } = convertLevel(t.lv);
  const generators = (t.g ?? []).map((g) => {
    if (!g) throw new Error(`topic ${t.id}: generator without id`);
    return g;
  });
  if (t.special !== undefined && t.special !== "kasus" && t.special !== "pron") {
    throw new Error(`topic ${t.id}: unknown special "${t.special}"`);
  }
  return {
    id: t.id,
    level,
    ...(basis ? { basis } : {}),
    category: t.cat,
    title: t.l,
    subtitle: t.sub,
    rule: t.rule,
    ...(t.ref ? { refId: t.ref } : {}),
    generators,
    ...(t.special ? { special: t.special as "kasus" | "pron" } : {}),
    ...(t.hidden ? { hidden: true } : {}),
  };
}

export function convertGrammarPage(r: LegacyData["REF"][number]): GrammarPage {
  const { level, basis } = convertLevel(r.lv);
  return {
    id: r.id,
    group: r.grp,
    level,
    ...(basis ? { basis } : {}),
    title: r.t,
    keywords: r.kw,
    short: sanitizeHtml(r.short),
    ...(r.ex ? { examples: r.ex.map(sanitizeHtml) } : {}),
    bodyHtml: sanitizeHtml(r.body ?? ""),
    ...(r.t2 ? { topicIds: r.t2 } : {}),
    ...(r.src === undefined ? {} : { bookChapter: r.src }),
  };
}

const category = (id: string, c: LegacyRedemittelCategory) => ({ id, side: c.s, title: c.l, description: c.d });

export function convertRedemittel(d: LegacyData): { core: RedemittelFile; chapters: RedemittelFile } {
  const coreIds = Object.keys(d.REDEMITTEL_CORE.categories);
  for (const id of coreIds) {
    if (JSON.stringify(d.REDEMITTEL_CORE.categories[id]) !== JSON.stringify(d.CHC[id])) {
      throw new Error(`redemittel-buch.js changes category ${id}; the converter expects additions only`);
    }
  }
  const all = Object.entries(d.CHC);
  const items = d.CH.map(([categoryId, text]) => ({ categoryId, text }));
  return {
    core: {
      source: source(),
      categories: all.filter(([id]) => coreIds.includes(id)).map(([id, c]) => category(id, c)),
      items: items.slice(0, d.REDEMITTEL_CORE.items),
    },
    chapters: {
      source: source(),
      categories: all.filter(([id]) => !coreIds.includes(id)).map(([id, c]) => category(id, c)),
      items: items.slice(d.REDEMITTEL_CORE.items),
    },
  };
}

/** Grade bands of legacy levelOf(score, min); thresholds transcribed from 70-exam.js, texts read from it. */
export function convertExamBands(d: LegacyData): ExamBandsFile {
  const text = (score: number, min: number): [string, string] => {
    const sample = d.LEVELOF.find((x) => x.score === score && x.min === min);
    if (!sample) throw new Error(`levelOf sample ${score}/${min} missing`);
    return sample.band;
  };
  const band = (minScore: number, minArea: number | undefined, [title, body]: [string, string]) =>
    minArea === undefined ? { minScore, title, text: body } : { minScore, minArea, title, text: body };
  return {
    source: source(),
    bands: [
      band(95, 85, text(95, 85)),
      band(85, 70, text(85, 70)),
      band(70, undefined, text(70, 0)),
      band(50, undefined, text(50, 0)),
      band(0, undefined, text(0, 0)),
    ],
  };
}

const tiers = (lv: readonly string[]) =>
  lv.map((l) => {
    if (l === "G") return "basis" as const;
    if (l === "B2" || l === "C1") return l;
    throw new Error(`unexpected exam level ${l}`);
  });

/** Exam definitions from 70-exam.js. Pass marks are in its code: 80 % for the grammar checks, 85 % for Kasus. */
export function convertExams(d: LegacyData): Record<string, Exam> {
  const out: Record<string, Exam> = {};
  for (const x of d.EXAMS) {
    if (x.id === "k") {
      const exam: KasusExam = {
        id: x.id,
        kind: "kasus",
        title: x.l,
        description: x.d,
        legacyHistoryKey: x.hist,
        quota: d.QUOTA,
        skills: Object.fromEntries(
          Object.entries(d.SK).map(([id, s]) => [id, { title: s.l, tip: s.tip, train: s.train, ref: s.ref }]),
        ),
        items: d.EX.map((e, i) => {
          const raw = d.EXR[i];
          const item: KasusExam["items"][number] = {
            id: e.id,
            part: e.p,
            text: e.t,
            tokens: e.k.map((t) =>
              t.sk ? { base: t.base, answers: t.ans, skill: t.sk } : { base: t.base, answers: t.ans },
            ),
            explanation: e.ex,
          };
          if (raw?.g !== undefined) item.group = raw.g;
          if (e.n !== undefined) item.note = e.n;
          return item;
        }),
        pass: { minScore: 85, minArea: 70, areas: "skill" },
        source: source(),
      };
      out.kasus = exam;
      continue;
    }
    if (!x.lv) throw new Error(`exam ${x.id} has no levels`);
    const withB2 = x.lv.includes("B2");
    out[x.id] = {
      id: x.id,
      kind: "grammar-check",
      title: x.l,
      description: x.d,
      legacyHistoryKey: x.hist,
      tiers: tiers(x.lv),
      topicWeights: d.B2W,
      defaultWeight: withB2 ? 1 : 2,
      extras: withB2
        ? [
            { pool: "kasus-exam", topicId: "kasus", count: 4 },
            { pool: "pronouns", topicId: "pron", count: 2 },
          ]
        : [],
      pass: { minScore: 80, minArea: 70, areas: "category" },
      source: source(),
    };
  }
  return out;
}

/** All content files, keyed by path relative to content/. */
export function convertLegacy(d: LegacyData): Map<string, unknown> {
  const files = new Map<string, unknown>();
  const levels = ["B2", "C1"] as const;

  files.set("topics.json", {
    source: source(),
    categories: d.CATS.map((c) => ({ id: c.id, title: c.l })),
    topics: d.TOPICS.map(convertTopic),
  } satisfies TopicsFile);

  for (const level of levels) {
    const k = d.KURS[level];
    const folder = `levels/${level.toLowerCase()}`;
    files.set(`${folder}/level.json`, { level, title: k.name, book: k.book, source: source() } satisfies LevelFile);
    const chapters: VocabFile["chapters"] = {};
    for (const [chapterId, lines] of Object.entries(d.VOC_RAW)) {
      if (chapterId.startsWith(`${level}-`)) chapters[chapterId] = vocab(lines);
    }
    files.set(`${folder}/vocab.json`, { level, source: source(), chapters } satisfies VocabFile);
    for (const kurs of k.ch) {
      const id = `${level}-${kurs.n}`;
      const kd = d.KD[id];
      if (!kd) throw new Error(`chapter ${id} has no KD data`);
      files.set(`${folder}/chapters/${chapterFileName(id)}.json`, convertChapter(level, kurs, kd));
    }
  }

  const general = d.SZ.filter((s) => !s.ch);
  files.set("scenarios/general.json", { scenarios: general.map(convertScenario) } satisfies ScenarioFile);
  const byChapter = new Map<string, LegacyScenario[]>();
  for (const s of d.SZ.filter((x) => x.ch)) byChapter.set(s.ch ?? "", [...(byChapter.get(s.ch ?? "") ?? []), s]);
  for (const [chapterId, list] of byChapter) {
    files.set(`scenarios/chapters/${chapterFileName(chapterId)}.json`, {
      scenarios: list.map(convertScenario),
    } satisfies ScenarioFile);
  }
  files.set("scenarios/groups.json", {
    source: source(),
    groups: d.SZGROUPS.map((g) => ({ id: g.id as ScenarioV1["group"], title: g.l, description: g.d })),
  } satisfies ScenarioGroupsFile);
  files.set("scenarios/daily-questions.json", {
    source: source(),
    questions: d.TAGESFRAGEN.map(([level, question, grammarHint]) => ({
      level: convertLevel(level).level,
      question,
      grammarHint,
    })),
  } satisfies DailyQuestionsFile);

  const redemittel = convertRedemittel(d);
  files.set("redemittel/1-allgemein.json", redemittel.core);
  files.set("redemittel/2-kapitel.json", redemittel.chapters);

  d.RGRP.forEach(([groupId, title], i) => {
    files.set(`grammar/${i + 1}-${groupId}.json`, {
      group: { id: groupId, title },
      source: source(),
      pages: d.REF.filter((r) => r.grp === groupId).map(convertGrammarPage),
    } satisfies GrammarFile);
  });
  const grouped = new Set(d.RGRP.map(([g]) => g));
  const orphan = d.REF.find((r) => !grouped.has(r.grp));
  if (orphan) throw new Error(`grammar page ${orphan.id} has unknown group ${orphan.grp}`);

  for (const [name, exam] of Object.entries(convertExams(d))) files.set(`exams/${name}.json`, exam);
  files.set("exams/bands.json", convertExamBands(d));
  return files;
}
