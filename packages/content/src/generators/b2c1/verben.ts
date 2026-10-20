// Verbs and tenses (legacy/src/data/verben.js), ported to the Rng. Random numbers are drawn in the legacy order,
// including the order in which the legacy object literals evaluate their properties (e.g. gK2past draws its main
// clause in `s` before `o` shuffles the options).

import { TRENN_C1 } from "./data/buch-c1.js";
import {
  AUXF,
  FOLLOW,
  K1ST,
  K1V,
  K2BANK,
  K2C,
  K2F,
  K2IND,
  K2PAST,
  K2S,
  LASSEN,
  MODPRT,
  MODS,
  MSUB,
  PERS,
  PREDS,
  PT,
  PV,
  REFL,
  SPK,
  SPKPL,
  SUBJ,
  TRENN_BASE,
  V,
} from "./data/verben.js";
import type { BankRow, K2Verb, McItem, Person, TilesItem, Verb } from "./types.js";
import { type GenContext, cap1, opts, uniq } from "./util.js";

/** TRENN as the legacy app uses it: verben.js (minus its spliced row) + extra.js + buch-c1.js. */
export const TRENN: readonly BankRow[] = [...TRENN_BASE, ...TRENN_C1];

const isPl = (p: Person): boolean => p === 4 || p === 6;
const base = (v: Verb): string => (v.sep ? v.i.slice(v.sep.length) : v.i);
const presStem = (v: Verb): string => base(v).replace(/e?n$/, "");
const auxOf = (v: Verb, p: Person): string => (v.aux === "s" ? AUXF.sein : AUXF.haben)[p];
const auxPrt = (v: Verb, p: Person): string => (v.aux === "s" ? AUXF.war : AUXF.hatte)[p];
const auxK2 = (v: Verb, p: Person): string => (v.aux === "s" ? AUXF.waere : AUXF.haette)[p];
function prtForm(v: Verb, p: Person): string {
  const s = v.prt;
  if (!isPl(p)) return s;
  return /e$/.test(s) ? `${s}n` : `${s}en`;
}
function weakPrt(v: Verb, p: Person): string {
  let s = presStem(v);
  s += /[td]$/.test(s) ? "ete" : "te";
  return isPl(p) ? `${s}n` : s;
}
export const zuInf = (v: Verb): string => (v.sep ? `${v.sep}zu${base(v)}` : `zu ${v.i}`);
export const wrongZu = (v: Verb): string => (v.sep ? `zu ${v.i}` : `zu${v.i}`);
function p2Wrong(v: Verb): string[] {
  const st = presStem(v);
  const out: string[] = [];
  if (v.sep) out.push(`ge${v.i}`, `${v.sep}ge${st}t`, `${v.sep}ge${base(v)}`);
  else if (/^(be|ver|er|ent|zer|emp|miss|über|unter)/.test(v.i))
    out.push(`ge${v.p2}`, `${st}t`, v.i, v.p2.replace(/en$/, "t"));
  else if (/ieren$/.test(v.i)) out.push(`ge${v.p2}`, v.i);
  else out.push(`ge${st}t`, v.i, `ge${st}en`);
  return uniq(out).filter((x) => x !== v.p2);
}

function verb(i: string): Verb {
  const v = V.find((x) => x.i === i);
  if (!v) throw new Error(`verb ${i} missing`);
  return v;
}
const notDu = SUBJ.filter((x) => x.p !== 2);
export const VNORM: readonly Verb[] = V.filter((v) => !["sein", "haben", "werden"].includes(v.i));
export const MODV: readonly Verb[] = [
  "anrufen",
  "abholen",
  "einreichen",
  "ausfüllen",
  "einkaufen",
  "mitbringen",
  "vorbereiten",
  "teilnehmen",
  "bezahlen",
  "besuchen",
  "erklären",
  "fahren",
  "gehen",
  "schreiben",
  "lesen",
  "nehmen",
  "sprechen",
  "arbeiten",
  "stellen",
  "übersetzen",
  "unterschreiben",
  "aufstehen",
  "reparieren",
].map(verb);
const noMein = (c: string): boolean => !/\b(mein|meine|meinen|meiner|meinem)\b/.test(c);

