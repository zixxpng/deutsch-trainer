// Kasus engine generator (legacy/src/data/kasus.js data, legacy/src/js/30-kasus-engine.js `build` and the parts of the
// Kasus modes that only depend on the phrase: tap slots, spot tokens, solution, explanation chain, hints).
// Which mode to show (auto mode, Elo) and the requeue after a mistake are the adaptive engine's job (lane 2c).

import type { Rng } from "@dt/core";
import { CTX, MINE, N, STEM, T } from "./data/kasus.js";
import { CI, CN, DER, EIN, GN, SIG, STRONG, cell, weakEnd } from "./tables.js";
import type {
  CaseLetter,
  Determiner,
  DeterminerGroup,
  DeterminerId,
  GapItem,
  Gender,
  KasusContext,
  KasusNoun,
  KasusTemplate,
} from "./types.js";
import type { GenContext } from "./util.js";

export const DETS: Readonly<Record<DeterminerId, Determiner>> = {
  der: { id: "der", grp: "der", label: "der/die/das", full: true },
  dies: { id: "dies", grp: "der", label: "dieser", stem: "dies", tab: SIG },
  jed: { id: "jed", grp: "der", label: "jeder", stem: "jed", tab: SIG, sg: true },
  alle: { id: "alle", grp: "der", label: "alle", stem: "all", tab: SIG, pl: true },
  ein: { id: "ein", grp: "ein", label: "ein", stem: "ein", tab: EIN, sg: true },
  kein: { id: "kein", grp: "ein", label: "kein", stem: "kein", tab: EIN },
  mein: { id: "mein", grp: "ein", label: "mein", stem: "mein", tab: EIN },
  dein: { id: "dein", grp: "ein", label: "dein", stem: "dein", tab: EIN },
  Ihr: { id: "Ihr", grp: "ein", label: "Ihr (Sie)", stem: "Ihr", tab: EIN },
  unser: { id: "unser", grp: "ein", label: "unser", stem: "unser", tab: EIN },
  sein: { id: "sein", grp: "ein", label: "sein (er)", stem: "sein", tab: EIN },
  ihr: { id: "ihr", grp: "ein", label: "ihr (sie)", stem: "ihr", tab: EIN },
  null: { id: "null", grp: "null", label: "kein Artikel" },
  viele: { id: "viele", grp: "null", label: "viele", stem: "viel", tab: SIG, pl: true },
  einige: { id: "einige", grp: "null", label: "einige", stem: "einig", tab: SIG, pl: true },
  wenige: { id: "wenige", grp: "null", label: "wenige", stem: "wenig", tab: SIG, pl: true },
  zwei: { id: "zwei", grp: "null", label: "zwei", fixed: "zwei", pl: true, noGen: true },
};

/** Trainer settings that steer the phrase choice (legacy `st.cases`, `st.dets`, `st.ctx`, `st.traps`). */
export interface KasusSettings {
  cases: Record<CaseLetter, boolean>;
  dets: Record<DeterminerGroup, boolean>;
  ctx: Record<KasusContext, boolean>;
  /** "Fallen-Fokus": prefer Genitiv, n-Deklination and adjective nouns. */
  traps: boolean;
}

/** Legacy defaults (DEF in 20-state.js). */
export const DEFAULT_KASUS_SETTINGS: KasusSettings = {
  cases: { N: true, A: true, D: true, G: true },
  dets: { der: true, ein: true, null: true },
  ctx: { wohnen: true, uni: true, amt: true, job: true, text: true },
  traps: false,
};

/** One piece of a word; `h` marks the ending (highlighted in the solution). */
export interface KasusPart {
  t: string;
  h?: true;
}
export type KasusRole = "Artikel" | "Adjektiv" | "Nomen";
export interface KasusSlot {
  role?: KasusRole;
  stem?: string;
  ans?: string[];
  opts?: string[];
  fixed?: string;
}
export interface KasusToken {
  w: string;
  role: KasusRole;
  alts: string[];
}
export interface KasusChainStep {
  k: string;
  v: string;
  r?: string;
}

