// Runs the legacy adaptive engine in a Node `vm` for the parity tests (test-only; `legacy/` is only read).
//
// Same technique as lane 2b's generator parity (packages/content/src/parity): the legacy files run in one shared
// scope in legacy/build.mjs order, `Math.random` reads from a number source the test sets, and the test drives the
// port from a second `createRng` with the same seed. On top of lane 2b's files (00-core … 42-adapt) this loads
// 45-ui.js and cuts the session functions the engine ports out of the view files verbatim (mixPick, sessionNext,
// chapter progress, the Heute level estimate, the backup text). Only rendering is replaced: the stubs keep exactly
// the lines that draw random numbers (`pickMode` in renderAdaptive, `nextCur` and the spot choice in the Kasus modes,
// the deck draw in pronNew/mineNew) and capture the item instead of drawing it. Answers are fed back through the
// legacy callbacks (`genericDone`, the placement callback, `record` + `requeue` like the Kasus check handlers).
// `Date` inside the sandbox reads a clock the test sets, so legacy `today()` and `dayKey()` follow the test clock.

import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { LEGACY_RUNTIME_FILES } from "@dt/content/legacy-runtime";

export const REPO = resolve(import.meta.dirname, "../../../..");
const LEGACY = join(REPO, "legacy");

// biome-ignore lint/suspicious/noExplicitAny: values coming out of the legacy sandbox are untyped JSON
export type Json = any;

/** Cuts a top-level declaration that starts with `start` out of a legacy file (a one-line const or a function). */
export function extract(file: string, start: string): string {
  const src = readFileSync(join(LEGACY, file), "utf8");
  const at = src.indexOf(start);
  if (at < 0) throw new Error(`${file}: ${start} not found`);
  if (!start.startsWith("function")) return src.slice(at, src.indexOf("\n", at));
  let i = src.indexOf("{", at);
  let depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === "\\") i++;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return src.slice(at, i + 1);
  }
  throw new Error(`${file}: ${start} not closed`);
}

const EXTRACTS: [string, string][] = [
  ["src/js/50-hub.js", "const LVORD="],
  ["src/js/50-hub.js", "const visibleTopics="],
  ["src/js/50-hub.js", "function mixPick("],
  ["src/js/50-hub.js", "function sessionNext("],
  ["src/js/52-heute-view.js", "let PLAN="],
  ["src/js/52-heute-view.js", "let READ="],
  ["src/js/52-heute-view.js", "function markPlan("],
  ["src/js/52-heute-view.js", "const meanM="],
  ["src/js/52-heute-view.js", "function gramLevels("],
  ["src/js/55-kurs-view.js", "const chTopics="],
  ["src/js/55-kurs-view.js", "const tScore="],
  ["src/js/55-kurs-view.js", "function chProgress("],
  ["src/js/57-sprechen-view.js", "let SZS="],
  ["src/js/57-sprechen-view.js", "const saveSZ="],
  ["src/js/57-sprechen-view.js", "function szDone("],
  ["src/js/57-sprechen-view.js", "function szSetLvl("],
  ["src/js/80-stats-nav.js", "const BK_KEYS="],
  ["src/js/80-stats-nav.js", "function backupOut("],
];