// ---------- Präteritum ----------
export function gPrt({ rng }: GenContext): McItem {
  const v = rng.pick(V);
  const S = rng.pick(notDu);
  const c = rng.pick(v.c);
  const f = prtForm(v, S.p);
  const tail = v.sep ? ` ${v.sep}` : "";
  const dis = [weakPrt(v, S.p), v.p2, isPl(S.p) ? base(v) : v.pr3, prtForm(v, isPl(S.p) ? 3 : 4), `${presStem(v)}ete`];
  return {
    t: "mc",
    q: "Ergänze im Präteritum.",
    s: `Letzte Woche ___ ${S.s} ${c}${tail}.`,
    o: opts(rng, f, dis),
    a: f,
    h: v.i,
    k: `prt|${v.i}${S.p}${c}`,
    ex: `${v.i} → Präteritum ${v.prt}${isPl(S.p) ? ` · Plural: ${f}` : ""}${v.sep ? ` · Präfix „${v.sep}“ steht am Satzende` : ""}${/te$/.test(v.prt) ? " (regelmäßig: -te)" : " (unregelmäßig)"}`,
  };
}

// ---------- Perfekt ----------
export function gPerfTiles({ rng }: GenContext): TilesItem {
  const v = rng.pick(V.filter((x) => x.i !== "werden"));
  const S = rng.pick(notDu);
  const c = rng.pick(v.c);
  const a = auxOf(v, S.p);
  const wrongAux = (v.aux === "s" ? AUXF.haben : AUXF.sein)[S.p];
  return {
    t: "tl",
    q: `Bilde einen Satz im Perfekt: (${S.s} · ${v.i} · ${c})`,
    pre: cap1(S.s),
    post: ".",
    tiles: [a, c, v.p2],
    decoy: [wrongAux, rng.pick(p2Wrong(v))],
    k: `perfT|${v.i}${S.p}${c}`,
    ex: `Perfekt = ${v.aux === "s" ? "sein" : "haben"} + Partizip II am Ende${v.aux === "s" ? " (Bewegung / Zustandsänderung → sein)" : ""} · ${v.i} → ${v.p2}`,
  };
}

export function gPerfP2({ rng }: GenContext): McItem {
  const v = rng.pick(VNORM);
  const S = rng.pick(notDu);
  const c = rng.pick(v.c);
  const a = auxOf(v, S.p);
  return {
    t: "mc",
    q: "Welches Partizip II ist richtig?",
    s: `${cap1(S.s)} ${a} ${c} ___.`,
    o: opts(rng, v.p2, p2Wrong(v)),
    a: v.p2,
    h: v.i,
    k: `perfP|${v.i}${c}`,
    ex: v.sep
      ? `trennbar: Präfix + ge + Stamm → ${v.p2}`
      : /^(be|ver|er|ent|zer|emp|über|unter)/.test(v.i)
        ? `untrennbares Präfix → kein ge- → ${v.p2}`
        : /ieren$/.test(v.i)
          ? `Verben auf -ieren → kein ge- → ${v.p2}`
          : `→ ${v.p2}`,
  };
}

export function gPerfAux({ rng }: GenContext): McItem {
  const v = rng.pick(VNORM.concat(V.filter((x) => x.i === "sein")));
  const S = rng.pick(notDu);
  const c = rng.pick(v.c);
  const a = auxOf(v, S.p);
  const all = [AUXF.haben[S.p], AUXF.sein[S.p], AUXF.hatte[S.p], AUXF.war[S.p]];
  return {
    t: "mc",
    q: "haben oder sein? (Perfekt)",
    s: `${cap1(S.s)} ___ ${c} ${v.p2}.`,
    o: opts(rng, a, all),
    a,
    k: `perfA|${v.i}${S.p}${c}`,
    ex:
      v.aux === "s"
        ? "sein: Bewegung von A nach B, Zustandsänderung, sein/bleiben/werden"
        : "haben: alle anderen Verben (auch mit Akkusativ-Objekt)",
  };
}

