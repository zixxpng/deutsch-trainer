// Prepositions, word order, connectors and style (legacy/src/data/satzbau.js with the rows extra.js appends), ported
// to the Rng. Random numbers are drawn in the legacy order.

import {
  CN2,
  CONTR,
  ES,
  IQ,
  IQF,
  KA,
  KAC,
  KAD,
  KAX,
  KOMP,
  MFP,
  MFV,
  MP,
  NEG,
  NOM,
  NS,
  NSC,
  NSD,
  NSX,
  PA,
  PCASE,
  PCONF,
  REL,
  RN,
  RT,
  UMZU,
  VP,
  WS,
  WV,
  ZUF,
  ZUP,
  ZW,
  ZWX,
} from "./data/satzbau.js";
import { CI, DER, EIN, cell } from "./tables.js";
import type { CaseLetter, GenderOrPlural, McItem, TilesItem, VerbPrep } from "./types.js";
import { type GenContext, cap1, opts } from "./util.js";
import { MODV, wrongZu, zuInf } from "./verben.js";

const GI: Readonly<Record<GenderOrPlural, number>> = { m: 0, f: 1, n: 2, p: 3 };
const ART: Readonly<Record<GenderOrPlural, string>> = { m: "der", f: "die", n: "das", p: "die" };

function req<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`${what} missing`);
  return v;
}
const isGender = (g: string): g is GenderOrPlural => g === "m" || g === "f" || g === "n" || g === "p";

function npForm(g: GenderOrPlural, noun: string, cas: CaseLetter, det?: string): string {
  const gi2 = GI[g];
  const ci2 = CI[cas];
  const art = !det || det === "der" ? cell(DER, ci2, gi2) : det + cell(EIN, ci2, gi2);
  let n = noun;
  if (g === "p" && cas === "D" && !/[ns]$/.test(n)) n += "n";
  return `${art} ${n}`;
}
function pp(prep: string, np: string): string {
  const a = np.split(" ")[0] ?? "";
  const r = np.slice(a.length);
  const k = `${prep} ${a}`;
  return (CONTR[k] || k) + r;
}

// ---------- Verb + Präposition ----------
function altP(e: VerbPrep): string[] {
  const stem = e.v.replace(/ \S+$/, "");
  const sib = VP.filter((x) => x.v.replace(/ \S+$/, "") === stem).map((x) => x.p);
  return req(PCONF[e.p], `PCONF ${e.p}`).filter((q) => !sib.includes(q) && !(e.no || []).includes(q));
}

export function gVP({ rng, decks }: GenContext): McItem {
  const e = req(VP[decks.next("vp", VP.length, rng)], "VP row");
  const fr = rng.pick(e.f);
  const [g = "", noun = ""] = rng.pick(e.n).split(":");
  if (!isGender(g)) throw new Error(`VP noun gender ${g}`);
  const np = npForm(g, noun, e.c);
  const other = e.c === "A" ? "D" : "A";
  const np2 = npForm(g, noun, other);
  const a = pp(e.p, np);
  const alts = altP(e);
  const dis = [pp(e.p, np2)];
  for (const q of alts) {
    const pc = req(PCASE[q], `PCASE ${q}`);
    const c = pc === "W" ? e.c : pc;
    dis.push(pp(q, npForm(g, noun, c)));
  }
  return {
    t: "mc",
    q: "Präposition und Kasus",
    s: fr.replace("{X}", "___"),
    o: opts(rng, a, dis),
    a,
    h: `${ART[g]} ${noun}`,
    k: `vp|${e.v}${fr}${noun}`,
    ex: `<strong>${e.v} + ${e.c === "A" ? "Akkusativ" : "Dativ"}</strong>`,
  };
}

const daF = (p: string) => (/^[aeiouäöü]/.test(p) ? "dar" : "da") + p;
const woF = (p: string) => (/^[aeiouäöü]/.test(p) ? "wor" : "wo") + p;

