// Runs the legacy generators in a Node `vm` (Node only; used by the parity harness, its tests and the one-off
// generator-data import). The legacy app concatenates its files into one scope (legacy/build.mjs); we run the same
// files in the same order up to the adaptive engine (42-adapt.js), which defines `modesFor`, and leave out the views.
//
// Randomness: `Math.random` inside the sandbox reads from a number source the caller sets with `setRandom`, so the
// legacy code and the TypeScript port can be driven by the same stream (see report.ts for the method).
// `legacy/` is only read, never changed.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

/** Files in legacy/build.mjs order, from the core helpers to the adaptive engine. */
export const LEGACY_RUNTIME_FILES = [
  "src/js/00-core.js",
  "src/js/10-tables.js",
  "src/data/kasus.js",
  "src/data/verben.js",
  "src/data/satzbau.js",
  "src/data/extra.js",
  "src/data/redemittel.js",
  "src/data/redemittel-buch.js",
  "src/data/decks-pronomen.js",
  "src/data/buch-b2.js",
  "src/data/buch-c1.js",
  "src/data/sprechen.js",
  ...["b2", "c1"].flatMap((lv) =>
    Array.from({ length: 10 }, (_, i) => `src/data/kd/${lv}-${String(i + 1).padStart(2, "0")}.js`),
  ),
  "src/data/wortschatz.js",
  "src/data/topics.js",
  "src/data/kurs.js",
  "src/data/grammatik.js",
  "src/js/20-state.js",
  "src/js/30-kasus-engine.js",
  "src/js/40-generic.js",
  "src/js/42-adapt.js",
] as const;

/** A legacy exercise item as the generators return it (plain JSON after leaving the sandbox). */
export type LegacyRawItem = Record<string, unknown>;

/** The Kasus engine's phrase object (`build()`), reduced to plain JSON by the harness. */
export interface LegacyKasusSnapshot {
  template: number;
  noun: string;
  ci: number;
  num: string;
  det: string;
  g: number;
  adj: string | null;
  ae: { e: string; mode: string };
  opts: { t: string; h?: boolean }[][][];
  nounWhy: string;
  slots: unknown[];
  tokens: unknown[];
  solution: string;
  chain: string;
  spot: { alt: number; altW: string | null };
}

export interface LegacyKasusSettings {
  cases: Record<"N" | "A" | "D" | "G", boolean>;
  dets: Record<"der" | "ein" | "null", boolean>;
  ctx: Record<"wohnen" | "uni" | "amt" | "job" | "text", boolean>;
  traps: boolean;
}

export interface LegacyRuntime {
  /** Sets the source of `Math.random` inside the legacy scope. */
  setRandom(next: () => number): void;
  /** Forgets all deck state (legacy `kt4-decks`), as on a fresh install. */
  resetDecks(): void;
  /** Topic ids in legacy order (TOPICS). */
  topicIds(): string[];
  /** Generator ids of a topic, in legacy order (same scheme as content/topics.json). */
  generatorIds(topicId: string): string[];
  /** One item the way the legacy topic draw picks it: `rnd(TOPIC[tp].g)()` (without the recent-items filter). */
  drawTopic(topicId: string): LegacyRawItem;
  /** Calls the generator at `index` of the topic's list. */
  callGenerator(topicId: string, index: number): LegacyRawItem;
  /** Bank ids and sizes (BANKREG). */
  banks(): { id: string; n: number }[];
  /** `BANKREG[id].make(i)`: the bank item at a fixed index (used for reviews). */
  bankItem(id: string, index: number): LegacyRawItem | null;
  /** Legacy `modesFor(it)` (presentation modes the adaptive engine may choose from). */
  modesFor(item: LegacyRawItem): string[];
  /** Next index of a persisted deck (`deckNext`). */
  deckNext(id: string, n: number): number;
  /** Kasus engine: settings, then `build()` and everything the modes derive from its result. */
  setKasusSettings(settings: LegacyKasusSettings): void;
  kasus(allCases: boolean): LegacyKasusSnapshot;
  /** Rows of the pronoun deck (PR) and of "Meine Fehler" (MINE). */
  pronounRow(index: number): unknown;
  mineRow(index: number): unknown;
  /** A legacy data constant by name, as JSON (only names listed in DATA_NAMES). */
  data(name: string): unknown;
  /** Length of TRENN before buch-c1.js extended it. */
  trennBaseLength(): number;
}