// ---------- Plusquamperfekt ----------
export function gPlusq({ rng }: GenContext): McItem {
  const v = rng.pick(VNORM);
  const S = rng.pick(notDu);
  const c = rng.pick(v.c);
  const f = `${v.p2} ${auxPrt(v, S.p)}`;
  const fl = rng
    .pick(FOLLOW)[0]
    .replace(/^(\S+)\|(\S+)/, (_m, a: string, b: string) => (isPl(S.p) ? b : a))
    .replace("{o}", S.o);
  const subPrt = (v.sep || "") + prtForm(v, S.p);
  const dis = [`${v.p2} ${(v.aux === "s" ? AUXF.hatte : AUXF.war)[S.p]}`, `${v.p2} ${auxOf(v, S.p)}`, subPrt];
  return {
    t: "mc",
    q: "Nachdem … (Zeitenfolge)",
    s: `Nachdem ${S.s} ${c} ___, ${fl}.`,
    o: opts(rng, f, dis),
    a: f,
    h: v.i,
    k: `plusq|${v.i}${S.p}${c}`,
    ex: "nachdem + Plusquamperfekt (hatte/war + Partizip II), Hauptsatz im Präteritum. Die Handlung im nachdem-Satz passiert vorher.",
  };
}

// ---------- Futur I / II ----------
export function gFut2({ rng }: GenContext): McItem {
  const v = rng.pick(VNORM);
  const S = rng.pick(SUBJ.filter((x) => x.p !== 2 && x.p !== 1));
  const c = rng.pick(v.c);
  const aux = v.aux === "s" ? "sein" : "haben";
  const w = AUXF.werden[S.p];
  const a = `${w} … ${aux}`;
  const dis = [
    `${w} … ${aux === "sein" ? "haben" : "sein"}`,
    `${auxOf(v, S.p)} … ${aux}`,
    `${AUXF.wuerde[S.p]} … ${aux}`,
    `${w} … werden`,
  ];
  return {
    t: "mc",
    q: "Vermutung über die Vergangenheit (Futur II)",
    s: `${cap1(S.s)} ___ wohl ${c} ${v.p2} ___.`,
    o: opts(rng, a, dis),
    a,
    k: `fut2|${v.i}${S.p}${c}`,
    ex: "Futur II = werden + Partizip II + haben/sein · drückt eine Vermutung über etwas Vergangenes aus („wohl“, „bestimmt“).",
  };
}

export function gFut1({ rng }: GenContext): McItem {
  const P = rng.pick(PERS);
  const pr = rng.pick(PREDS.filter((x) => x !== "schon angekommen"));
  const a = "wird … sein";
  return {
    t: "mc",
    q: "Vermutung über die Gegenwart (Futur I)",
    s: `Er geht nicht ans Telefon. ${P.s} ___ wohl ${pr} ___.`,
    o: opts(rng, a, ["ist … sein", "wird … gewesen", "würde … werden", "wird … werden"]),
    a,
    k: `fut1|${P.s}${pr}`,
    ex: "Futur I mit „wohl“ = Vermutung über jetzt: werden + Infinitiv (sein).",
  };
}

// ---------- Konjunktiv II ----------
function k2form(v: K2Verb, p: Person, kind: "k2" | "ind" | "prt"): string {
  const f = K2F[v];
  const pl = isPl(p) ? 1 : 0;
  const form = kind === "k2" ? f[pl] : kind === "ind" ? K2IND[v][(pl ? 4 : p) as 1 | 3 | 4] : f[4 + pl];
  if (form === undefined) throw new Error(`k2form ${v} ${p} ${kind} missing`);
  return form;
}