export function gDaWo({ rng, decks }: GenContext): McItem {
  const cand = VP.filter((e) => e.da);
  const e = req(cand[decks.next("dawo", cand.length, rng) % cand.length], "VP da row");
  if (rng.next() < 0.55) {
    const a = daF(e.p);
    return {
      t: "mc",
      q: "da(r)- + Präposition",
      s: req(e.da, "VP da"),
      o: opts(
        rng,
        a,
        altP(e)
          .map(daF)
          .concat([`${e.p} das`]),
      ),
      a,
      k: `da|${e.v}`,
      ex: `${e.v} → „${a}“ kündigt den dass-Satz oder die Infinitivgruppe an. Vor Vokal: dar- (darauf, daran, darüber).`,
    };
  }
  const wo = req(e.wo, "VP wo");
  const a = woF(e.p);
  const wq = wo.startsWith("___") ? cap1(a) : a;
  return {
    t: "mc",
    q: "Frage nach einer Sache",
    s: wo,
    o: opts(
      rng,
      wq,
      altP(e)
        .map((x) => cap1(woF(x)))
        .concat(["Was"]),
    ),
    a: wq,
    k: `wo|${e.v}`,
    ex: `${e.v} → Frage nach Sachen: „${cap1(a)}…?“ · nach Personen: „${cap1(e.p)} wen/wem …?“`,
  };
}

// ---------- Wortstellung: Verb an Position 2 ----------
export function gWS({ rng, decks }: GenContext): TilesItem {
  const i = decks.next("ws", WS.length, rng);
  const w = req(WS[i], `WS ${i}`);
  const tiles = [w[1], w[2]].concat(w[3] ? [w[3]] : []).concat(w[4] ? [w[4]] : []);
  return {
    t: "tl",
    q: "Ordne den Satz. Achte auf die Position des Verbs.",
    pre: w[0],
    post: ".",
    tiles,
    decoy: [],
    k: `ws${i}`,
    ex: "Was auch immer auf Position 1 steht (Zeit, Adverb, ganzer Nebensatz): Das konjugierte Verb steht auf Position 2, das Subjekt direkt danach. Infinitiv, Partizip oder Präfix ans Ende.",
  };
}

// ---------- Mittelfeld: Dativ / Akkusativ / Pronomen ----------
const MF_MODES = ["nn", "pn", "np", "pp"] as const;
const MF_EX: Readonly<Record<(typeof MF_MODES)[number], string>> = {
  nn: "Zwei Nomen: Dativ vor Akkusativ (Person vor Sache).",
  pn: "Pronomen vor Nomen: das kurze Pronomen steht zuerst.",
  np: "Pronomen vor Nomen: das Akkusativ-Pronomen kommt vor das Dativ-Nomen.",
  pp: "Zwei Pronomen: Akkusativ vor Dativ („ich gebe ihn ihm“).",
};

export function gMF({ rng }: GenContext): McItem {
  const [vb, things] = rng.pick(MFV);
  const P = rng.pick(MFP);
  const T = rng.pick(things);
  const mode = rng.pick(MF_MODES);
  const D = mode[0] === "p" ? P[1] : P[0];
  const Dw = mode[0] === "p" ? P[3] : P[2];
  const A = mode[1] === "p" ? T[1] : T[0];
  const first = mode === "nn" || mode === "pn" ? [D, A] : [A, D];
  const S = (x: readonly string[]) => `Ich ${vb} ${x.join(" ")}.`;
  const a = S(first);
  const sw = S([first[1] ?? "", first[0] ?? ""]);
  const fw = first.map((x) => (x === D ? Dw : x));
  const sww = [fw[1] ?? "", fw[0] ?? ""];
  return {
    t: "mc",
    q: "Welche Reihenfolge ist richtig?",
    s: `Ich ${vb} ___ . (${mode[0] === "p" ? "Person als Pronomen" : "Person als Nomen"}, ${mode[1] === "p" ? "Sache als Pronomen" : "Sache als Nomen"})`,
    o: opts(rng, a, [sw, S(fw), S(sww)]),
    a,
    k: `mf|${vb}${P[0]}${T[0]}${mode}`,
    full: a,
    ex: MF_EX[mode],
  };
}

// ---------- Nebensätze ----------
const tok = (s: string): string[] => s.split("|");