/**
 * Everything the Kasus modes need for one phrase (the shape requested for `KasusPhrase` in CCR-021). All text is
 * plain (no HTML); `words` keeps the ending of each word separate so a view can highlight it.
 */
export interface KasusPhraseData {
  /** Index in the template bank T (legacy `T.indexOf(fr)`). */
  template: number;
  context: KasusContext;
  contextLabel: string;
  case: CaseLetter;
  caseName: string;
  /** Why this case (legacy `fr.why`). */
  trigger: string;
  /** The template sentence with verb agreement applied; "___" is the gap. */
  sentence: string;
  /** The phrase starts the sentence (capitalise its first word). */
  leading: boolean;
  noun: string;
  number: "s" | "p";
  determiner: DeterminerId;
  /** Gender column: 0 m, 1 f, 2 n, 3 plural. */
  genderIndex: number;
  adjective: string | null;
  adjectiveEnding: { e: string; mode: "weak" | "leer" | "strong" };
  /** Accepted phrases; each is a list of words, each word a list of parts (legacy `opts`). */
  words: KasusPart[][][];
  /** Accepted phrases as text (first = model answer). */
  answers: string[];
  /** Role of each word of a phrase. */
  roles: KasusRole[];
  /** Why the noun ending is what it is (legacy `np.why`). */
  nounWhy: string;
  /** Full sentence with the model answer. */
  solution: string;
  /** Tap mode: one slot per word (stem + ending choices). */
  slots: KasusSlot[];
  /** Spot mode: each word with the wrong forms it may be replaced by. */
  tokens: KasusToken[];
  /** The five-step explanation. */
  chain: KasusChainStep[];
  /** How the phrase is usually spoken (contraction, e.g. "zum"), if any. */
  spoken?: string;
  hints: { determiner: string | null; adjective: string | null; noun: string; plural: boolean; gender: string | null };
}

const ADJE = ["e", "en", "em", "er", "es"];
const ARTICLE: Readonly<Record<Gender, string>> = { m: "der", f: "die", n: "das" };
const GENDER_INDEX: Readonly<Record<Gender, number>> = { m: 0, f: 1, n: 2 };

const gi = (g: Gender, num: "s" | "p"): number => (num === "p" ? 3 : GENDER_INDEX[g]);
const txt = (p: readonly KasusPart[]): string => p.map((x) => x.t).join("");
const verbAgree = (t: string, num: string): string =>
  t.replace(/\{([^|}]*)\|([^}]*)\}/g, (_m, a: string, b: string) => (num === "p" ? b : a));

function noun(nk: string): KasusNoun {
  const n = N[nk];
  if (!n) throw new Error(`Kasus noun ${nk} missing`);
  return n;
}