export function gK2a({ rng }: GenContext): McItem {
  const C = rng.pick(K2C);
  const S = rng.pick(K2S);
  const a = k2form(C.v, S.p, "k2");
  const ind = k2form(C.v, S.p, "ind");
  const dis = [ind, k2form(C.v, S.p, "prt"), `${AUXF.wuerde[S.p]} ${C.v}`];
  const main = `${isPl(S.p) ? "würden" : "würde"} ${S.o} ${C.m}`;
  return {
    t: "mc",
    q: "Irreale Bedingung (Konjunktiv II)",
    s: `Wenn ${S.s} ${C.t} ___, ${main}.`,
    o: opts(rng, a, dis),
    a,
    h: C.v,
    k: `k2a|${C.t}${S.p}`,
    ex: "haben, sein, Modalverben und wissen bilden eine eigene Form: hätte, wäre, könnte, müsste, dürfte, wüsste. „würde haben“ vermeidet man.",
  };
}

export function gK2main({ rng }: GenContext): McItem {
  const C = rng.pick(K2C);
  const S = rng.pick(K2S);
  const cond = k2form(C.v, S.p, "k2");
  const a = AUXF.wuerde[S.p];
  return {
    t: "mc",
    q: "Irreale Folge (Konjunktiv II)",
    s: `Wenn ${S.s} ${C.t} ${cond}, ___ ${S.o} ${C.m}.`,
    o: opts(rng, a, [AUXF.werden[S.p], isPl(S.p) ? "wurden" : "wurde", isPl(S.p) ? "wären" : "wäre"]),
    a,
    k: `k2m|${C.t}${S.p}`,
    ex: "Folge im Konjunktiv II: würde + Infinitiv (würde ≠ wurde, das ist Präteritum von werden).",
  };
}

export function gK2past({ rng }: GenContext): McItem {
  const v = rng.pick(VNORM);
  const S = rng.pick(notDu);
  const c = rng.pick(v.c);
  const a = `${v.p2} ${auxK2(v, S.p)}`;
  const dis = [
    `${v.p2} ${(v.aux === "s" ? AUXF.haette : AUXF.waere)[S.p]}`,
    `${v.p2} ${auxPrt(v, S.p)}`,
    `${v.sep ? v.sep : ""}${base(v)} ${AUXF.wuerde[S.p]}`,
  ];
  // legacy evaluates `s` (with its own pick) before `o`
  const s = `Wenn ${S.s} ${c} ___, ${rng.pick(K2PAST)}.`;
  return {
    t: "mc",
    q: "Irreale Vergangenheit (Konjunktiv II)",
    s,
    o: opts(rng, a, dis),
    a,
    h: v.i,
    k: `k2p|${v.i}${S.p}${c}`,
    ex: `Vergangenheit im Konjunktiv II: hätte/wäre + Partizip II · ${v.i} bildet das Perfekt mit ${v.aux === "s" ? "sein → wäre" : "haben → hätte"}.`,
  };
}

export function gK2modal({ rng }: GenContext): TilesItem {
  const v = rng.pick(MODV.filter((x) => x.aux === "h"));
  const S = rng.pick(notDu);
  const c = rng.pick(v.c);
  const m = rng.pick(["sollen", "können", "müssen"]);
  return {
    t: "tl",
    q: `Bedauern / Kritik: Bilde den Satz („${m}“, Vergangenheit, Konjunktiv II)`,
    pre: cap1(S.s),
    post: ".",
    tiles: [AUXF.haette[S.p], `${c} früher`, v.i, m],
    decoy: [`ge${m.replace(/en$/, "t").replace("müsst", "musst").replace("könnt", "konnt")}`, AUXF.hatte[S.p]],
    k: `k2mod|${v.i}${S.p}${m}${c}`,
    ex: "hätte + Infinitiv + Modalverb im Infinitiv (Doppelinfinitiv): „Ich hätte früher anrufen sollen.“ Kein „gesollt“.",
  };
}