/** Runs after the legacy code, in the same scope: render stubs and the harness API. */
const HARNESS = `
var CUR = "ueben";
let __cap = null;
const __frames = [];
renderToday = function () {};
cardFrame = function (meta, body) { __frames.push(String(meta) + String(body)); };
setActions = function () {};
showFB = function () {};
focusHead = function () {};
renderAdaptive = function (it, onDone) {
  const mode = it.forceMode || pickMode(it);
  __cap = { kind: "item", it, mode, done: (ok, m) => onDone(ok, m || mode) };
};
renderItem = function (it, host, onDone) { __cap = { kind: "item", it, mode: "mc", done: (ok) => onDone(ok) }; };
tapNew = function () { cur = nextCur(); __cap = { kind: "kasus", mode: "tap" }; };
typeNew = function () { cur = nextCur(); __cap = { kind: "kasus", mode: "type" }; };
caseNew = function () { cur = nextCur(true); __cap = { kind: "kasus", mode: "case" }; };
speakNew = function () { cur = nextCur(); __cap = { kind: "kasus", mode: "speak" }; };
spotNew = function () {
  cur = nextCur();
  const toks = npTokens(cur); let alt = -1, altW = null;
  if (Math.random() < .6) { const cand = toks.map((t, i) => t.alts.length ? i : -1).filter((i) => i >= 0); if (cand.length) { alt = rnd(cand); altW = rnd(toks[alt].alts); } }
  __cap = { kind: "kasus", mode: "spot", alt, altW };
};
mineNew = function () { const i = deckNext("mine", MINE.length); __cap = { kind: "kasus", mode: "mine", key: "mine#" + i }; };
pronNew = function () { const i = deckNext("pron", PR.length); __cap = { kind: "kasus", mode: "pron", key: "pron#" + i }; };
Object.assign(KFN, { tap: tapNew, type: typeNew, case: caseNew, spot: spotNew, speak: speakNew, mine: mineNew });

const __j = (x) => x == null ? null : JSON.parse(JSON.stringify(x));
const __unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
globalThis.__h = {
  /* legacy openSession without the DOM: the state lines in their order */
  open(id, sub) {
    st.topic = id; queue = []; GQ = [];
    SUB = sub ? { tp: id, sub } : null;
    if (id === "place") startPlacement(); else newRound(id, sub);
  },
  nextRound() { newRound(ROUND.tp, SUB && SUB.sub); },
  /* legacy closeSession: the state lines */
  close() { st.topic = null; saveSt(); SUB = null; ROUND = null; PLACE = null; },
  settings(o) { Object.assign(st, o); },
  next() {
    __cap = null; __frames.length = 0;
    sessionNext();
    if (__cap && __cap.kind === "item") return { kind: "item", key: __cap.it.k, topic: __cap.it.topic, mode: __cap.mode, item: __j(__cap.it) };
    if (__cap && __cap.kind === "kasus") {
      const c = __cap.mode === "mine" || __cap.mode === "pron" ? null : cur;
      return { kind: "kasus", mode: __cap.mode, key: __cap.key || null, alt: __cap.alt, altW: __cap.altW,
        phrase: c ? { template: T.indexOf(c.fr), noun: c.nk, number: c.num, determiner: c.d.id, adjective: c.adj } : null };
    }
    const html = __frames.join("");
    if (html.includes("Runde geschafft")) return { kind: "summary", html };
    if (html.includes("Heute ist nichts fällig")) return { kind: "empty" };
    if (html.includes("Dein Niveau")) return { kind: "placement-result", html };
    return { kind: "unknown", html };
  },
  answer(ok, mode) {
    const c = __cap; __cap = null;
    if (c.kind === "item") return c.done(ok, mode);
    if (c.mode === "pron") return record("pron", ok, { errs: ok ? [] : ["Pronomen"] });
    if (c.mode === "mine") return record("mine", ok);
    record(c.mode, ok, { c: cur.fr.c, errs: ok ? [] : ["Artikel"] });
    if (!ok) requeue(cur);
  },
  state() {
    return __j({
      RTG, IT, SEEN, PL, PLACE: PLACE && { ...PLACE, used: [...PLACE.used] },
      ROUND: ROUND && { ...ROUND, miss: ROUND.miss.map((x) => x.k) },
      GQ: GQ.map((q) => ({ k: q.it.k, topic: q.it.topic, wait: q.wait })),
      queue: queue.map((q) => ({ template: T.indexOf(q.fr), noun: q.nk, wait: q.wait })),
      S,
    });
  },
  setItems(it) { IT = it; },
  saveAdapt() { saveAdapt(); },
  dueKeys(tp, sub) { return dueKeys(tp || null, sub); },
  mastery(tp) { return mastery(tp); },
  getR(tp) { return getR(tp); },
  tScore(tp) { return tScore(tp); },
  dueCount() { return dueCount(); },
  topics() { return TOPICS.map((t) => t.id); },
  chapters() { return ["B2", "C1"].flatMap((lv) => KURS[lv].ch.map((c) => ({ lv, n: c.n, key: chKey(lv, c.n), p: chProgress(lv, c), topics: chTopics(c) }))); },
  gramLevels() { return __j(gramLevels()); },
  /* the extra things a learner leaves in the backup */
  read(key, i, oks) {
    READ[key + "-" + i] = { ok: oks.filter(Boolean).length, n: oks.length, d: dayKey(new Date()) }; store.set("kt6-read", READ);
    oks.forEach((x) => record("lesen", !!x, { topic: "lesen" }));
  },
  scenario(id, typ, lvl) { szDone({ id, typ }); if (lvl) szSetLvl({ id, typ }, lvl); },
  draft(id, text) { SZS.drafts[id] = text; saveSZ(); },
  star(i) { toggleStar(i); },
  chunks(ok) { record("chunks", ok, { topic: "chunks" }); },
  exam(key, score, lv) { const hist = store.get(key, []); hist.push({ d: new Date().toLocaleDateString("de-DE"), s: score, lv }); store.set(key, hist.slice(-20)); },
  backup() {
    backupOut();
    const m = /<textarea[^>]*>([\\s\\S]*?)<\\/textarea>/.exec(document.getElementById("bkBox").innerHTML);
    return __unesc(m[1]);
  },
};`;

