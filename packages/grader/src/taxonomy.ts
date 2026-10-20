// Error taxonomy wiring (WS-03 task 3.1): default severity, grammar reference and message templates per ErrorTag.
// German messages address the learner with "du"; English templates are the helper-language version.

import { ERROR_TAGS } from "@dt/core";
import type { ErrorTag, HelperLang, Severity } from "@dt/core";
import { MESSAGES_EN } from "./i18n/en.js";

export interface MessageParams {
  suggestion?: string | undefined;
  learner?: string | undefined;
  case?: string | undefined;
  prep?: string | undefined;
  reason?: string | undefined;
  noun?: string | undefined;
  gender?: string | undefined;
  article?: string | undefined;
  prefix?: string | undefined;
  word?: string | undefined;
}

/** Template table: tag → variant → text with {placeholders}. Every tag has a "plain" variant without placeholders. */
export type MessageTable = Record<ErrorTag, Record<string, string>>;

export const DEFAULT_SEVERITY: Record<ErrorTag, Severity> = {
  "KASUS.AKK_DAT": "major",
  "KASUS.GENITIV": "major",
  "KASUS.PRAEPOSITION": "major",
  GENUS: "major",
  "ENDUNG.ARTIKEL": "major",
  "ENDUNG.ADJEKTIV": "major",
  "ENDUNG.NOMEN": "major",
  "VERB.KONJUGATION": "major",
  "VERB.TEMPUS": "major",
  "VERB.HILFSVERB": "major",
  "VERB.PARTIZIP": "major",
  "VERB.KONJUNKTIV": "major",
  "VERB.PASSIV": "major",
  "VERB.TRENNBAR": "major",
  "VERB.REFLEXIV": "major",
  "WORTSTELLUNG.V2": "major",
  "WORTSTELLUNG.VERBENDE": "major",
  "WORTSTELLUNG.MITTELFELD": "major",
  "WORTSTELLUNG.FRAGE": "major",
  PRAEPOSITION: "major",
  REKTION: "major",
  KONNEKTOR: "major",
  PRONOMEN: "major",
  NEGATION: "major",
  WORTWAHL: "major",
  KOLLOKATION: "major",
  REGISTER: "minor",
  RECHTSCHREIBUNG: "minor",
  GROSS_KLEIN: "minor",
  ZEICHENSETZUNG: "minor",
  INHALT: "major",
  SONSTIGES: "major",
};