// ---------- Konjunktiv I ----------
export function gK1({ rng }: GenContext): McItem {
  const r = rng.next();
  if (r < 0.25) {
    const v = rng.pick(VNORM);
    const c = rng.pick(v.c.filter(noMein));
    const [sp, pr] = rng.pick(SPK);
    const k1 = v.aux === "s" ? "sei" : "habe";
    const ind = v.aux === "s" ? "ist" : "hat";
    const k2 = v.aux === "s" ? "wäre" : "hätte";
    return {
      t: "mc",
      q: "Indirekte Rede, Schriftsprache (Konjunktiv I)",
      s: `${sp} sagt: „Ich ${v.aux === "s" ? "bin" : "habe"} ${c} ${v.p2}.“<br>${sp} sagt, ${pr} ___ ${c} ${v.p2}.`,
      o: opts(rng, k1, [ind, k2, v.aux === "s" ? "war" : "hatte"]),
      a: k1,
      k: `k1p|${v.i}${c}${sp}`,
      ex: "Vergangenheit in indirekter Rede: sei/habe + Partizip II. In der gesprochenen Sprache hört man oft auch „wäre/hätte“.",
    };
  }
  if (r < 0.45) {
    const cand = K1ST.filter((x) => K1V[x[0]]?.pl);
    const [vb, t] = rng.pick(cand);
    const f = k1Forms(vb);
    const [sp, pr] = rng.pick(SPKPL);
    const pl = f.pl ?? "";
    const dis = [f.plInd, f.k1, vb === "sein" ? "wären" : f.k2];
    return {
      t: "mc",
      q: "Indirekte Rede im Plural",
      s: `${sp} sagen: „Wir ${f.plInd} ${t}.“<br>${sp} sagen, ${pr} ___ ${t}.`,
      o: opts(rng, pl, dis),
      a: pl,
      k: `k1pl|${vb}${t}${sp}`,
      ex:
        vb === "sein"
          ? "sein hat einen eigenen Konjunktiv I im Plural: sie seien."
          : `Konjunktiv I Plural („sie ${f.plInd}“) sieht aus wie der Indikativ → man nimmt Konjunktiv II: ${pl}.`,
    };
  }
  const [vb, t] = rng.pick(K1ST);
  const f = k1Forms(vb);
  const [sp, pr] = rng.pick(SPK);
  return {
    t: "mc",
    q: "Indirekte Rede, Schriftsprache (Konjunktiv I)",
    s: `${sp} sagt: „Ich ${f.ich} ${t}.“<br>${sp} sagt, ${pr} ___ ${t}.`,
    o: opts(
      rng,
      f.k1,
      [f.ind, f.k2, f.ich === "bin" ? "sein" : vb === "haben" ? "hatte" : `${f.k1}t`].filter((x) => x !== f.k1),
    ),
    a: f.k1,
    k: `k1|${vb}${t}${sp}`,
    ex: `Konjunktiv I (3. Person Sg.) = Stamm + e: ${f.k1}${vb === "sein" ? " (Sonderform)" : ""}. Typisch für Nachrichten, Berichte und wissenschaftliche Texte.`,
  };
}
function k1Forms(vb: string) {
  const f = K1V[vb];
  if (!f) throw new Error(`K1V ${vb} missing`);
  return f;
}

// ---------- Passiv ----------
const PASSIVE_TENSES = ["pres", "prt", "perf", "mod"] as const;