interface DetParts {
  parts: KasusPart[];
  end: string;
}
function detParts(d: Determiner, ci: number, g: number): DetParts | null {
  if (d.id === "null") return null;
  if (d.full) return { parts: [{ t: cell(DER, ci, g), h: true }], end: "x" };
  if (d.fixed) return { parts: [{ t: d.fixed }], end: "" };
  const e = cell(d.tab ?? SIG, ci, g);
  return { parts: [{ t: d.stem ?? "" }, { t: e, h: true }], end: e };
}
function adjEnding(d: Determiner, ci: number, g: number): KasusPhraseData["adjectiveEnding"] {
  if (d.grp === "der") return { e: weakEnd(ci, g), mode: "weak" };
  if (d.grp === "ein")
    return cell(EIN, ci, g) === "" ? { e: cell(STRONG, ci, g), mode: "leer" } : { e: weakEnd(ci, g), mode: "weak" };
  return { e: cell(STRONG, ci, g), mode: "strong" };
}
function nounParts(n: KasusNoun, ci: number, num: "s" | "p", ae: string): { opts: KasusPart[][]; why: string } {
  if (n.adjN)
    return {
      opts: [[{ t: n.w }, { t: ae, h: true }]],
      why: `Adjektiv-Nomen: gleiche Endung wie ein Adjektiv an dieser Stelle → -${ae}`,
    };
  if (num === "p") {
    const b = n.pl ?? "";
    if (ci === 2 && !/[ns]$/.test(b)) return { opts: [[{ t: b }, { t: "n", h: true }]], why: "Dativ Plural → + n" };
    if (ci === 2)
      return {
        opts: [[{ t: b }]],
        why: `Dativ Plural, aber der Plural endet schon auf -${b.slice(-1)} → kein zusätzliches n`,
      };
    return { opts: [[{ t: b }]], why: "Plural, keine Extra-Endung" };
  }
  if (n.weak && ci > 0)
    return {
      opts: [[{ t: n.w }, { t: n.weak.slice(n.w.length), h: true }]],
      why: `n-Deklination: alle Fälle außer Nom. Sg. → -${n.weak.slice(n.w.length)}`,
    };
  if (n.weak) return { opts: [[{ t: n.w }]], why: "n-Deklination, aber im Nom. Sg. ohne Endung" };
  if (ci === 3 && n.g !== "f" && n.gen) {
    const gen = n.gen;
    return {
      opts: gen.map((x) => [{ t: n.w }, { t: x.slice(n.w.length), h: true }]),
      why: `Genitiv m/n → + ${(gen[0] ?? "").slice(n.w.length)}${gen.length > 1 ? ` (auch: ${gen.slice(1).join(", ")})` : ""}`,
    };
  }
  return { opts: [[{ t: n.w }]], why: "keine Änderung" };
}

function pickTemplate(rng: Rng, st: KasusSettings, allCases: boolean): KasusTemplate {
  const detOk = (t: KasusTemplate) => t.d.some((k) => st.dets[DETS[k].grp]);
  let pool: readonly KasusTemplate[] = T.filter((t) => (allCases || st.cases[t.c]) && st.ctx[t.x] && detOk(t));
  if (!pool.length) pool = T.filter(detOk);
  if (!pool.length) pool = T;
  if (st.traps && rng.next() < 0.6) {
    const tr = pool.filter((t) => t.c === "G" || t.n.some((k) => noun(k).weak || noun(k).adjN));
    if (tr.length) pool = tr;
  }
  return rng.pick(pool);
}

/** The phrase engine's raw result (legacy `cur`). */
export interface KasusBuild {
  fr: KasusTemplate;
  n: KasusNoun;
  nk: string;
  ci: number;
  num: "s" | "p";
  d: Determiner;
  g: number;
  adj: string | null;
  ae: KasusPhraseData["adjectiveEnding"];
  dp: DetParts | null;
  np: { opts: KasusPart[][]; why: string };
  ap: KasusPart[] | null;
  opts: KasusPart[][][];
}

/**
 * Legacy `build(fixed, allCases)`: a template, a noun, number, determiner and maybe an adjective that fit together.
 * `fixed` rebuilds a given template + noun (used to repeat a phrase after a mistake); it may return null.
 */