export function gNSconn({ rng, decks }: GenContext): McItem {
  const i = decks.next("ns", NS.length, rng);
  const [r, m, sub] = req(NS[i], `NS ${i}`);
  const a = rng.pick(req(NSC[r], `NSC ${r}`));
  const subS = tok(sub).join(" ");
  return {
    t: "mc",
    q: "Welcher Konnektor passt?",
    s: `${m}, ___ ${subS}.`,
    o: opts(rng, a, req(NSD[r], `NSD ${r}`)),
    a,
    k: `nsc${i}`,
    ex: `${NSX[r]} · Im Nebensatz steht das konjugierte Verb am Ende.`,
  };
}

export function gNStiles({ rng, decks }: GenContext): TilesItem {
  const i = decks.next("ns2", NS.length, rng);
  const [r, m, sub] = req(NS[i], `NS ${i}`);
  const c = req(NSC[r]?.[0], `NSC ${r}`);
  const t = tok(sub);
  const fin = t[t.length - 1];
  return {
    t: "tl",
    q: "Bilde den Nebensatz: Verb ans Ende.",
    pre: `${m}, ${c}`,
    post: ".",
    tiles: t,
    decoy: [],
    k: `nst${i}`,
    ex: `Im Nebensatz: Subjekt direkt nach dem Konnektor, konjugiertes Verb („${fin}“) ganz am Ende. Pronomen stehen vor Nomen.`,
  };
}

export function gKA({ rng, decks }: GenContext): McItem {
  const i = decks.next("ka", KA.length, rng);
  const [r, s1, s2] = req(KA[i], `KA ${i}`);
  const a = rng.pick(req(KAC[r], `KAC ${r}`));
  const others = req(KAD[r], `KAD ${r}`).map((x) => rng.pick(req(KAC[x], `KAC ${x}`)));
  return {
    t: "mc",
    q: "Welches Wort verbindet die Sätze?",
    s: `${s1} ___ ${s2}`,
    o: opts(rng, a, others),
    a,
    k: `ka${i}`,
    ex: `${KAX[r]} · Das Adverb steht auf Position 1, danach kommt sofort das Verb (Inversion).`,
  };
}

export function gZW({ rng, decks }: GenContext): McItem {
  const i = decks.next("zw", ZW.length, rng);
  const [s, a, d] = req(ZW[i], `ZW ${i}`);
  return { t: "mc", q: "Zweiteiliger Konnektor", s, o: opts(rng, a, d), a, k: `zw${i}`, ex: `${a}: ${ZWX[a]}` };
}

// ---------- Relativsätze ----------
const CASES: readonly CaseLetter[] = ["N", "A", "D", "G"];

export function gRel({ rng }: GenContext): McItem {
  const T = rng.pick(RT);
  const cands = RN.filter((n) => n[2] === T[0]);
  const N = rng.pick(cands);
  const g = GI[N[1]];
  const pl = N[1] === "p";
  const r = req(REL[T[1]][g], "REL");
  const pre = T[2] ? `${T[2]} ` : "";
  const a = pre + r;
  const clause = T[3]
    .replace(/\{([^|}]*)\|([^}]*)\}/, (_m, x: string, y: string) => (pl ? y : x))
    .replace(`${T[2] ? `${T[2]} ` : ""}{R}`, "___");
  const dis: string[] = [];
  for (const c of CASES) dis.push(pre + req(REL[c][g], "REL"));
  for (const k of [0, 1, 2, 3]) dis.push(pre + req(REL[T[1]][k], "REL"));
  return {
    t: "mc",
    q: "Welches Relativpronomen passt?",
    s: `Das ${pl ? "sind" : "ist"} ${N[0]}, ${clause}.`,
    o: opts(
      rng,
      a,
      dis.filter((x) => x !== a),
    ),
    a,
    k: `rel|${N[0]}${T[3]}`,
    ex: `Genus/Zahl kommt vom Bezugswort (${N[0]}), der Kasus von der Rolle im Relativsatz: ${T[2] ? `${T[2]} + ${CN2[T[1]]}` : CN2[T[1]]} → „${a}“.${T[1] === "D" && pl ? " Dativ Plural: denen." : ""}${T[1] === "G" ? " Genitiv: dessen (m/n), deren (f/Pl.)." : ""}`,
  };
}

