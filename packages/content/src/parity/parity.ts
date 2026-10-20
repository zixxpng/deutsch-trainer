// Parity harness (task 2.3): runs the legacy generators (in a vm, see legacy-runtime.ts) and the TypeScript port side
// by side and compares what they produce. Node only.
//
// Method: both sides draw from the same number stream. For every comparison two generators are created with
// `createRng(seed)` from the same seed; one feeds `Math.random` inside the legacy sandbox, the other is the port's Rng.
// The port draws random numbers in the same order and with the same arithmetic as the legacy code
// (`Math.floor(r * n)` for picks, the same Fisher–Yates loop for shuffles, the same deck logic), so equal streams give
// equal items. After each run both streams are read once more: equal values mean both sides consumed the same count
// of numbers ("stream aligned"), so a port that happens to produce the same item while drawing differently is caught.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ExerciseSchema, createRng } from "@dt/core";
import type { TopicsChunk, VocabChunk } from "../chunks.js";
import { buildChunks, checkContent, readContentDir } from "../compiler/index.js";
import { bankItem } from "../generators/b2c1/bank.js";
import { BANKS, MODBEH, MODVER, gPron } from "../generators/b2c1/banks.js";
import * as buchB2 from "../generators/b2c1/data/buch-b2.js";
import * as buchC1 from "../generators/b2c1/data/buch-c1.js";
import * as kasusData from "../generators/b2c1/data/kasus.js";
import * as pronomenData from "../generators/b2c1/data/pronomen.js";
import * as satzbauData from "../generators/b2c1/data/satzbau.js";
import * as verbenData from "../generators/b2c1/data/verben.js";
import { type ExerciseMeta, kasusExercise, legacyModes, toExercise } from "../generators/b2c1/exercise.js";
import {
  DEFAULT_KASUS_SETTINGS,
  type KasusPhraseData,
  type KasusSettings,
  buildKasus,
  gMine,
  kasusKey,
  kasusPhrase,
  kasusSpot,
} from "../generators/b2c1/kasus.js";
import { type TopicInput, createGenerators } from "../generators/b2c1/registry.js";
import { DER, EIN, SIG, STRONG } from "../generators/b2c1/tables.js";
import { DeckStore } from "../generators/b2c1/util.js";
import { TRENN } from "../generators/b2c1/verben.js";
import type { VocabSourceEntry } from "../generators/b2c1/vocab.js";
import { DATA_NAMES, LEGACY_RUNTIME_FILES, type LegacyRuntime, loadLegacyRuntime } from "./legacy-runtime.js";

export const DEFAULT_ITEMS_PER_TOPIC = 500;

export interface Difference {
  /** Where: topic id, bank id, data name or Kasus variant. */
  scope: string;
  index: number;
  field: string;
  legacy: string;
  port: string;
}

export interface TopicParity {
  topicId: string;
  category: string;
  level: string;
  basis: boolean;
  hidden: boolean;
  special?: string;
  generators: string[];
  /** Generator ids read from the legacy topic equal those in content/topics.json. */
  idsMatch: boolean;
  items: number;
  identical: number;
  /** Items whose presentation modes equal legacy `modesFor`; null for the special topics (own modes). */
  modesIdentical: number | null;
  schemaValid: number;
  streamAligned: boolean;
  distinctKeys: number;
}

export interface BankParity {
  id: string;
  rows: number;
  legacyRows: number;
  identical: number;
  streamAligned: boolean;
}

export interface KasusVariantParity {
  name: string;
  items: number;
  identical: number;
  schemaValid: number;
  streamAligned: boolean;
}

interface DeckParity {
  items: number;
  identical: number;
  schemaValid: number;
  streamAligned: boolean;
}

export interface MappingCount {
  kind: string;
  count: number;
}

export interface ParityResult {
  itemsPerTopic: number;
  legacyFingerprint: string;
  topics: TopicParity[];
  banks: BankParity[];
  kasus: KasusVariantParity[];
  decks: (DeckParity & { name: string })[];
  data: { name: string; identical: boolean }[];
  differences: Difference[];
  /** Exercise kinds produced across all compared items (port). */
  kinds: MappingCount[];
  /** Counts of the representation changes of the Exercise mapping. */
  mapping: { lineBreaks: number; htmlStripped: number; writeAsChoice: number; tilesWithoutDecoys: number };
}

// ---------- helpers ----------

/** JSON with sorted keys (key order is not meaningful). */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)));
    }
    return v;
  });
}

const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function diffFields(scope: string, index: number, legacy: unknown, port: unknown, out: Difference[], limit = 3): void {
  const l = (legacy ?? {}) as Record<string, unknown>;
  const p = (port ?? {}) as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(l), ...Object.keys(p)])].sort();
  let n = 0;
  for (const k of keys) {
    if (canonical(l[k]) === canonical(p[k])) continue;
    out.push({ scope, index, field: k, legacy: canonical(l[k]) ?? "undefined", port: canonical(p[k]) ?? "undefined" });
    if (++n >= limit) break;
  }
}