export function buildKasus(
  rng: Rng,
  st: KasusSettings = DEFAULT_KASUS_SETTINGS,
  allCases = false,
  fixed?: { template: number; noun: string },
): KasusBuild | null {
  for (let tries = 0; tries < 300; tries++) {
    const fr = fixed ? T[fixed.template] : pickTemplate(rng, st, allCases);
    if (!fr) throw new Error(`Kasus template ${fixed?.template} missing`);
    const nk = fixed ? fixed.noun : rng.pick(fr.n);
    const n = noun(nk);
    const nums = [...fr.num].filter((x) => (x === "p" ? !!(n.pl || n.adjN) : !n.plOnly)) as ("s" | "p")[];
    if (!nums.length) {
      if (fixed) return null;
      continue;
    }
    const ci = CI[fr.c];
    const num: "s" | "p" = nums.length === 2 ? (rng.next() < 0.4 ? "p" : "s") : (nums[0] ?? "s");
    const dets = fr.d
      .map((k) => DETS[k])
      .filter(
        (d) =>
          (st.dets[d.grp] || tries > 150) &&
          !(d.sg && num === "p") &&
          !(d.pl && num === "s") &&
          !(d.noGen && ci === 3) &&
          !(d.id === "null" && num === "s" && n.pl && fr.d.length > 1),
      );
    if (!dets.length) {
      if (fixed && tries > 40) return null;
      continue;
    }
    const d = rng.pick(dets);
    const g = gi(n.g, num);
    let adj: string | null = null;
    if (fr.a.length) {
      const need = d.id === "null" && !n.adjN;
      if (need || !fr.adjOpt || rng.next() < 0.6) adj = rng.pick(fr.a);
    }
    const ae = adjEnding(d, ci, g);
    const dp = detParts(d, ci, g);
    const np = nounParts(n, ci, num, ae.e);
    const ap: KasusPart[] | null = adj ? [{ t: STEM[adj] || adj }, { t: ae.e, h: true }] : null;
    const opts = np.opts.map((nn) => {
      const arr: KasusPart[][] = [];
      if (dp) arr.push(dp.parts);
      if (ap) arr.push(ap);
      arr.push(nn);
      return arr;
    });
    return { fr, n, nk, ci, num, d, g, adj, ae, dp, np, ap, opts };
  }
  return fixed ? null : buildKasus(rng, st, true);
}

/** Tap mode slots (legacy `slotsFor`). */
export function kasusSlots(c: KasusBuild): KasusSlot[] {
  const s: KasusSlot[] = [];
  if (c.d.id !== "null") {
    if (c.d.full) {
      const w = cell(DER, c.ci, c.g);
      s.push({ role: "Artikel", stem: "d", ans: [w.slice(1)], opts: ["er", "ie", "as", "en", "em", "es"] });
    } else if (c.d.fixed) s.push({ fixed: c.d.fixed });
    else {
      const e = cell(c.d.tab ?? SIG, c.ci, c.g);
      s.push({
        role: "Artikel",
        stem: c.d.stem ?? "",
        ans: [e || "–"],
        opts: c.d.grp === "ein" ? ["–", ...ADJE] : [...ADJE],
      });
    }
  }
  if (c.adj) s.push({ role: "Adjektiv", stem: STEM[c.adj] || c.adj, ans: [c.ae.e], opts: [...ADJE] });
  const n = c.n;
  if (n.adjN) s.push({ role: "Nomen", stem: n.w, ans: [c.ae.e], opts: [...ADJE] });
  else if (c.num === "p") {
    const pl = n.pl ?? "";
    s.push({ role: "Nomen", stem: pl, ans: [c.ci === 2 && !/[ns]$/.test(pl) ? "n" : "–"], opts: ["–", "n"] });
  } else {
    const ans = c.np.opts.map((o) => (o.length > 1 ? (o[1]?.t ?? "") : "–"));
    const base = /e$/.test(n.w) ? ["–", "n", "s"] : ["–", "s", "es", "en"];
    const order = ["–", "n", "en", "s", "es"];
    s.push({ role: "Nomen", stem: n.w, ans, opts: order.filter((x) => base.includes(x) || ans.includes(x)) });
  }
  return s;
}

function rolesOf(c: KasusBuild): KasusRole[] {
  const roles: KasusRole[] = [];
  if (c.dp) roles.push("Artikel");
  if (c.ap) roles.push("Adjektiv");
  roles.push("Nomen");
  return roles;
}