// ---------- Infinitiv mit zu ----------
export function gZu({ rng }: GenContext): McItem {
  const v = rng.pick(MODV);
  const c = rng.pick(v.c);
  const f = rng.pick(ZUF);
  const a = zuInf(v);
  return {
    t: "mc",
    q: "Infinitiv mit zu",
    s: f.replace("{c}", c),
    o: opts(rng, a, [v.i, wrongZu(v), `zu ${v.p2}`]),
    a,
    h: v.i,
    k: `zu|${v.i}${c}${f}`,
    ex: v.sep
      ? `Trennbares Verb: „zu“ steht zwischen Präfix und Stamm → ${a}.`
      : `„zu“ steht vor dem Infinitiv → ${a}.`,
  };
}

export function gZuPerf({ rng }: GenContext): McItem {
  const v = rng.pick(MODV.filter((x) => x.i !== "aufstehen"));
  const c = rng.pick(v.c);
  const f = rng.pick(ZUP);
  const aux = v.aux === "s" ? "sein" : "haben";
  const a = `${v.p2} zu ${aux}`;
  return {
    t: "mc",
    q: "Infinitiv Perfekt (abgeschlossene Handlung)",
    s: f.replace("{c}", c),
    o: opts(rng, a, [`${v.p2} zu ${aux === "sein" ? "haben" : "sein"}`, `zu ${v.p2} ${aux}`, `${v.p2} ${aux} zu`]),
    a,
    h: v.i,
    k: `zup|${v.i}${c}${f}`,
    ex: "Infinitiv Perfekt = Partizip II + zu + haben/sein: Die Handlung ist schon passiert.",
  };
}

// ---------- Indirekte Fragen ----------
export function gIQ({ rng, decks }: GenContext): TilesItem {
  const i = decks.next("iq", IQ.length, rng);
  const [d, ind] = req(IQ[i], `IQ ${i}`);
  const F = rng.pick(IQF);
  const t = tok(ind);
  return {
    t: "tl",
    q: `Indirekte Frage: „${d}“`,
    pre: F[0],
    post: F[1],
    tiles: t,
    decoy: t[0] === "ob" ? ["dass"] : [],
    k: `iq${i}${F[0]}`,
    ex: `${t[0] === "ob" ? "Ja/Nein-Frage → ob" : "W-Frage → das Fragewort bleibt"} · Das konjugierte Verb geht ans Ende, Modalverb nach dem Infinitiv.`,
  };
}

// ---------- Negation ----------
export function gNeg({ rng, decks }: GenContext): McItem {
  const i = decks.next("neg", NEG.length, rng);
  const [a, d, x] = req(NEG[i], `NEG ${i}`);
  return { t: "mc", q: "Welcher Satz ist richtig?", s: "", o: opts(rng, a, d), a, k: `neg${i}`, ex: x };
}

// ---------- Nominalstil ----------
export function gNom({ rng, decks }: GenContext): McItem {
  const i = decks.next("nom", NOM.length, rng);
  const [v, n, r, d] = req(NOM[i], `NOM ${i}`);
  return {
    t: "mc",
    q: "Nominalstil: Welcher Ausdruck ersetzt den Nebensatz?",
    s: `„${v}, ${r}“<br>→ ___ ${r}`,
    o: opts(rng, n, d),
    a: n,
    k: `nom${i}`,
    ex: "Präpositionen wie wegen, trotz, während, aufgrund + Genitiv · bei, nach, seit, vor, zu + Dativ · durch + Akkusativ. Typisch für wissenschaftliche Texte und Berichte.",
  };
}