export const MESSAGES_DE: MessageTable = {
  "KASUS.AKK_DAT": {
    default: "Hier brauchst du einen anderen Fall: „{suggestion}“.",
    case: "Hier brauchst du den {case}: „{suggestion}“.",
    plain: "Hier passt der Fall nicht.",
  },
  "KASUS.GENITIV": {
    default: "Hier brauchst du den Genitiv: „{suggestion}“.",
    reason: "Nach „{reason}“ steht der Genitiv: „{suggestion}“.",
    plain: "Hier brauchst du den Genitiv.",
  },
  "KASUS.PRAEPOSITION": {
    default: "Nach „{prep}“ steht hier der {case}: „{suggestion}“.",
    prep: "Nach „{prep}“ steht hier ein anderer Fall: „{suggestion}“.",
    plain: "Nach dieser Präposition steht ein anderer Fall.",
  },
  GENUS: {
    default: "„{noun}“ ist {gender}: {article} {noun}.",
    suggestion: "Achte auf das Genus: „{suggestion}“.",
    plain: "Achte auf das Genus (der, die, das).",
  },
  "ENDUNG.ARTIKEL": {
    default: "Die Endung am Artikel stimmt nicht: „{suggestion}“.",
    missing: "Hier fehlt der Artikel „{suggestion}“.",
    extra: "Hier steht kein Artikel.",
    type: "Hier passt ein anderer Artikel: „{suggestion}“.",
    plain: "Die Endung am Artikel stimmt nicht.",
  },
  "ENDUNG.ADJEKTIV": {
    default: "Achte auf die Adjektivendung: „{suggestion}“.",
    reason: "Achte auf die Adjektivendung: „{suggestion}“ ({reason}).",
    comparative: "Achte auf die Steigerungsform: „{suggestion}“.",
    plain: "Achte auf die Adjektivendung.",
  },
  "ENDUNG.NOMEN": {
    default: "Achte auf die Endung am Nomen: „{suggestion}“.",
    plural: "Achte auf die Pluralform: „{suggestion}“.",
    reason: "Achte auf die Endung am Nomen: „{suggestion}“ ({reason}).",
    plain: "Achte auf die Endung am Nomen.",
  },
  "VERB.KONJUGATION": {
    lemma: "Das ist eine andere Form von „{reason}“. Hier brauchst du „{suggestion}“.",
    default: "Die Verbform passt nicht zum Subjekt: „{suggestion}“.",
    infinitive: "Du hast die Grundform geschrieben. Hier brauchst du „{suggestion}“.",
    stem: "Bei diesem Verb ändert sich der Vokal: „{suggestion}“.",
    seid: "„seid“ ist eine Form von „sein“ (ihr seid), „seit“ ist eine Präposition.",
    plain: "Die Verbform passt nicht zum Subjekt.",
  },
  "VERB.TEMPUS": {
    "strong-verb": "„{reason}“ ist unregelmäßig: „{suggestion}“.",
    default: "Hier brauchst du eine andere Zeitform: „{suggestion}“.",
    strong: "Das Verb ist unregelmäßig: „{suggestion}“.",
    "aux-missing": "Hier fehlt das Hilfsverb „{suggestion}“.",
    "aux-extra": "Das Hilfsverb „{learner}“ passt hier nicht: Diese Zeitform braucht kein Hilfsverb.",
    "part-extra": "Das Partizip „{learner}“ fällt in dieser Zeitform weg.",
    plain: "Hier brauchst du eine andere Zeitform.",
  },
  "VERB.HILFSVERB": {
    verb: "„{reason}“ bildet das Perfekt mit „{word}“: „{suggestion}“.",
    default: "Hier brauchst du das Hilfsverb „{suggestion}“.",
    plain: "Hier brauchst du ein anderes Hilfsverb (haben oder sein).",
  },
  "VERB.PARTIZIP": {
    lemma: "Das Partizip II von „{reason}“ heißt „{suggestion}“.",
    default: "Das Partizip II heißt „{suggestion}“.",
    form: "Hier brauchst du „{suggestion}“, nicht das Partizip.",
    plain: "Achte auf die Form des Partizips.",
  },
  "VERB.KONJUNKTIV": {
    default: "Hier brauchst du den Konjunktiv: „{suggestion}“.",
    k1: "Hier brauchst du den Konjunktiv I: „{suggestion}“.",
    k2: "Hier brauchst du den Konjunktiv II: „{suggestion}“.",
    indicative: "Hier brauchst du den Indikativ: „{suggestion}“.",
    plain: "Achte auf den Konjunktiv.",
  },
  "VERB.PASSIV": {
    default: "Achte auf die Passivform: „{suggestion}“.",
    worden: "Im Passiv heißt es „worden“, nicht „geworden“.",
    plain: "Achte auf die Passivform.",
  },
  "VERB.TRENNBAR": {
    default: "Achte auf das trennbare Verb: „{suggestion}“.",
    split: "Das Verb ist trennbar: Das Präfix „{prefix}“ steht am Satzende.",
    joined: "Im Nebensatz bleibt das trennbare Verb zusammen: „{suggestion}“.",
    zu: "Bei trennbaren Verben steht „zu“ zwischen Präfix und Verb: „{suggestion}“.",
    missing: "Hier fehlt das Präfix „{prefix}“ am Satzende.",
    position: "Das Präfix „{prefix}“ steht am Satzende.",
    plain: "Achte auf das trennbare Verb.",
  },
  "VERB.REFLEXIV": {
    default: "Hier brauchst du das Reflexivpronomen „{suggestion}“.",
    missing: "Hier fehlt das Reflexivpronomen „{suggestion}“.",
    extra: "Das Reflexivpronomen „{learner}“ ist hier zu viel.",
    plain: "Achte auf das Reflexivpronomen.",
  },
  "WORTSTELLUNG.V2": {
    default: "Im Hauptsatz steht das Verb an Position 2.",
    "after-sub": "Nach dem Nebensatz steht das Verb direkt am Anfang des Hauptsatzes.",
    plain: "Im Hauptsatz steht das Verb an Position 2.",
  },
  "WORTSTELLUNG.VERBENDE": {
    default: "Im Nebensatz steht das Verb am Ende.",
    bracket: "Partizip und Infinitiv stehen am Satzende.",
    cluster: "Am Ende steht zuerst das Partizip oder der Infinitiv, dann das Verb: „{suggestion}“.",
    plain: "Das Verb steht am Ende.",
  },
  "WORTSTELLUNG.MITTELFELD": {
    default: "Die Reihenfolge in der Satzmitte stimmt nicht.",
    pronoun: "Kurze Pronomen stehen direkt nach dem Verb, „es“ vor dem Dativ.",
    plain: "Die Reihenfolge in der Satzmitte stimmt nicht.",
  },
  "WORTSTELLUNG.FRAGE": {
    default: "In der Ja/Nein-Frage steht das Verb am Anfang.",
    w: "In der W-Frage steht das Verb direkt nach dem Fragewort.",
    plain: "Achte auf die Wortstellung in der Frage.",
  },
  PRAEPOSITION: {
    default: "Hier passt die Präposition „{suggestion}“.",
    missing: "Hier fehlt die Präposition „{suggestion}“.",
    extra: "Die Präposition „{learner}“ ist hier zu viel.",
    seit: "„seit“ (Zeit) schreibt man mit t, „seid“ ist eine Form von „sein“.",
    plain: "Hier passt eine andere Präposition.",
  },
  REKTION: {
    default: "„{reason}“ verlangt den {case}: „{suggestion}“.",
    plain: "Dieses Verb verlangt einen anderen Fall.",
  },
  KONNEKTOR: {
    default: "Hier passt der Konnektor „{suggestion}“.",
    dass: "Die Konjunktion „dass“ schreibt man mit Doppel-s.",
    wann: "Nach der Zeit fragst du mit „wann“.",
    wenn: "Hier brauchst du „wenn“.",
    missing: "Hier fehlt „{suggestion}“.",
    extra: "„{learner}“ ist hier zu viel.",
    plain: "Hier passt ein anderer Konnektor.",
  },
  PRONOMEN: {
    default: "Hier brauchst du das Pronomen „{suggestion}“.",
    relative: "Hier brauchst du das Relativpronomen „{suggestion}“.",
    das: "Das Relativpronomen „das“ schreibt man mit einem s.",
    ihn: "Das Pronomen schreibt man „ihn“.",
    missing: "Hier fehlt das Pronomen „{suggestion}“.",
    extra: "Das Pronomen „{learner}“ ist hier zu viel.",
    plain: "Hier passt ein anderes Pronomen.",
  },
  NEGATION: {
    default: "Achte auf die Verneinung: „{suggestion}“.",
    kein: "Ein Nomen ohne bestimmten Artikel verneinst du mit „kein“: „{suggestion}“.",
    nicht: "Hier brauchst du „nicht“.",
    position: "Achte auf die Stellung von „nicht“.",
    missing: "Hier fehlt die Verneinung „{suggestion}“.",
    plain: "Achte auf die Verneinung.",
  },
  WORTWAHL: {
    default: "Hier passt ein anderes Wort: „{suggestion}“.",
    war: "„war“ ist eine Form von „sein“, „wahr“ heißt „richtig“.",
    wieder: "„wieder“ (noch einmal) schreibt man mit ie.",
    plain: "Hier passt ein anderes Wort.",
  },
  KOLLOKATION: {
    default: "Das ist eine feste Verbindung: „{suggestion}“.",
    plain: "Das ist eine feste Verbindung.",
  },
  REGISTER: {
    default: "Das passt nicht zur Situation: „{suggestion}“.",
    plain: "Das passt nicht zur Situation.",
  },
  RECHTSCHREIBUNG: {
    default: "Achte auf die Schreibung: „{suggestion}“.",
    typo: "Kleiner Tippfehler: richtig ist „{suggestion}“.",
    umlaut: "Achte auf den Umlaut: „{suggestion}“.",
    translit: "Schreib den Umlaut als Buchstaben: „{suggestion}“.",
    eszett: "Im Standarddeutschen schreibst du hier ß: „{suggestion}“.",
    "eszett-old": "Nach kurzem Vokal schreibst du ss: „{suggestion}“.",
    split: "Achte auf Getrennt- und Zusammenschreibung: „{suggestion}“.",
    plain: "Achte auf die Schreibung.",
  },
  GROSS_KLEIN: {
    default: "Achte auf Groß- und Kleinschreibung: „{suggestion}“.",
    upper: "Das schreibst du groß: „{suggestion}“.",
    lower: "Das schreibst du klein: „{suggestion}“.",
    sentence: "Am Satzanfang schreibst du groß: „{suggestion}“.",
    plain: "Achte auf Groß- und Kleinschreibung.",
  },
  ZEICHENSETZUNG: {
    default: "Achte auf die Zeichensetzung.",
    "missing-comma": "Vor „{word}“ steht ein Komma.",
    "extra-comma": "Hier steht kein Komma.",
    "sentence-end": "Hier endet der Satz mit einem Punkt.",
    plain: "Achte auf die Zeichensetzung.",
  },
  INHALT: {
    default: "Die Aufgabe ist noch nicht erfüllt.",
    empty: "Du hast noch nichts geschrieben.",
    unchanged: "Du hast den Satz noch nicht umgeformt.",
    instruction: "Beginne den Satz mit „{suggestion}“.",
    plain: "Die Aufgabe ist noch nicht erfüllt.",
  },
  SONSTIGES: {
    default: "Hier stimmt etwas nicht: „{suggestion}“.",
    missing: "Hier fehlt ein Wort: „{suggestion}“.",
    extra: "Das Wort „{learner}“ ist hier zu viel.",
    zu: "Vor dem Infinitiv fehlt „zu“.",
    plain: "Hier stimmt etwas nicht.",
  },
};

