// Types of the ported B2/C1 generator data (legacy/src/data/*.js) and of the raw items the generators build.
// Field names are the legacy ones on purpose: the data modules in ./data are copied from the legacy constants and the
// parity harness compares them value by value.

// ---------- Raw items (the legacy item shape, before mapping to an Exercise) ----------

/** Multiple choice item (legacy `t:"mc"`). */
export interface McItem {
  t: "mc";
  /** Question / instruction. */
  q: string;
  /** Sentence with "___" per gap, a source sentence, or "" (gNeg). May contain "<br>". */
  s: string;
  /** Options; the first one is the answer, the rest are shuffled distractors (legacy `opts`). */
  o: string[];
  /** Answer; " … " separates the parts of a two-gap answer, "–" means "nothing goes here". */
  a: string;
  /** Explanation (legacy HTML: may contain <strong>). */
  ex: string;
  /** Progress key. */
  k: string;
  /** Base form shown when typing (legacy `h`). */
  h?: string;
  /** The answer is a whole sentence, shown instead of the filled gap. */
  full?: string;
  /** Vocabulary item (typing accepts the word without its article). */
  voc?: 1;
  /** Never offer typing. */
  noType?: 1;
  /** Bank id and index, for bank items. */
  bank?: string;
  bi?: number;
}

/** Word tiles item (legacy `t:"tl"`). */
export interface TilesItem {
  t: "tl";
  q: string;
  pre: string;
  post: string;
  tiles: string[];
  decoy: string[];
  ex: string;
  k: string;
  alts?: string[][];
}

/** Typed gap with a list of accepted answers ("Meine Fehler"; not a legacy item type: legacy mineNew built it inline). */
export interface GapItem {
  t: "gap";
  q: string;
  s: string;
  answers: string[];
  ex: string;
  k: string;
  h?: string;
  bank?: string;
  bi?: number;
}

export type RawItem = McItem | TilesItem | GapItem;

// ---------- Shared data shapes ----------

/** Bank row: [sentence with ___ or source sentence, answer, distractors, explanation, own question?]. */
export type BankRow = readonly [string, string, readonly string[], string, string?];

export type Gender = "m" | "f" | "n";
export type GenderOrPlural = Gender | "p";
export type CaseLetter = "N" | "A" | "D" | "G";

// ---------- Kasus engine (kasus.js) ----------

export type KasusContext = "wohnen" | "uni" | "amt" | "job" | "text";
export type DeterminerId =
  | "der"
  | "dies"
  | "jed"
  | "alle"
  | "ein"
  | "kein"
  | "mein"
  | "dein"
  | "Ihr"
  | "unser"
  | "sein"
  | "ihr"
  | "null"
  | "viele"
  | "einige"
  | "wenige"
  | "zwei";
export type DeterminerGroup = "der" | "ein" | "null";
export type EndingTable = readonly (readonly string[])[];

export interface Determiner {
  id: DeterminerId;
  grp: DeterminerGroup;
  label: string;
  full?: true;
  stem?: string;
  tab?: EndingTable;
  sg?: true;
  pl?: true;
  fixed?: string;
  noGen?: true;
}

export interface KasusNoun {
  w: string;
  g: Gender;
  weak?: string;
  pl?: string;
  gen?: readonly string[];
  adjN?: true;
  disp?: string;
  plOnly?: true;
}

export interface KasusTemplate {
  x: KasusContext;
  c: CaseLetter;
  t: string;
  adjOpt?: true;
  why: string;
  n: readonly string[];
  d: readonly DeterminerId[];
  a: readonly string[];
  num: "s" | "p" | "sp";
  con?: Readonly<Record<string, string>>;
}

/** "Meine Fehler": [sentence with ___ and "(hint)", accepted answers, explanation]. */
export type MineRow = readonly [string, readonly string[], string];

/** Pronoun deck: [sentence, hint, options, answer, explanation]. */
export type PronounRow = readonly [string, string, readonly string[], string, string];