export interface LegacyEngine {
  setRandom(next: () => number): void;
  setNow(ms: number): void;
  storage(): Record<string, string>;
  open(id: string, sub?: number[]): void;
  nextRound(): void;
  close(): void;
  settings(o: Record<string, unknown>): void;
  next(): Json;
  answer(ok: boolean, mode?: string): void;
  state(): Json;
  setItems(it: Json): void;
  saveAdapt(): void;
  dueKeys(tp?: string | null, sub?: number[]): string[];
  mastery(tp: string): number;
  getR(tp: string): number;
  tScore(tp: string): number;
  dueCount(): number;
  topics(): string[];
  chapters(): { lv: string; n: number; key: string; p: number; topics: string[] }[];
  gramLevels(): Json;
  read(key: string, i: number, oks: boolean[]): void;
  scenario(id: string, typ: string, lvl?: string): void;
  draft(id: string, text: string): void;
  star(i: number): void;
  chunks(ok: boolean): void;
  exam(key: string, score: number, lv: string): void;
  backup(): string;
}

/**
 * The one deliberate difference (see README "Parity"): legacy `snapItem` drops `noType`, `voc` and `h` when it keeps a
 * wrongly answered generated item, so a review of it may offer typing the original forbade (gModZu) or lose the
 * vocabulary rules (article optional). The port keeps the item as it was. With `fixSnapshot` (the default) the
 * harness gives legacy the same three fields, so everything else can be compared exactly; a test runs without it.
 */
const SNAP_FROM = "const snapItem=it=>JSON.parse(JSON.stringify({t:it.t,";
const SNAP_TO = "const snapItem=it=>JSON.parse(JSON.stringify({noType:it.noType,voc:it.voc,h:it.h,t:it.t,";

const sourceCache = new Map<boolean, string>();
function legacySource(fixSnapshot: boolean): string {
  const cached = sourceCache.get(fixSnapshot);
  if (cached) return cached;
  const files = [...LEGACY_RUNTIME_FILES, "src/js/45-ui.js"].map((f) => {
    let code = readFileSync(join(LEGACY, f), "utf8");
    if (fixSnapshot && f === "src/js/42-adapt.js") {
      if (!code.includes(SNAP_FROM)) throw new Error("snapItem changed in legacy");
      code = code.replace(SNAP_FROM, SNAP_TO);
    }
    return `/* ==== ${f} ==== */\n${code}`;
  });
  const cuts = EXTRACTS.map(([f, s]) => `/* ==== ${f}: ${s} ==== */\n${extract(f, s)}`);
  const source = `Math.random=function(){return __random()};
{const __D=Date;globalThis.Date=class extends __D{constructor(...a){if(a.length)super(...a);else super(__now())}static now(){return __now()}};}
(function(){\n"use strict";\n${files.join("\n")}\n${cuts.join("\n")}\n${HARNESS}\n})();`;
  sourceCache.set(fixSnapshot, source);
  return source;
}

function stubElement(): Record<string, unknown> {
  const el: Record<string, unknown> = {
    addEventListener() {},
    setAttribute() {},
    removeAttribute() {},
    focus() {},
    querySelector: () => el,
    querySelectorAll: () => [],
    style: {},
    classList: { add() {}, remove() {}, toggle() {} },
    innerHTML: "",
    textContent: "",
  };
  el.parentElement = el;
  return el;
}

/** Loads a fresh legacy engine. `storage` preloads localStorage (raw strings), as after a reload. */
export function loadLegacyEngine(
  storage: Record<string, string> = {},
  now = Date.UTC(2026, 9, 1, 8),
  fixSnapshot = true,
): LegacyEngine {
  const store = new Map(Object.entries(storage));
  const elements = new Map<string, Record<string, unknown>>();
  let clock = now;
  const localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
  const sandbox: Record<string, unknown> = {
    document: {
      getElementById: (id: string) => {
        let el = elements.get(id);
        if (!el) elements.set(id, (el = stubElement()));
        return el;
      },
      querySelectorAll: () => [],
      addEventListener() {},
      documentElement: stubElement(),
      body: stubElement(),
      activeElement: null,
    },
    window: {},
    localStorage,
    matchMedia: () => ({ matches: false }),
    location: { search: "", hash: "" },
    setTimeout: () => 0,
    __now: () => clock,
    __random: () => {
      throw new Error("legacy engine: call setRandom() first");
    },
  };
  runInNewContext(legacySource(fixSnapshot), sandbox, { filename: "legacy-engine.js" });
  const h = sandbox.__h as Omit<LegacyEngine, "setRandom" | "setNow" | "storage">;
  return {
    ...h,
    setRandom(next) {
      sandbox.__random = next;
    },
    setNow(ms) {
      clock = ms;
    },
    storage: () => Object.fromEntries(store),
  };
}