export function gPassiv({ rng }: GenContext): TilesItem {
  const v = rng.pick(PV);
  const ob = rng.pick(v.o);
  const pl = !!ob[2];
  const tense = rng.pick(PASSIVE_TENSES);
  const tm = rng.pick(PT[tense].t);
  const sep = v.sep ? ` ${v.sep}` : "";
  const inf = v.i;
  const src = {
    pres: `Man ${v.pr3} ${ob[1]} ${tm}${sep}.`,
    prt: `Man ${v.prt} ${ob[1]} ${tm}${sep}.`,
    perf: `Man hat ${ob[1]} ${tm} ${v.p2}.`,
    mod: `Man muss ${ob[1]} ${tm} ${inf}.`,
  }[tense];
  const aux = {
    pres: pl ? "werden" : "wird",
    prt: pl ? "wurden" : "wurde",
    perf: pl ? "sind" : "ist",
    mod: pl ? "müssen" : "muss",
  }[tense];
  const tiles = [aux, tm, v.p2].concat(tense === "perf" ? ["worden"] : tense === "mod" ? ["werden"] : []);
  const decoy =
    tense === "perf"
      ? ["geworden"]
      : tense === "mod"
        ? ["worden"]
        : [pl ? (tense === "pres" ? "wird" : "wurde") : tense === "pres" ? "werden" : "wurden"];
  return {
    t: "tl",
    q: `Forme ins Passiv um (${PT[tense].q}): „${src}“`,
    pre: cap1(ob[0]),
    post: ".",
    tiles,
    decoy,
    k: `pas|${v.i}${ob[0]}${tense}${tm}`,
    ex: `${
      {
        pres: "Präsens: werden + Partizip II",
        prt: "Präteritum: wurde + Partizip II",
        perf: "Perfekt: sein + Partizip II + worden (nicht „geworden“)",
        mod: "Modalverb + Partizip II + werden (Infinitiv Passiv)",
      }[tense]
    }${pl ? " · Subjekt im Plural → Verb im Plural" : ""} · Das Akkusativ-Objekt wird zum Subjekt (Nominativ).`,
  };
}

export function gPassivWorden({ rng }: GenContext): McItem {
  const v = rng.pick(PV);
  const ob = rng.pick(v.o);
  const pl = !!ob[2];
  return {
    t: "mc",
    q: "Passiv im Perfekt",
    s: `${cap1(ob[0])} ${pl ? "sind" : "ist"} gestern ${v.p2} ___.`,
    o: opts(rng, "worden", ["geworden", "werden", "gewesen"]),
    a: "worden",
    k: `pw|${v.i}${ob[0]}`,
    ex: "Im Passiv-Perfekt steht „worden“ ohne ge-. „geworden“ nur bei werden als Vollverb (Sie ist Ärztin geworden).",
  };
}

const VORGANG = "Die Handlung läuft gerade (Vorgangspassiv).";
const ZUSTAND = "Die Handlung ist abgeschlossen, das Ergebnis zählt (Zustandspassiv).";

export function gPassivZustand({ rng }: GenContext): McItem {
  const v = rng.pick(PV);
  const ob = rng.pick(v.o);
  const pl = !!ob[2];
  const vorg = `${cap1(ob[0])} ${pl ? "werden" : "wird"} gerade ${v.p2}.`;
  const zust = `${cap1(ob[0])} ${pl ? "sind" : "ist"} schon ${v.p2}.`;
  const which = rng.next() < 0.5;
  const s = which ? vorg : zust;
  const a = which ? VORGANG : ZUSTAND;
  return {
    t: "mc",
    q: "Was drückt der Satz aus?",
    s,
    o: opts(rng, a, [VORGANG, ZUSTAND, "Jemand hat die Absicht, es zu tun.", "Es ist eine Vermutung."]),
    a,
    k: `pz|${v.i}${ob[0]}${which}`,
    ex: "werden + Partizip II = Vorgang · sein + Partizip II = Zustand (Ergebnis).",
  };
}