// ---------- Verbs (verben.js) ----------

export type Person = 1 | 2 | 3 | 4 | 6;
export interface Subject {
  s: string;
  o: string;
  p: Person;
}
export type PersonForms = Readonly<Record<Person, string>>;
export type AuxName =
  | "haben"
  | "sein"
  | "hatte"
  | "war"
  | "haette"
  | "waere"
  | "werden"
  | "wuerde"
  | "muessen"
  | "koennen"
  | "sollen"
  | "duerfen"
  | "wollen"
  | "lassen";

export interface Verb {
  i: string;
  sep: string;
  aux: "h" | "s";
  p2: string;
  prt: string;
  pr3: string;
  c: readonly string[];
  noPrt?: boolean;
}

export interface Person3 {
  s: string;
  o: string;
}

export type K2Verb = "haben" | "sein" | "können" | "wissen" | "müssen" | "dürfen";
export interface K2Case {
  v: K2Verb;
  t: string;
  m: string;
}

export interface K1Forms {
  ich: string;
  ind: string;
  k1: string;
  k2: string;
  pl?: string;
  plInd?: string;
  plK2?: string;
}

/** Passive object: [Nominativ, Akkusativ, plural flag]. */
export type PassiveObject = readonly [string, string] | readonly [string, string, 1];
export interface PassiveVerb {
  i: string;
  sep?: string;
  p2: string;
  pr3: string;
  prt: string;
  o: readonly PassiveObject[];
  bar?: string;
}
export type PassiveTense = "pres" | "prt" | "perf" | "mod";

/** Reflexive row: [ich sentence, du sentence, case of the pronoun]. */
export type ReflRow = readonly [string, string, "A" | "D"];

// ---------- Prepositions, word order, style (satzbau.js, extra.js) ----------

export interface VerbPrep {
  v: string;
  p: string;
  c: "A" | "D";
  f: readonly string[];
  n: readonly string[];
  da?: string;
  wo?: string;
  no?: readonly string[];
}

/** Word order row: [position 1, verb, subject, middle field, end]. */
export type WordOrderRow = readonly [string, string, string, string, string];
/** Middle field person: [Dativ noun, Dativ pronoun, Akkusativ noun, Akkusativ pronoun]. */
export type MiddleFieldPerson = readonly [string, string, string, string];
export type MiddleFieldVerb = readonly [string, readonly (readonly [string, string])[]];
/** Subordinate clause row: [relation, main clause, clause words joined by "|"]. */
export type ClauseRow = readonly [string, string, string];
/** Connector adverb row: [relation, first sentence, second sentence after the gap]. */
export type ConnectorRow = readonly [string, string, string];
/** Two-part connector row: [sentence, answer, distractors]. */
export type PairRow = readonly [string, string, readonly string[]];
/** Relative clause noun: [noun with article, gender or plural, kind]. */
export type RelNoun = readonly [string, GenderOrPlural, string];
/** Relative clause template: [noun kind, case, preposition, clause with {R}]. */
export type RelTemplate = readonly [string, CaseLetter, string, string];
/** Indirect question: [direct question, words of the indirect question joined by "|"]. */
export type IndirectRow = readonly [string, string];
/** Negation row: [correct sentence, wrong sentences, explanation]. */
export type NegRow = readonly [string, readonly string[], string];
/** Nominal style row: [clause, nominal phrase, rest of the sentence, distractors]. */
export type NominalRow = readonly [string, string, string, readonly string[]];
/** Participle attribute: [sentence, article, middle, Partizip I, Partizip II, which (1|2), ending, noun, relative clause]. */
export type ParticipleRow = readonly [string, string, string, string, string, 1 | 2, string, string, string];

export interface PositionVerb {
  tr: string;
  in: string;
  inPl?: string;
  x: string;
  o: readonly (readonly [string, string, GenderOrPlural])[];
  pl: readonly (readonly [string, string, Gender])[];
}