export interface TagInfo {
  tag: ErrorTag;
  label: string;
  explanation: string;
  refId?: string | undefined;
  severity: Severity;
}

const CORE_INFO = new Map(ERROR_TAGS.map((t) => [t.tag, t]));

export function tagInfo(tag: ErrorTag): TagInfo {
  const core = CORE_INFO.get(tag);
  return {
    tag,
    label: core?.label ?? tag,
    explanation: core?.explanation ?? "",
    refId: core?.refId,
    severity: DEFAULT_SEVERITY[tag],
  };
}

const PLACEHOLDER = /\{(\w+)\}/g;

function fill(template: string, params: MessageParams): string | null {
  let missing = false;
  const out = template.replace(PLACEHOLDER, (_, name: string) => {
    const v = params[name as keyof MessageParams];
    if (v === undefined || v === "") {
      missing = true;
      return "";
    }
    return v;
  });
  return missing ? null : out;
}

/** Renders a message; falls back to the tag's default and then its plain text when parameters are missing. */
export function renderMessage(
  tag: ErrorTag,
  variant: string,
  params: MessageParams,
  table: MessageTable = MESSAGES_DE,
): string {
  const forTag = table[tag];
  for (const v of [variant, "default", "plain"]) {
    const tpl = forTag[v];
    if (tpl === undefined) continue;
    const text = fill(tpl, params);
    if (text !== null) return text;
  }
  return forTag.plain ?? tag;
}

/** Message in the helper language, if templates exist for it. */
export function renderHelper(
  tag: ErrorTag,
  variant: string,
  params: MessageParams,
  lang: HelperLang | undefined,
): string | undefined {
  if (lang !== "en") return undefined;
  return renderMessage(tag, variant, params, MESSAGES_EN);
}