/** Spot mode tokens: each word with the wrong forms that may replace it (legacy `npTokens`). */
export function kasusTokens(c: KasusBuild): KasusToken[] {
  const parts = c.opts[0] ?? [];
  const roles = rolesOf(c);
  const accepted = new Set(c.opts.map((o) => o.map(txt).join(" ").toLowerCase()));
  const n = c.n;
  return parts.map((p, i) => {
    const w = txt(p);
    const role = roles[i] ?? "Nomen";
    let alts: string[] = [];
    if (role === "Artikel") {
      const safe = !n.adjN && !n.weak && !n.plOnly && !(!c.adj && n.pl === n.w) && !c.d.fixed;
      if (safe)
        alts = c.d.full
          ? ["der", "die", "das", "den", "dem", "des"]
          : (c.d.grp === "ein" ? ["", "e", "en", "em", "er", "es"] : ADJE).map((e) => (c.d.stem ?? "") + e);
    } else if (role === "Adjektiv") {
      const s = (c.adj && STEM[c.adj]) || c.adj || "";
      alts = ADJE.map((e) => s + e);
    } else if (n.adjN) alts = ADJE.map((e) => n.w + e);
    else if (n.plOnly) alts = [];
    else if (c.num === "p") {
      const pl = n.pl ?? "";
      if (!n.weak && !/[ns]$/.test(pl)) alts = [c.ci === 2 ? pl : `${pl}n`];
    } else if (n.weak) alts = [c.ci === 0 ? n.weak : n.w];
    else if (n.g !== "f") alts = c.ci === 3 ? [n.w] : [`${n.w}s`];
    alts = alts
      .filter((a) => a !== w && a)
      .filter((a) => {
        const ws = parts.map(txt);
        ws[i] = a;
        return !accepted.has(ws.join(" ").toLowerCase());
      });
    return { w, role, alts };
  });
}

/** Spot mode: with probability 0.6 one word is replaced by a wrong form (legacy `spotNew`). alt = -1: all correct. */
export function kasusSpot(tokens: readonly KasusToken[], rng: Rng): { alt: number; word: string | null } {
  let alt = -1;
  let word: string | null = null;
  if (rng.next() < 0.6) {
    const cand = tokens.map((t, i) => (t.alts.length ? i : -1)).filter((i) => i >= 0);
    if (cand.length) {
      alt = rng.pick(cand);
      word = rng.pick(tokens[alt]?.alts ?? []);
    }
  }
  return { alt, word };
}

const capFirst = (s: string): string => s.replace(/^([a-zäöü])/, (_m, c: string) => c.toUpperCase());

/** The five-step explanation (legacy `chainHTML`), as plain text. */
function kasusChain(c: KasusBuild): { chain: KasusChainStep[]; spoken?: string } {
  const out: KasusChainStep[] = [];
  const nn = c.n.adjN ? (c.n.disp ?? c.n.w) : `${ARTICLE[c.n.g]} ${c.n.w}`;
  const gname = c.n.plOnly ? "nur Plural" : c.n.adjN ? "Adjektiv-Nomen" : (GN[GENDER_INDEX[c.n.g]] ?? "");
  out.push({ k: "Nomen", v: `${nn} · ${gname}${c.num === "p" ? " · Plural" : " · Singular"}`, r: "Artikel" });
  out.push({ k: "Kasus", v: `${c.fr.why} → ${CN[c.ci]}`, r: "Kasus" });
  const dw = c.dp ? txt(c.dp.parts) : "";
  let a3: string;
  if (c.d.id === "null") a3 = "kein Artikel → niemand zeigt das Signal";
  else if (c.d.grp === "null") a3 = `„${dw}“ wirkt wie kein Artikel → das Adjektiv trägt das Signal`;
  else if (c.d.grp === "der") a3 = `„${dw}“ ist ein der-Wort und zeigt das Signal selbst`;
  else if (c.dp?.end === "") a3 = `„${dw}“ ist hier nackt (kein Signal)`;
  else a3 = `„${dw}“ zeigt das Signal -${c.dp?.end ?? ""}`;
  out.push({ k: "Artikel", v: a3, r: "Artikel" });
  if (c.adj) {
    let a4: string;
    if (c.ae.mode === "weak")
      a4 = `Signal steht im Artikel → ${c.ae.e === "e" ? "Nom. Sg. / Akk. f-n Sg. → -e" : "alle anderen Felder → -en"}`;
    else if (c.ae.mode === "leer") a4 = `Artikel nackt → Adjektiv übernimmt das Signal → -${c.ae.e}`;
    else
      a4 =
        c.ci === 3 && (c.g === 0 || c.g === 2)
          ? "Genitiv m/n ohne Artikel: Signal sitzt am Nomen (-s) → -en"
          : `Adjektiv bekommt die Signal-Endung → -${c.ae.e}`;
    const stem = STEM[c.adj];
    out.push({ k: "Adjektiv", v: (stem ? `${c.adj} → ${stem}- · ` : "") + a4, r: "Adjektiv" });
  } else out.push({ k: "Adjektiv", v: "kein Adjektiv" });
  out.push({ k: "Nomen-End.", v: c.np.why, r: "Nomen" });
  if (c.fr.con && c.d.id === "der") {
    const short = c.fr.con[dw];
    if (short)
      return {
        chain: out,
        spoken: `${short} ${(c.opts[0] ?? []).slice(1).map(txt).join(" ")}`,
      };
  }
  return { chain: out };
}