/** Two streams from one seed: one for the legacy sandbox, one for the port. */
function streams(rt: LegacyRuntime, seed: string) {
  const legacy = createRng(seed);
  const port = createRng(seed);
  rt.setRandom(() => legacy.next());
  return { port, aligned: () => legacy.next() === port.next() };
}

export function legacyFingerprint(legacyDir: string): string {
  const h = createHash("sha256");
  for (const f of LEGACY_RUNTIME_FILES) h.update(readFileSync(join(legacyDir, f)));
  return h.digest("hex").slice(0, 16);
}

/** Topics and vocabulary from the committed content/ (compiled in memory). */
export function loadPortInput(repoRoot: string): {
  topics: (TopicInput & { title: string; basis?: true | undefined; hidden?: boolean | undefined })[];
  vocabulary: VocabSourceEntry[];
} {
  const checked = checkContent(readContentDir(join(repoRoot, "content")));
  if (checked.problems.length) throw new Error(`content/ has ${checked.problems.length} problem(s)`);
  const chunks = buildChunks(checked.model);
  const topics = (chunks.get("topics") as TopicsChunk).topics;
  const vocabulary = (["vocab/B2", "vocab/C1"] as const).flatMap((id) => (chunks.get(id) as VocabChunk).entries);
  return { topics, vocabulary };
}

// ---------- data constants ----------

const PORTED_DATA: Record<string, unknown> = {
  ...kasusData,
  ...verbenData,
  ...satzbauData,
  ...pronomenData,
  ...buchB2,
  ...buchC1,
  TRENN,
  MODBEH,
  MODVER,
  DER,
  SIG,
  EIN,
  STRONG,
};

function compareData(rt: LegacyRuntime, differences: Difference[]): ParityResult["data"] {
  return DATA_NAMES.map((name) => {
    const legacy = rt.data(name);
    const port = plain(PORTED_DATA[name]);
    const identical = canonical(legacy) === canonical(port);
    if (!identical)
      differences.push({
        scope: `data:${name}`,
        index: -1,
        field: "value",
        legacy: "(legacy value)",
        port: "(differs)",
      });
    return { name, identical };
  });
}

// ---------- Kasus ----------

/** The legacy explanation chain (HTML list) as "k: v" lines plus the spoken form, like the port's chain. */
function legacyChainLines(html: string): string[] {
  const toText = (s: string) =>
    s
      .replace(/<[^>]*>/g, "")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  const lines = [...html.matchAll(/<li[^>]*><span class="k">(.*?)<\/span><span>(.*?)<\/span><\/li>/g)].map(
    (m) => `${toText(m[1] ?? "")}: ${toText(m[2] ?? "")}`,
  );
  const note = /Gesprochen meist: <em>(.*?)<\/em>/.exec(html);
  if (note) lines.push(`spoken: ${toText(note[1] ?? "")}`);
  return lines;
}

function portKasusProjection(p: KasusPhraseData, spot: { alt: number; word: string | null }) {
  const lines = p.chain.map((s) => `${s.k}: ${s.v}`);
  if (p.spoken) lines.push(`spoken: ${p.spoken}`);
  return {
    template: p.template,
    noun: p.noun,
    ci: ["N", "A", "D", "G"].indexOf(p.case),
    num: p.number,
    det: p.determiner,
    g: p.genderIndex,
    adj: p.adjective,
    ae: p.adjectiveEnding,
    opts: p.words,
    nounWhy: p.nounWhy,
    slots: p.slots,
    tokens: p.tokens,
    solution: p.solution,
    chain: lines,
    spot: { alt: spot.alt, altW: spot.word },
  };
}

const ONLY = <K extends string>(keys: readonly K[], on: K): Record<K, boolean> =>
  Object.fromEntries(keys.map((k) => [k, k === on])) as Record<K, boolean>;