// ---------- Passiversatz ----------
export function gPassErsatz({ rng }: GenContext): McItem {
  const v = rng.pick(PV.filter((x) => x.bar));
  const ob = rng.pick(v.o);
  const pl = !!ob[2];
  const N = cap1(ob[0]);
  const bar = v.bar ?? "";
  const lasst = pl ? "lassen" : "lässt";
  const ist = pl ? "sind" : "ist";
  const kann = pl ? "können" : "kann";
  const muss = pl ? "müssen" : "muss";
  const r = rng.next();
  if (r < 0.4) {
    const a = `${N} ${lasst} sich leicht ${v.i}.`;
    return {
      t: "mc",
      q: "Welcher Satz bedeutet dasselbe?",
      s: `„${N} ${kann} leicht ${v.p2} werden.“`,
      o: opts(rng, a, [
        `${N} ${lasst} leicht ${v.i}.`,
        `${N} ${lasst} sich leicht ${v.p2}.`,
        `${N} ${ist} leicht ${v.p2}.`,
      ]),
      a,
      k: `pe1|${v.i}${ob[0]}`,
      ex: "sich lassen + Infinitiv = kann … werden. Das „sich“ ist Pflicht.",
    };
  }
  if (r < 0.7) {
    const a = `${N} ${ist} leicht ${bar}.`;
    return {
      t: "mc",
      q: "Welcher Satz bedeutet dasselbe?",
      s: `„${N} ${kann} leicht ${v.p2} werden.“`,
      o: opts(rng, a, [
        `${N} ${ist} leicht ${v.p2}.`,
        `${N} ${ist} leicht ge${bar}.`,
        `${N} ${pl ? "haben" : "hat"} leicht ${bar}.`,
      ]),
      a,
      k: `pe2|${v.i}${ob[0]}`,
      ex: `Adjektiv auf -bar = kann … werden: ${v.i} → ${bar}.`,
    };
  }
  const zi = v.sep ? `${v.sep}zu${v.i.slice(v.sep.length)}` : `zu ${v.i}`;
  const a = `${N} ${ist} bis Freitag ${zi}.`;
  return {
    t: "mc",
    q: "Welcher Satz bedeutet dasselbe?",
    s: `„${N} ${muss} bis Freitag ${v.p2} werden.“`,
    o: opts(rng, a, [
      `${N} ${pl ? "haben" : "hat"} bis Freitag ${zi}.`,
      `${N} ${ist} bis Freitag zu ${v.p2}.`,
      `${N} ${ist} bis Freitag ${v.i} zu.`,
    ]),
    a,
    k: `pe3|${v.i}${ob[0]}`,
    ex: "sein + zu + Infinitiv = muss/kann … werden (typisch für Behördensprache). Mit „haben … zu“ wäre es aktiv.",
  };
}

// ---------- Modalverben ----------
export function gModPerf({ rng }: GenContext): TilesItem {
  const v = rng.pick(MODV);
  const S = rng.pick(notDu);
  const c = rng.pick(v.c);
  const m = rng.pick(MODS);
  return {
    t: "tl",
    q: `Perfekt mit Modalverb: (${S.s} · ${m} · ${v.i} · ${c})`,
    pre: cap1(S.s),
    post: ".",
    tiles: [AUXF.haben[S.p], c, v.i, m],
    decoy: [MODPRT[m] ?? "", v.p2],
    k: `mp|${v.i}${m}${S.p}${c}`,
    ex: "Modalverb + Infinitiv im Perfekt: haben + Infinitiv + Modalverb im Infinitiv („Ich habe arbeiten müssen“), nicht „gemusst“. Immer mit haben.",
  };
}

export function gModZu({ rng }: GenContext): McItem {
  const v = rng.pick(MODV);
  const c = rng.pick(v.c);
  const m = rng.pick(["Ich muss", "Wir möchten", "Du kannst", "Ich sollte", "Wir wollen"]);
  return {
    t: "mc",
    q: "Modalverb + Infinitiv",
    noType: 1,
    s: `${m} morgen ${c} ___.`,
    o: opts(rng, v.i, [zuInf(v), wrongZu(v), v.p2]),
    a: v.i,
    k: `mz|${v.i}${m}${c}`,
    ex: "Nach Modalverben (müssen, können, wollen, dürfen, sollen, möchten) steht der Infinitiv OHNE zu.",
  };
}