/** All mode data for one phrase. */
export function kasusPhrase(c: KasusBuild): KasusPhraseData {
  const sentence = verbAgree(c.fr.t, c.num);
  const leading = c.fr.t.startsWith("___");
  const answers = c.opts.map((o) => o.map(txt).join(" "));
  const model = answers[0] ?? "";
  const { chain, spoken } = kasusChain(c);
  const n = c.n;
  const phrase: KasusPhraseData = {
    template: T.indexOf(c.fr),
    context: c.fr.x,
    contextLabel: CTX[c.fr.x],
    case: c.fr.c,
    caseName: CN[c.ci] ?? "",
    trigger: c.fr.why,
    sentence,
    leading,
    noun: c.nk,
    number: c.num,
    determiner: c.d.id,
    genderIndex: c.g,
    adjective: c.adj,
    adjectiveEnding: c.ae,
    words: c.opts,
    answers,
    roles: rolesOf(c),
    nounWhy: c.np.why,
    solution: sentence.replace("___", leading ? capFirst(model) : model),
    slots: kasusSlots(c),
    tokens: kasusTokens(c),
    chain,
    hints: {
      determiner: c.d.id !== "null" ? c.d.label : null,
      adjective: c.adj,
      noun: n.adjN ? (n.disp ?? n.w) : n.w,
      plural: c.num === "p" && !n.plOnly,
      gender: !n.adjN && !n.plOnly ? `${ARTICLE[n.g]} ${n.w}` : null,
    },
  };
  if (spoken !== undefined) phrase.spoken = spoken;
  return phrase;
}

/** Stable progress key of a phrase (the legacy app did not key Kasus phrases). */
export const kasusKey = (p: KasusPhraseData): string =>
  `kasus|${p.template}|${p.noun}|${p.number}|${p.determiner}|${p.adjective ?? "-"}`;

export interface KasusGenOptions {
  settings?: KasusSettings;
  /** Case mode draws from all cases regardless of the case filter (legacy `nextCur(true)`). */
  allCases?: boolean;
}

/** One phrase, like the Kasus trainer draws it. */
export function genKasus(rng: Rng, options: KasusGenOptions = {}): KasusPhraseData {
  const c = buildKasus(rng, options.settings ?? DEFAULT_KASUS_SETTINGS, options.allCases ?? false);
  if (!c) throw new Error("Kasus engine found no phrase");
  return kasusPhrase(c);
}

// ---------- "Meine Fehler" (legacy mineNew): typed gap items from the owner's own error log ----------

/** The "Meine Fehler" item at row `i`, or null. */
export function mineItem(i: number): GapItem | null {
  const row = MINE[i];
  if (!row) return null;
  const [raw, accepted, ex] = row;
  const m = /\(([^)]*)\)\s*$/.exec(raw);
  const item: GapItem = {
    t: "gap",
    q: "Ergänze die Lücke.",
    s: raw.replace(/\s*\([^)]*\)\s*$/, ""),
    answers: [...accepted],
    ex,
    k: `mine#${i}`,
    bank: "mine",
    bi: i,
  };
  if (m?.[1] !== undefined) item.h = m[1];
  return item;
}

export function gMine({ rng, decks }: GenContext): GapItem {
  const i = decks.next("mine", MINE.length, rng);
  const item = mineItem(i);
  if (!item) throw new Error(`MINE ${i} missing`);
  return item;
}
