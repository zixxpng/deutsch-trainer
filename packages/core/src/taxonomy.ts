// Section 2: Error taxonomy

export type ErrorTag =
  | "KASUS.AKK_DAT"
  | "KASUS.GENITIV"
  | "KASUS.PRAEPOSITION"
  | "GENUS"
  | "ENDUNG.ARTIKEL"
  | "ENDUNG.ADJEKTIV"
  | "ENDUNG.NOMEN"
  | "VERB.KONJUGATION"
  | "VERB.TEMPUS"
  | "VERB.HILFSVERB"
  | "VERB.PARTIZIP"
  | "VERB.KONJUNKTIV"
  | "VERB.PASSIV"
  | "VERB.TRENNBAR"
  | "VERB.REFLEXIV"
  | "WORTSTELLUNG.V2"
  | "WORTSTELLUNG.VERBENDE"
  | "WORTSTELLUNG.MITTELFELD"
  | "WORTSTELLUNG.FRAGE"
  | "PRAEPOSITION"
  | "REKTION"
  | "KONNEKTOR"
  | "PRONOMEN"
  | "NEGATION"
  | "WORTWAHL"
  | "KOLLOKATION"
  | "REGISTER"
  | "RECHTSCHREIBUNG"
  | "GROSS_KLEIN"
  | "ZEICHENSETZUNG"
  | "INHALT"
  | "SONSTIGES";

export type Severity = "minor" | "major";

export interface ErrorTagInfo {
  tag: ErrorTag;
  label: string;
  explanation: string;
  refId?: string | undefined;
}

/** Complete error taxonomy with German labels, explanations, and grammar reference IDs. */
export const ERROR_TAGS: ErrorTagInfo[] = [
  {
    tag: "KASUS.AKK_DAT",
    label: "Akkusativ / Dativ",
    explanation: "Verwechslung von Akkusativ und Dativ",
    refId: "kasus-akk-dat",
  },
  {
    tag: "KASUS.GENITIV",
    label: "Genitiv",
    explanation: "Fehler beim Genitiv (Endung, Verwendung)",
    refId: "kasus-genitiv",
  },
  {
    tag: "KASUS.PRAEPOSITION",
    label: "Kasus nach Präposition",
    explanation: "Falscher Kasus nach einer Präposition",
    refId: "kasus-praep",
  },
  { tag: "GENUS", label: "Genus (Artikel)", explanation: "Falscher Artikel (der/die/das)", refId: "genus" },
  {
    tag: "ENDUNG.ARTIKEL",
    label: "Artikelendung",
    explanation: "Falsche Endung am Artikel oder Pronomen",
    refId: "endung-artikel",
  },
  {
    tag: "ENDUNG.ADJEKTIV",
    label: "Adjektivendung",
    explanation: "Falsche Adjektivdeklination",
    refId: "adjektiv-endung",
  },
  {
    tag: "ENDUNG.NOMEN",
    label: "Nomenendung",
    explanation: "Falsche Endung am Nomen (n-Deklination, Dativ Plural)",
    refId: "nomen-endung",
  },
  {
    tag: "VERB.KONJUGATION",
    label: "Verbkonjugation",
    explanation: "Falsche Verbform (Person, Nummer)",
    refId: "verb-konj",
  },
  {
    tag: "VERB.TEMPUS",
    label: "Tempus",
    explanation: "Falsches Tempus oder falsche Tempusbildung",
    refId: "verb-tempus",
  },
  {
    tag: "VERB.HILFSVERB",
    label: "Hilfsverb",
    explanation: "Falsches Hilfsverb (haben/sein)",
    refId: "verb-hilfsverb",
  },
  {
    tag: "VERB.PARTIZIP",
    label: "Partizip",
    explanation: "Falsches Partizip II oder Partizipbildung",
    refId: "verb-partizip",
  },
  {
    tag: "VERB.KONJUNKTIV",
    label: "Konjunktiv",
    explanation: "Fehler im Konjunktiv I oder II",
    refId: "verb-konjunktiv",
  },
  { tag: "VERB.PASSIV", label: "Passiv", explanation: "Fehler in der Passivbildung", refId: "verb-passiv" },
  {
    tag: "VERB.TRENNBAR",
    label: "Trennbares Verb",
    explanation: "Fehler bei trennbaren Verben (Präfix-Stellung)",
    refId: "verb-trennbar",
  },
  {
    tag: "VERB.REFLEXIV",
    label: "Reflexivpronomen",
    explanation: "Fehlendes oder falsches Reflexivpronomen",
    refId: "verb-reflexiv",
  },
  {
    tag: "WORTSTELLUNG.V2",
    label: "Verb an Position 2",
    explanation: "Verb nicht an zweiter Position im Hauptsatz",
    refId: "ws-v2",
  },
  {
    tag: "WORTSTELLUNG.VERBENDE",
    label: "Verb am Ende",
    explanation: "Verb nicht am Ende im Nebensatz",
    refId: "ws-verbende",
  },
  {
    tag: "WORTSTELLUNG.MITTELFELD",
    label: "Mittelfeld",
    explanation: "Falsche Reihenfolge im Mittelfeld",
    refId: "ws-mittelfeld",
  },
  {
    tag: "WORTSTELLUNG.FRAGE",
    label: "Fragesatz",
    explanation: "Falsche Wortstellung im Fragesatz",
    refId: "ws-frage",
  },
  { tag: "PRAEPOSITION", label: "Präposition", explanation: "Falsche Präposition", refId: "praeposition" },
  { tag: "REKTION", label: "Rektion", explanation: "Falscher Kasus nach Verb, Adjektiv oder Nomen", refId: "rektion" },
  {
    tag: "KONNEKTOR",
    label: "Konnektor",
    explanation: "Falscher Konnektor oder falsche Stellung danach",
    refId: "konnektor",
  },
  {
    tag: "PRONOMEN",
    label: "Pronomen",
    explanation: "Falsches Pronomen (Relativ-, Demonstrativ-, Indefinitpronomen)",
    refId: "pronomen",
  },
  {
    tag: "NEGATION",
    label: "Negation",
    explanation: "Fehler bei nicht/kein, Position der Negation",
    refId: "negation",
  },
  { tag: "WORTWAHL", label: "Wortwahl", explanation: "Unpassendes Wort für den Kontext", refId: undefined },
  { tag: "KOLLOKATION", label: "Kollokation", explanation: "Unübliche Wortverbindung", refId: undefined },
  {
    tag: "REGISTER",
    label: "Register",
    explanation: "Zu formell oder zu informell für die Situation",
    refId: undefined,
  },
  { tag: "RECHTSCHREIBUNG", label: "Rechtschreibung", explanation: "Fehler in der Rechtschreibung", refId: undefined },
  {
    tag: "GROSS_KLEIN",
    label: "Groß-/Kleinschreibung",
    explanation: "Fehler in der Groß- oder Kleinschreibung",
    refId: undefined,
  },
  {
    tag: "ZEICHENSETZUNG",
    label: "Zeichensetzung",
    explanation: "Fehler bei Komma, Punkt oder anderen Satzzeichen",
    refId: undefined,
  },
  {
    tag: "INHALT",
    label: "Inhalt",
    explanation: "Aufgabe nicht erfüllt, am Thema vorbei, wichtiger Punkt fehlt",
    refId: undefined,
  },
  { tag: "SONSTIGES", label: "Sonstiges", explanation: "Sonstiger Fehler", refId: undefined },
];
