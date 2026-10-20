// Small hand-written lexicon implementing the Lexicon contract, for tests only (WS-12 builds the real one).

import type { LexEntry, Lexicon, SourceRef } from "@dt/core";

const source: SourceRef = { kind: "original", license: "proprietary-own" };

// lemma, gender, plural (null = none), genitive
type NounRow = [string, "m" | "f" | "n", string | null, string];
const NOUNS: NounRow[] = [
  ["Bruder", "m", "Brüder", "Bruders"],
  ["Bus", "m", "Busse", "Busses"],
  ["Lampe", "f", "Lampen", "Lampe"],
  ["Auto", "n", "Autos", "Autos"],
  ["Mutter", "f", "Mütter", "Mutter"],
  ["Koffer", "m", "Koffer", "Koffers"],
  ["Tisch", "m", "Tische", "Tisches"],
  ["Arzt", "m", "Ärzte", "Arztes"],
  ["Film", "m", "Filme", "Films"],
  ["Nachbar", "m", "Nachbarn", "Nachbarn"],
  ["Nachbarin", "f", "Nachbarinnen", "Nachbarin"],
  ["Zeit", "f", "Zeiten", "Zeit"],
  ["Diebstahl", "m", "Diebstähle", "Diebstahls"],
  ["Experte", "m", "Experten", "Experten"],
  ["Lage", "f", "Lagen", "Lage"],
  ["Kaffee", "m", "Kaffees", "Kaffees"],
  ["Firma", "f", "Firmen", "Firma"],
  ["Vertrag", "m", "Verträge", "Vertrags"],
  ["Verspätung", "f", "Verspätungen", "Verspätung"],
  ["Anschlusszug", "m", "Anschlusszüge", "Anschlusszugs"],
  ["Kurs", "m", "Kurse", "Kurses"],
  ["See", "m", "Seen", "Sees"],
  ["Student", "m", "Studenten", "Studenten"],
  ["Studentin", "f", "Studentinnen", "Studentin"],
  ["Kollege", "m", "Kollegen", "Kollegen"],
  ["Kind", "n", "Kinder", "Kindes"],
  ["Buch", "n", "Bücher", "Buches"],
  ["Tür", "f", "Türen", "Tür"],
  ["Straße", "f", "Straßen", "Straße"],
  ["Frühstück", "n", "Frühstücke", "Frühstücks"],
  ["Bahnhof", "m", "Bahnhöfe", "Bahnhofs"],
  ["Apfel", "m", "Äpfel", "Apfels"],
  ["Fahrrad", "n", "Fahrräder", "Fahrrads"],
  ["Termin", "m", "Termine", "Termins"],
  ["Entschuldigung", "f", "Entschuldigungen", "Entschuldigung"],
  ["Rücksicht", "f", "Rücksichten", "Rücksicht"],
  ["Voraussetzung", "f", "Voraussetzungen", "Voraussetzung"],
  ["Glaubwürdigkeit", "f", null, "Glaubwürdigkeit"],
  ["Maßnahme", "f", "Maßnahmen", "Maßnahme"],
  ["Wohnung", "f", "Wohnungen", "Wohnung"],
  ["Job", "m", "Jobs", "Jobs"],
  ["Woche", "f", "Wochen", "Woche"],
  ["Regen", "m", null, "Regens"],
  ["Spiel", "n", "Spiele", "Spiels"],
  ["Unterzeichnung", "f", "Unterzeichnungen", "Unterzeichnung"],
  ["Zusammenarbeit", "f", null, "Zusammenarbeit"],
  ["Problem", "n", "Probleme", "Problems"],
  ["Kino", "n", "Kinos", "Kinos"],
  ["Haus", "n", "Häuser", "Hauses"],
  ["Kritik", "f", "Kritiken", "Kritik"],
  ["Regierung", "f", "Regierungen", "Regierung"],
  ["Frau", "f", "Frauen", "Frau"],
  ["Mann", "m", "Männer", "Mannes"],
  ["Kunst", "f", "Künste", "Kunst"],
  ["Tochter", "f", "Töchter", "Tochter"],
  ["Entscheidung", "f", "Entscheidungen", "Entscheidung"],
  ["Rolle", "f", "Rollen", "Rolle"],
  ["Funktion", "f", "Funktionen", "Funktion"],
  ["Erhöhung", "f", "Erhöhungen", "Erhöhung"],
  ["Miete", "f", "Mieten", "Miete"],
  ["Zug", "m", "Züge", "Zuges"],
  ["Hand", "f", "Hände", "Hand"],
  ["Stadt", "f", "Städte", "Stadt"],
  ["Salz", "n", "Salze", "Salzes"],
  ["Projekt", "n", "Projekte", "Projekts"],
  ["Urlaub", "m", "Urlaube", "Urlaubs"],
  ["Arbeit", "f", "Arbeiten", "Arbeit"],
  ["Ergebnis", "n", "Ergebnisse", "Ergebnisses"],
  ["Studie", "f", "Studien", "Studie"],
];