export const KASUS_VARIANTS: { name: string; settings: KasusSettings; allCases: boolean; share: number }[] = [
  { name: "default settings", settings: DEFAULT_KASUS_SETTINGS, allCases: false, share: 1 },
  { name: "Fallen-Fokus (traps)", settings: { ...DEFAULT_KASUS_SETTINGS, traps: true }, allCases: false, share: 0.4 },
  {
    name: "only Genitiv",
    settings: { ...DEFAULT_KASUS_SETTINGS, cases: ONLY(["N", "A", "D", "G"], "G") },
    allCases: false,
    share: 0.4,
  },
  {
    name: "only der-words",
    settings: { ...DEFAULT_KASUS_SETTINGS, dets: ONLY(["der", "ein", "null"], "der") },
    allCases: false,
    share: 0.4,
  },
  {
    name: "only without article",
    settings: { ...DEFAULT_KASUS_SETTINGS, dets: ONLY(["der", "ein", "null"], "null") },
    allCases: false,
    share: 0.4,
  },
  {
    name: "only context Meinung & Text",
    settings: { ...DEFAULT_KASUS_SETTINGS, ctx: ONLY(["wohnen", "uni", "amt", "job", "text"], "text") },
    allCases: false,
    share: 0.4,
  },
  {
    name: "case mode (all cases) with only Dativ selected",
    settings: { ...DEFAULT_KASUS_SETTINGS, cases: ONLY(["N", "A", "D", "G"], "D") },
    allCases: true,
    share: 0.4,
  },
];

function compareKasus(
  rt: LegacyRuntime,
  perTopic: number,
  meta: ExerciseMeta,
  differences: Difference[],
): KasusVariantParity[] {
  const out: KasusVariantParity[] = [];
  for (const v of KASUS_VARIANTS) {
    const items = Math.round(perTopic * v.share);
    const s = streams(rt, `parity:kasus:${v.name}`);
    rt.setKasusSettings(v.settings);
    let identical = 0;
    let schemaValid = 0;
    for (let i = 0; i < items; i++) {
      const legacy = rt.kasus(v.allCases);
      const build = buildKasus(s.port, v.settings, v.allCases);
      if (!build) throw new Error("port Kasus build returned null");
      const phrase = kasusPhrase(build);
      const spot = kasusSpot(phrase.tokens, s.port);
      if (ExerciseSchema.safeParse(kasusExercise(phrase, kasusKey(phrase), meta)).success) schemaValid++;
      const l = { ...legacy, chain: legacyChainLines(legacy.chain) };
      const p = plain(portKasusProjection(phrase, spot));
      if (canonical(l) === canonical(p)) identical++;
      else diffFields(`kasus (${v.name})`, i, l, p, differences);
    }
    out.push({ name: v.name, items, identical, schemaValid, streamAligned: s.aligned() });
  }
  rt.setKasusSettings(DEFAULT_KASUS_SETTINGS);
  return out;
}

// ---------- decks of the special topics ----------

function compareDeck(
  rt: LegacyRuntime,
  name: "pron" | "mine",
  items: number,
  meta: ExerciseMeta,
  differences: Difference[],
): DeckParity {
  const s = streams(rt, `parity:${name}`);
  rt.resetDecks();
  const decks = new DeckStore();
  let identical = 0;
  let schemaValid = 0;
  for (let i = 0; i < items; i++) {
    const n = name === "pron" ? (pronomenData.PR.length as number) : kasusData.MINE.length;
    const li = rt.deckNext(name, n);
    const row = name === "pron" ? rt.pronounRow(li) : rt.mineRow(li);
    const port = name === "pron" ? gPron({ rng: s.port, decks }) : gMine({ rng: s.port, decks });
    if (ExerciseSchema.safeParse(toExercise(port, meta)).success) schemaValid++;
    const portRow = name === "pron" ? pronomenData.PR[port.bi ?? -1] : kasusData.MINE[port.bi ?? -1];
    const legacyView = { index: li, row };
    const portView = { index: port.bi, row: plain(portRow) };
    if (canonical(legacyView) === canonical(portView)) identical++;
    else diffFields(`deck ${name}`, i, legacyView, portView, differences);
  }
  return { items, identical, schemaValid, streamAligned: s.aligned() };
}

// ---------- main ----------

