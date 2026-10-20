// Shapes of the legacy data objects (legacy/src/data/*.js) as the converter reads them. Field names are the legacy ones.

/** "Wort|Plural oder V/Adj/A/Pl|Erklärung" */
export type LegacyVocabLine = string;

export interface LegacyKursChapter {
  n: number;
  t: string;
  th: string;
  /** Modules: [title, what you do there] */
  m: [string, string][];
  /** Grammar: [title, grammar page id, [[topic id, generator indices?], …]] */
  g: [string, string, ([string] | [string, number[]])[]][];
  /** Strategy: [title, tip] */
  s: [string, string];
  /** Redemittel category ids */
  r: string[];
}

export interface LegacyKursLevel {
  name: string;
  book: string;
  ch: LegacyKursChapter[];
}

export interface LegacyReading {
  t: string;
  x: string;
  /** [question, answer, distractors] */
  q: [string, string, string[]][];
}

export interface LegacyKdModule {
  sk: string;
  sum: string;
  ws?: LegacyVocabLine[];
  red?: string[];
  sz?: string[];
  lesen?: LegacyReading;
  alltag?: string;
}

export interface LegacyKdChapter {
  auf: { sum: string; ws?: LegacyVocabLine[] };
  m: LegacyKdModule[];
  por?: { t: string; sum: string };
  film?: { t: string; sum: string; ws?: LegacyVocabLine[] };
  pruef?: string;
}

/** Parsed vocabulary entry as legacy wortschatz.js builds it (VOC). */
export interface LegacyVoc {
  id: string;
  ch: string;
  full: string;
  art: "der" | "die" | "das" | null;
  word: string;
  pl: string;
  plOnly: boolean;
  kind: "N" | "V" | "Adj" | "A";
  d: string;
}

export interface LegacyScenario {
  id: string;
  lv: "B2" | "C1";
  grp?: string;
  ch?: string;
  typ: "dialog" | "monolog" | "text";
  t: string;
  sit: string;
  rolle?: string;
  start?: string;
  pts: string[];
  red: string[];
  gram?: string;
  min?: number;
  muster?: string;
  beispiel?: string;
}

export interface LegacyRedemittelCategory {
  s: "S" | "W";
  l: string;
  d: string;
}

export interface LegacyRef {
  id: string;
  grp: string;
  lv: "G" | "B2" | "C1";
  t: string;
  kw: string;
  t2?: string[];
  short: string;
  ex?: string[];
  body?: string;
  src?: string;
}

export interface LegacyTopic {
  id: string;
  cat: string;
  l: string;
  sub: string;
  rule: string;
  lv: "G" | "B2" | "C1";
  ref: string | null;
  special?: string;
  hidden?: boolean;
  /** Generator ids, resolved inside the vm (see legacy-vm.ts). */
  g?: (string | null)[];
}

export interface LegacyExamDef {
  id: string;
  l: string;
  d: string;
  hist: string;
  lv?: ("G" | "B2" | "C1")[];
}

export interface LegacyExamSkill {
  l: string;
  tip: string;
  train: string;
  ref: string;
}

export interface LegacyExamRaw {
  p: string;
  g?: string;
  t: string;
  n?: string;
  k: string;
  ex: string;
}

export interface LegacyExamItem {
  p: string;
  id: string;
  g: string;
  t: string;
  n?: string;
  ex: string;
  k: { base: string; ans: string[]; sk: string }[];
}

export interface LegacyData {
  KURS: Record<"B2" | "C1", LegacyKursLevel>;
  KD: Record<string, LegacyKdChapter>;
  VOC_RAW: Record<string, LegacyVocabLine[]>;
  VOC: Record<string, LegacyVoc[]>;
  SZ: LegacyScenario[];
  SZGROUPS: { id: string; l: string; d: string }[];
  /** [level, question, grammar hint] */
  TAGESFRAGEN: [string, string, string][];
  CHC: Record<string, LegacyRedemittelCategory>;
  /** [category id, text with [right|wrong|wrong] gap] */
  CH: [string, string][];
  REF: LegacyRef[];
  /** [group id, title] */
  RGRP: [string, string][];
  CATS: { id: string; l: string }[];
  TMETA: Record<string, [string, string]>;
  TOPICS: LegacyTopic[];
  EXAMS: LegacyExamDef[];
  B2W: Record<string, number>;
  QUOTA: Record<string, number>;
  SK: Record<string, LegacyExamSkill>;
  EXR: LegacyExamRaw[];
  EX: LegacyExamItem[];
  /** levelOf(score, min) sampled at the band edges: [title, text] */
  LEVELOF: { score: number; min: number; band: [string, string] }[];
  /** CHC and the length of CH as redemittel.js left them, before redemittel-buch.js added to them. */
  REDEMITTEL_CORE: { categories: Record<string, LegacyRedemittelCategory>; items: number };
}