// lemma, present 3rd sg, preterite, participle, auxiliary, separable prefix
type VerbRow = [string, string, string, string, "haben" | "sein", string?];
const VERBS: VerbRow[] = [
  ["gehen", "geht", "ging", "gegangen", "sein"],
  ["essen", "isst", "aß", "gegessen", "haben"],
  ["fahren", "fährt", "fuhr", "gefahren", "sein"],
  ["kaufen", "kauft", "kaufte", "gekauft", "haben"],
  ["putzen", "putzt", "putzte", "geputzt", "haben"],
  ["anrufen", "ruft an", "rief an", "angerufen", "haben", "an"],
  ["telefonieren", "telefoniert", "telefonierte", "telefoniert", "haben"],
  ["wohnen", "wohnt", "wohnte", "gewohnt", "haben"],
  ["sprechen", "spricht", "sprach", "gesprochen", "haben"],
  ["kommen", "kommt", "kam", "gekommen", "sein"],
  ["ankommen", "kommt an", "kam an", "angekommen", "sein", "an"],
  ["aufstehen", "steht auf", "stand auf", "aufgestanden", "sein", "auf"],
  ["helfen", "hilft", "half", "geholfen", "haben"],
  ["danken", "dankt", "dankte", "gedankt", "haben"],
  ["lösen", "löst", "löste", "gelöst", "haben"],
  ["fliegen", "fliegt", "flog", "geflogen", "sein"],
  ["schlafen", "schläft", "schlief", "geschlafen", "haben"],
  ["reparieren", "repariert", "reparierte", "repariert", "haben"],
  ["unterschreiben", "unterschreibt", "unterschrieb", "unterschrieben", "haben"],
  ["beschließen", "beschließt", "beschloss", "beschlossen", "haben"],
  ["ablehnen", "lehnt ab", "lehnte ab", "abgelehnt", "haben", "ab"],
  ["erreichen", "erreicht", "erreichte", "erreicht", "haben"],
  ["regnen", "regnet", "regnete", "geregnet", "haben"],
  ["bleiben", "bleibt", "blieb", "geblieben", "sein"],
  ["wirken", "wirkt", "wirkte", "gewirkt", "haben"],
  ["spielen", "spielt", "spielte", "gespielt", "haben"],
  ["treffen", "trifft", "traf", "getroffen", "haben"],
  ["öffnen", "öffnet", "öffnete", "geöffnet", "haben"],
  ["bauen", "baut", "baute", "gebaut", "haben"],
  ["liefern", "liefert", "lieferte", "geliefert", "haben"],
];

const index = new Map<string, LexEntry[]>();
const add = (form: string, e: LexEntry) => {
  const k = form.toLowerCase();
  const list = index.get(k) ?? [];
  if (!list.includes(e)) list.push(e);
  index.set(k, list);
};

for (const [lemma, gender, plural, genitive] of NOUNS) {
  const e: LexEntry = { lemma, pos: "noun", gender, plural, genitive, glosses: {}, source };
  for (const f of [lemma, genitive]) add(f, e);
  if (plural) {
    add(plural, e);
    if (!/[ns]$/.test(plural)) add(`${plural}n`, e);
  }
}
for (const [lemma, present3, preterite, participle, aux, separable] of VERBS) {
  const e: LexEntry = {
    lemma,
    pos: "verb",
    verb: { present3, preterite, participle, aux, separable },
    glosses: {},
    source,
  };
  const core = separable ? lemma.slice(separable.length) : lemma;
  const stem = core.replace(/e?n$/, "");
  const pre = preterite.split(" ")[0] as string;
  const p3 = present3.split(" ")[0] as string;
  for (const f of [lemma, core, p3, `${stem}e`, `${stem}st`, `${stem}t`, pre, `${pre}en`, `${pre}st`, participle])
    add(f, e);
  if (/te$/.test(pre)) add(`${pre}n`, e);
  if (separable) for (const f of [`${separable}${p3}`, `${separable}${stem}e`]) add(f, e);
}

export function createFixtureLexicon(): Lexicon & { size: number } {
  return {
    size: index.size,
    lookup: (form: string) => Promise.resolve(index.get(form.toLowerCase()) ?? []),
  };
}