export function runParity(repoRoot: string, itemsPerTopic = DEFAULT_ITEMS_PER_TOPIC): ParityResult {
  const legacyDir = join(repoRoot, "legacy");
  const rt = loadLegacyRuntime(legacyDir);
  const { topics, vocabulary } = loadPortInput(repoRoot);
  const differences: Difference[] = [];
  const kinds = new Map<string, number>();
  const mapping = { lineBreaks: 0, htmlStripped: 0, writeAsChoice: 0, tilesWithoutDecoys: 0 };
  const results: TopicParity[] = [];
  const legacyTopicIds = rt.topicIds();
  const metaOf = (id: string): ExerciseMeta => {
    const t = topics.find((x) => x.id === id);
    if (!t) throw new Error(`topic ${id} missing`);
    return { topicId: t.id, level: t.level, skill: t.category === "wo" ? "wortschatz" : "grammatik", refId: t.refId };
  };
  const kasus = compareKasus(rt, itemsPerTopic, metaOf("kasus"), differences);
  const decks = {
    pron: compareDeck(rt, "pron", itemsPerTopic, metaOf("pron"), differences),
    mine: compareDeck(rt, "mine", itemsPerTopic, metaOf("kasus"), differences),
  };

  for (const topic of topics) {
    const base = {
      topicId: topic.id,
      category: topic.category,
      level: topic.level,
      basis: topic.basis === true,
      hidden: topic.hidden === true,
      ...(topic.special ? { special: topic.special } : {}),
    };
    if (!legacyTopicIds.includes(topic.id)) throw new Error(`topic ${topic.id} is not a legacy topic`);
    if (topic.special) {
      // Kasus: phrase engine (all variants) + "Meine Fehler" deck; Pronomen: the pronoun deck.
      const parts = topic.special === "pron" ? [decks.pron] : [...kasus, decks.mine];
      const items = parts.reduce((n, p) => n + p.items, 0);
      results.push({
        ...base,
        generators: topic.special === "pron" ? ["bank:pron"] : ["kasus:phrase", "bank:mine"],
        idsMatch: rt.generatorIds(topic.id).length === 0 && topic.generators.length === 0,
        items,
        identical: parts.reduce((n, p) => n + p.identical, 0),
        modesIdentical: null,
        schemaValid: parts.reduce((n, p) => n + p.schemaValid, 0),
        streamAligned: parts.every((p) => p.streamAligned),
        distinctKeys: 0,
      });
      continue;
    }
    const s = streams(rt, `parity:${topic.id}`);
    rt.resetDecks();
    const set = createGenerators({ topics, vocabulary });
    const list = set.drawList(topic.id);
    let identical = 0;
    let modesIdentical = 0;
    let schemaValid = 0;
    const keys = new Set<string>();
    for (let i = 0; i < itemsPerTopic; i++) {
      const legacy = rt.drawTopic(topic.id);
      const raw = set.raw(s.port.pick(list), s.port);
      const port = plain(raw);
      if (canonical(legacy) === canonical(port)) identical++;
      else diffFields(topic.id, i, legacy, port, differences);
      if (canonical(rt.modesFor(legacy)) === canonical(legacyModes(raw))) modesIdentical++;
      else
        differences.push({
          scope: topic.id,
          index: i,
          field: "modes",
          legacy: canonical(rt.modesFor(legacy)),
          port: canonical(legacyModes(raw)),
        });
      keys.add(raw.k);
      const ex = toExercise(raw, metaOf(topic.id));
      if (ExerciseSchema.safeParse(ex).success) schemaValid++;
      kinds.set(ex.kind, (kinds.get(ex.kind) ?? 0) + 1);
      if (raw.t === "mc" && raw.s.includes("<br>")) mapping.lineBreaks++;
      if (/<(?!br)[a-z/][^>]*>/i.test(raw.ex)) mapping.htmlStripped++;
      if (ex.kind === "choice" && ex.tags?.includes("mode:write")) mapping.writeAsChoice++;
      if (raw.t === "tl" && raw.decoy.length === 0) mapping.tilesWithoutDecoys++;
    }
    results.push({
      ...base,
      generators: [...topic.generators],
      idsMatch: canonical(rt.generatorIds(topic.id)) === canonical(topic.generators),
      items: itemsPerTopic,
      identical,
      modesIdentical,
      schemaValid,
      streamAligned: s.aligned(),
      distinctKeys: keys.size,
    });
  }

  // Banks: every row of every bank, rebuilt by index (as for spaced repetition).
  const legacyBanks = rt.banks();
  const banks: BankParity[] = Object.values(BANKS).map((bank) => {
    const legacyRows = legacyBanks.find((b) => b.id === bank.id)?.n ?? 0;
    const s = streams(rt, `parity:bank:${bank.id}`);
    let identical = 0;
    for (let i = 0; i < Math.max(bank.rows.length, legacyRows); i++) {
      const legacy = rt.bankItem(bank.id, i);
      const port = plain(bankItem(bank, i, s.port));
      if (canonical(legacy) === canonical(port)) identical++;
      else diffFields(`bank ${bank.id}`, i, legacy, port, differences);
    }
    return { id: bank.id, rows: bank.rows.length, legacyRows, identical, streamAligned: s.aligned() };
  });
  for (const b of legacyBanks)
    if (!BANKS[b.id])
      differences.push({ scope: `bank ${b.id}`, index: -1, field: "bank", legacy: "exists", port: "missing" });

  const data = compareData(rt, differences);
  return {
    itemsPerTopic,
    legacyFingerprint: legacyFingerprint(legacyDir),
    topics: results,
    banks,
    kasus,
    decks: Object.entries(decks).map(([name, d]) => ({ name, ...d })),
    data,
    differences,
    kinds: [...kinds].map(([kind, count]) => ({ kind, count })).sort((a, b) => a.kind.localeCompare(b.kind)),
    mapping,
  };
}