// ---------- Partizipialattribute ----------
export function gPA({ rng, decks }: GenContext): McItem {
  const i = decks.next("pa", PA.length, rng);
  const [f, art, mid, p1, p2, t, end, n, rel] = req(PA[i], `PA ${i}`);
  const P = t === 1 ? p1 : p2;
  const Q = t === 1 ? p2 : p1;
  const e2 = end === "en" ? "e" : "en";
  const mk = (x: string, e: string) => `${art} ${mid} ${x}${e} ${n}`;
  const a = mk(P, end);
  return {
    t: "mc",
    q: `Ersetze den Relativsatz: „${rel}“`,
    s: f,
    o: opts(rng, a, [mk(Q, end), mk(P, e2), mk(Q, e2)]),
    a,
    k: `pa${i}`,
    ex: `${t === 1 ? "Partizip I (Infinitiv + d): aktiv und gleichzeitig (etwas passiert gerade)." : "Partizip II: passiv oder abgeschlossen."} Das Partizip bekommt die normale Adjektivendung (-${end}).`,
  };
}

// ---------- legen/liegen, stellen/stehen … ----------
const WV_HINT: Readonly<Record<string, string>> = {
  lege: "legen oder liegen",
  stelle: "stellen oder stehen",
  hänge: "hängen",
  "setze mich": "sich setzen oder sitzen",
};

export function gWV({ rng }: GenContext): McItem {
  const W = rng.pick(WV);
  const O = rng.pick(W.o);
  const P = rng.pick(W.pl);
  const move = rng.next() < 0.5;
  const cas: CaseLetter = move ? "A" : "D";
  const art = (g: GenderOrPlural, c: CaseLetter) => pp(P[0], npForm(g, P[1], c)).replace(` ${P[1]}`, "");
  const a = art(P[2], cas);
  const dis = [art(P[2], move ? "D" : "A")];
  for (const g of (["m", "f", "n"] as const).filter((x) => x !== P[2])) dis.push(art(g, cas));
  const person = O[2] === "p";
  const s = person
    ? move
      ? `Ich setze mich ___ ${P[1]}.`
      : `Ich sitze ___ ${P[1]}.`
    : move
      ? `Ich ${W.tr} ${O[1]} ___ ${P[1]}.`
      : `${cap1(O[0])} ${W.in} ___ ${P[1]}.`;
  // legacy: `Math.random()<.5&&W.tr!=="hänge"` draws the number before the check
  const verbForm = rng.next() < 0.5;
  if (verbForm && W.tr !== "hänge") {
    const vs = person
      ? move
        ? ["setze", "sitze"]
        : ["sitze", "setze"]
      : move
        ? [W.tr, W.tr === "lege" ? "liege" : "stehe"]
        : [W.in, W.tr === "lege" ? "legt" : "stellt"];
    const sv = person
      ? move
        ? `Ich ___ mich ${a} ${P[1]}.`
        : `Ich ___ ${a} ${P[1]}.`
      : move
        ? `Ich ___ ${O[1]} ${a} ${P[1]}.`
        : `${cap1(O[0])} ___ ${a} ${P[1]}.`;
    const dis2 = person
      ? ["setzt", "sitzt"]
      : move
        ? [W.tr === "lege" ? "liegt" : "steht", W.tr === "lege" ? "gelegt" : "gestellt"]
        : [W.tr === "lege" ? "liegen" : "stehen", W.tr === "lege" ? "gelegt" : "gestellt"];
    const answer = vs[0] ?? "";
    const hint = WV_HINT[W.tr];
    const item: McItem = {
      t: "mc",
      q: "Welches Verb passt?",
      s: sv,
      o: opts(rng, answer, [vs[1]].concat(dis2)),
      a: answer,
      k: `wvv|${W.tr}${O[0]}${P[1]}${move}`,
      ex: W.x,
    };
    if (hint !== undefined) item.h = hint;
    return item;
  }
  return {
    t: "mc",
    q: "Wohin oder wo?",
    s,
    o: opts(rng, a, dis),
    a,
    h: P[0],
    k: `wva|${W.tr}${O[0]}${P[1]}${move}`,
    ex: `${W.x} · ${P[0]} + ${cas === "A" ? "Akkusativ" : "Dativ"}`,
  };
}

/** Banks defined in satzbau.js (bank id → rows). */
export const SATZBAU_BANKS = { komp: KOMP, es: ES, mp: MP, umzu: UMZU } as const;