export function gBrauchen({ rng }: GenContext): McItem {
  const v = rng.pick(MODV);
  const c = rng.pick(v.c);
  const S = rng.pick([
    { s: "Du", b: "brauchst", m: "musst" },
    { s: "Sie", b: "brauchen", m: "müssen" },
    { s: "Ihr", b: "braucht", m: "müsst" },
  ]);
  return {
    t: "mc",
    q: `Formuliere mit „brauchen“: „${S.s} ${S.m} heute nicht ${c} ${v.i}.“`,
    s: `${S.s} ${S.b} heute nicht ${c} ___.`,
    o: opts(rng, zuInf(v), [v.i, wrongZu(v), v.p2]),
    a: zuInf(v),
    k: `br|${v.i}${c}${S.s}`,
    ex: `nicht müssen = nicht brauchen + zu + Infinitiv${v.sep ? ` · trennbar: „zu“ steht zwischen Präfix und Stamm (${zuInf(v)})` : ""}.`,
  };
}

// ---------- Modalverben subjektiv ----------
export function gModSubj({ rng }: GenContext): McItem {
  const P = rng.pick(PERS);
  const pr = rng.pick(PREDS);
  const M = rng.pick(MSUB);
  const fill = (t: string) => t.replace("{S}", P.o).replace("{P}", pr);
  const a = fill(M[1]);
  const prSent = M[0] === "kann nicht" ? `${P.s} kann nicht ${pr} sein.` : `${P.s} ${M[0]} ${pr} sein.`;
  return {
    t: "mc",
    q: "Was bedeutet der Satz?",
    s: `„${prSent}“`,
    o: opts(
      rng,
      a,
      MSUB.filter((x) => x !== M).map((x) => fill(x[1])),
    ),
    a,
    k: `ms|${P.s}${pr}${M[0]}`,
    ex: "Subjektive Modalverben: muss ≈ fast sicher · dürfte ≈ wahrscheinlich · könnte ≈ vielleicht · kann nicht ≈ unmöglich · soll ≈ man sagt (Hörensagen).",
  };
}

// ---------- Reflexiv ----------
export function gRefl({ rng, decks }: GenContext): McItem {
  const i = decks.next("refl", REFL.length * 2, rng);
  const it = REFL[i >> 1];
  if (!it) throw new Error(`REFL ${i >> 1} missing`);
  const du = i & 1;
  const s = du ? it[1] : it[0];
  const a = du ? (it[2] === "A" ? "dich" : "dir") : it[2] === "A" ? "mich" : "mir";
  return {
    t: "mc",
    q: "Akkusativ oder Dativ?",
    s: s.replace("{R}", "___"),
    o: opts(rng, a, du ? ["dich", "dir", "sich", "euch"] : ["mich", "mir", "sich", "uns"]),
    a,
    k: `refl|${i}`,
    ex:
      it[2] === "D"
        ? "Es gibt schon ein Akkusativ-Objekt im Satz (oder das Verb verlangt Dativ) → Reflexivpronomen im Dativ (mir/dir)."
        : "Kein anderes Akkusativ-Objekt → Reflexivpronomen im Akkusativ (mich/dich).",
  };
}

// ---------- trennbar / untrennbar ----------
export function gTrenn({ rng, decks }: GenContext): McItem {
  const i = decks.next("trenn", TRENN.length, rng);
  const b = TRENN[i];
  if (!b) throw new Error(`TRENN ${i} missing`);
  return { t: "mc", q: "Trennbar oder untrennbar?", s: b[0], o: opts(rng, b[1], b[2]), a: b[1], ex: b[3], k: `tr${i}` };
}

/** Banks defined in verben.js (bank id → rows). */
export const VERB_BANKS = { k2b: K2BANK, lassen: LASSEN } as const;