/** Legacy constants the port copies (see legacy-import/generator-data.ts). */
export const DATA_NAMES = [
  // kasus.js
  "N",
  "STEM",
  "CTX",
  "T",
  "MINE",
  // verben.js
  "SUBJ",
  "AUXF",
  "V",
  "FOLLOW",
  "PREDS",
  "PERS",
  "K2C",
  "K2F",
  "K2S",
  "K2IND",
  "K2PAST",
  "K2BANK",
  "K1V",
  "K1ST",
  "SPK",
  "SPKPL",
  "PV",
  "PT",
  "MODS",
  "MODPRT",
  "MSUB",
  "LASSEN",
  "REFL",
  "TRENN",
  // satzbau.js (+ extra.js)
  "CONTR",
  "VP",
  "PCONF",
  "PCASE",
  "WS",
  "MFP",
  "MFV",
  "NS",
  "NSC",
  "NSD",
  "NSX",
  "KA",
  "KAC",
  "KAD",
  "KAX",
  "ZW",
  "ZWX",
  "REL",
  "RN",
  "RT",
  "CN2",
  "ZUF",
  "ZUP",
  "UMZU",
  "IQ",
  "IQF",
  "NEG",
  "NOM",
  "PA",
  "ES",
  "MP",
  "KOMP",
  "WV",
  // decks-pronomen.js
  "PR",
  // buch-b2.js
  "NEGWB",
  "NEGW",
  "VERGL",
  "ALSOB",
  "WER",
  "INDEF",
  "NVV",
  "TEXTZ",
  "MODSATZ",
  "ADJP",
  "NOMV",
  "NOMS",
  "GENP",
  "GENF",
  // buch-c1.js
  "KON1",
  "KON2",
  "REDE",
  "SUBJOBJ",
  "WEITERF",
  "NVTK",
  "NVKF",
  "NVPE",
  "ZUALS",
  "INFZ",
  "PASSC1",
  "MODPART",
  "MODC1",
  "MODBEH",
  "MODVER",
  "KONDC1",
  "MODALIT",
  // 10-tables.js
  "DER",
  "SIG",
  "EIN",
  "STRONG",
] as const;

/** Inserted before buch-c1.js, which appends to TRENN. */
const SNAPSHOT_TRENN = "const __TRENN0=TRENN.length;";

/** Runs at the end of the shared scope: exposes what the harness needs. */
const EXPORT = `
const __genId = (f) => f.bankId ? "bank:" + f.bankId : f.vocabScope ? "vocab:" + f.vocabScope : f.name || null;
const __json = (x) => x == null ? null : JSON.parse(JSON.stringify(x));
const __strip = (s) => String(s).replace(/<[^>]*>/g, "");
const __DATA = {${DATA_NAMES.join(",")}};
globalThis.__rt = {
  resetDecks() { DECKS = {}; },
  topicIds() { return TOPICS.map((t) => t.id); },
  generatorIds(tp) { return (TOPIC[tp].g || []).map(__genId); },
  drawTopic(tp) { return __json(rnd(TOPIC[tp].g)()); },
  callGenerator(tp, i) { return __json(TOPIC[tp].g[i]()); },
  banks() { return Object.keys(BANKREG).map((id) => ({ id, n: BANKREG[id].n })); },
  bankItem(id, i) { return __json(BANKREG[id].make(i)); },
  modesFor(it) { return modesFor(it); },
  deckNext(id, n) { return deckNext(id, n); },
  setKasusSettings(s) { st.cases = Object.assign({}, s.cases); st.dets = Object.assign({}, s.dets); st.ctx = Object.assign({}, s.ctx); st.traps = s.traps; },
  kasus(allCases) {
    const c = build(null, allCases);
    /* spotNew: which word is replaced by a wrong form (same lines as the legacy mode) */
    const toks = npTokens(c); let alt = -1, altW = null;
    if (Math.random() < .6) { const cand = toks.map((t, i) => t.alts.length ? i : -1).filter((i) => i >= 0); if (cand.length) { alt = rnd(cand); altW = rnd(toks[alt].alts); } }
    return __json({
      template: T.indexOf(c.fr), noun: c.nk, ci: c.ci, num: c.num, det: c.d.id, g: c.g, adj: c.adj, ae: c.ae,
      opts: c.opts, nounWhy: c.np.why, slots: slotsFor(c), tokens: toks, solution: __strip(solution(c)),
      chain: chainHTML(c), spot: { alt, altW },
    });
  },
  pronounRow(i) { return __json(PR[i]); },
  mineRow(i) { return __json(MINE[i]); },
  data(name) { return __json(__DATA[name]); },
  trennBaseLength() { return __TRENN0; },
};`;

function stubElement(): Record<string, unknown> {
  return {
    addEventListener() {},
    setAttribute() {},
    removeAttribute() {},
    style: {},
    classList: { add() {}, remove() {}, toggle() {} },
  };
}

/** Loads the legacy runtime from `legacyDir` (the repository's `legacy/` folder). */
export function loadLegacyRuntime(legacyDir: string): LegacyRuntime {
  const sources = LEGACY_RUNTIME_FILES.map((file) => {
    let code = readFileSync(join(legacyDir, file), "utf8");
    if (file === "src/data/buch-c1.js") code = `${SNAPSHOT_TRENN}\n${code}`;
    if (file === "src/data/topics.js") {
      // Tag vocabulary generators with their scope so ids can be read back (as lane 2a's import does).
      code = `{const g0=gVocab;gVocab=function(scope){const f=g0(scope);f.vocabScope=scope;return f}}\n${code}`;
    }
    return `/* ==== ${file} ==== */\n${code}`;
  });
  const code = `Math.random=function(){return __random()};\n(function(){\n"use strict";\n${sources.join("\n")}\n${EXPORT}\n})();`;
  const sandbox: Record<string, unknown> = {
    document: {
      getElementById: () => stubElement(),
      addEventListener() {},
      documentElement: stubElement(),
      body: stubElement(),
    },
    window: {},
    localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 },
    matchMedia: () => ({ matches: false }),
    location: { search: "" },
    __random: () => {
      throw new Error("legacy runtime: call setRandom() first");
    },
  };
  runInNewContext(code, sandbox, { filename: "legacy-runtime.js" });
  const rt = sandbox.__rt as Omit<LegacyRuntime, "setRandom">;
  if (!rt) throw new Error("legacy runtime did not export");
  return {
    ...rt,
    setRandom(next) {
      sandbox.__random = next;
    },
  };
}
