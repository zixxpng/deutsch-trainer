// Full paradigms of the auxiliaries, modal verbs and "wissen", with every reading of each form.
// Used to tell person errors (VERB.KONJUGATION), tense errors (VERB.TEMPUS), mood errors (VERB.KONJUNKTIV)
// and auxiliary errors (VERB.HILFSVERB, VERB.PASSIV) apart without a lexicon.

export type Person = "1sg" | "2sg" | "3sg" | "1pl" | "2pl" | "3pl";
export type Mood = "ind" | "k1" | "k2" | "inf" | "part" | "imp";
export type Tense = "pres" | "praet" | null;

export interface Reading {
  lemma: string;
  mood: Mood;
  tense: Tense;
  person: Person | null;
}

const PERSONS: Person[] = ["1sg", "2sg", "3sg", "1pl", "2pl", "3pl"];

/** Six person forms in the order 1sg 2sg 3sg 1pl 2pl 3pl. */
type Row = [string, string, string, string, string, string];

interface ParadigmSpec {
  lemma: string;
  pres: Row;
  praet: Row;
  k1: Row;
  k2: Row;
  part: string[];
  imp?: string[];
}

const SPECS: ParadigmSpec[] = [
  {
    lemma: "sein",
    pres: ["bin", "bist", "ist", "sind", "seid", "sind"],
    praet: ["war", "warst", "war", "waren", "wart", "waren"],
    k1: ["sei", "seist", "sei", "seien", "seiet", "seien"],
    k2: ["wäre", "wärst", "wäre", "wären", "wärt", "wären"],
    part: ["gewesen"],
  },
  {
    lemma: "haben",
    pres: ["habe", "hast", "hat", "haben", "habt", "haben"],
    praet: ["hatte", "hattest", "hatte", "hatten", "hattet", "hatten"],
    k1: ["habe", "habest", "habe", "haben", "habet", "haben"],
    k2: ["hätte", "hättest", "hätte", "hätten", "hättet", "hätten"],
    part: ["gehabt"],
  },
  {
    lemma: "werden",
    pres: ["werde", "wirst", "wird", "werden", "werdet", "werden"],
    praet: ["wurde", "wurdest", "wurde", "wurden", "wurdet", "wurden"],
    k1: ["werde", "werdest", "werde", "werden", "werdet", "werden"],
    k2: ["würde", "würdest", "würde", "würden", "würdet", "würden"],
    part: ["geworden", "worden"],
  },
  {
    lemma: "können",
    pres: ["kann", "kannst", "kann", "können", "könnt", "können"],
    praet: ["konnte", "konntest", "konnte", "konnten", "konntet", "konnten"],
    k1: ["könne", "könnest", "könne", "können", "könnet", "können"],
    k2: ["könnte", "könntest", "könnte", "könnten", "könntet", "könnten"],
    part: ["gekonnt"],
  },
  {
    lemma: "müssen",
    pres: ["muss", "musst", "muss", "müssen", "müsst", "müssen"],
    praet: ["musste", "musstest", "musste", "mussten", "musstet", "mussten"],
    k1: ["müsse", "müssest", "müsse", "müssen", "müsset", "müssen"],
    k2: ["müsste", "müsstest", "müsste", "müssten", "müsstet", "müssten"],
    part: ["gemusst"],
  },
  {
    lemma: "dürfen",
    pres: ["darf", "darfst", "darf", "dürfen", "dürft", "dürfen"],
    praet: ["durfte", "durftest", "durfte", "durften", "durftet", "durften"],
    k1: ["dürfe", "dürfest", "dürfe", "dürfen", "dürfet", "dürfen"],
    k2: ["dürfte", "dürftest", "dürfte", "dürften", "dürftet", "dürften"],
    part: ["gedurft"],
  },
  {
    lemma: "wollen",
    pres: ["will", "willst", "will", "wollen", "wollt", "wollen"],
    praet: ["wollte", "wolltest", "wollte", "wollten", "wolltet", "wollten"],
    k1: ["wolle", "wollest", "wolle", "wollen", "wollet", "wollen"],
    k2: ["wollte", "wolltest", "wollte", "wollten", "wolltet", "wollten"],
    part: ["gewollt"],
  },
  {
    lemma: "sollen",
    pres: ["soll", "sollst", "soll", "sollen", "sollt", "sollen"],
    praet: ["sollte", "solltest", "sollte", "sollten", "solltet", "sollten"],
    k1: ["solle", "sollest", "solle", "sollen", "sollet", "sollen"],
    k2: ["sollte", "solltest", "sollte", "sollten", "solltet", "sollten"],
    part: ["gesollt"],
  },
  {
    lemma: "mögen",
    pres: ["mag", "magst", "mag", "mögen", "mögt", "mögen"],
    praet: ["mochte", "mochtest", "mochte", "mochten", "mochtet", "mochten"],
    k1: ["möge", "mögest", "möge", "mögen", "möget", "mögen"],
    k2: ["möchte", "möchtest", "möchte", "möchten", "möchtet", "möchten"],
    part: ["gemocht"],
  },
  {
    lemma: "wissen",
    pres: ["weiß", "weißt", "weiß", "wissen", "wisst", "wissen"],
    praet: ["wusste", "wusstest", "wusste", "wussten", "wusstet", "wussten"],
    k1: ["wisse", "wissest", "wisse", "wissen", "wisset", "wissen"],
    k2: ["wüsste", "wüsstest", "wüsste", "wüssten", "wüsstet", "wüssten"],
    part: ["gewusst"],
  },
];

const FORMS = new Map<string, Reading[]>();

function add(form: string, reading: Reading): void {
  const list = FORMS.get(form) ?? [];
  list.push(reading);
  FORMS.set(form, list);
}

for (const spec of SPECS) {
  add(spec.lemma, { lemma: spec.lemma, mood: "inf", tense: null, person: null });
  for (const [mood, tense, row] of [
    ["ind", "pres", spec.pres],
    ["ind", "praet", spec.praet],
    ["k1", null, spec.k1],
    ["k2", null, spec.k2],
  ] as const) {
    row.forEach((form, i) => add(form, { lemma: spec.lemma, mood, tense, person: PERSONS[i] ?? null }));
  }
  for (const p of spec.part) add(p, { lemma: spec.lemma, mood: "part", tense: null, person: null });
}

/** All readings of a form of sein, haben, werden, the modal verbs or wissen (lowercase input). */
export function paradigmReadings(form: string): Reading[] {
  return FORMS.get(form) ?? [];
}

export const AUXILIARIES = new Set(["sein", "haben", "werden"]);

export function isAuxForm(form: string): boolean {
  return paradigmReadings(form).some((r) => AUXILIARIES.has(r.lemma) && r.mood !== "inf" && r.mood !== "part");
}

export function isFiniteParadigmForm(form: string): boolean {
  return paradigmReadings(form).some((r) => r.mood !== "inf" && r.mood !== "part");
}

/** Konjunktiv II forms that are not also indicative (hätte, wäre, würde, könnte …). */
export function isSubjunctiveOnly(form: string, mood: "k1" | "k2"): boolean {
  const rs = paradigmReadings(form);
  return rs.length > 0 && rs.every((r) => r.mood === mood);
}

export const PERSON_OF_PRONOUN: Record<string, Person[]> = {
  ich: ["1sg"],
  du: ["2sg"],
  er: ["3sg"],
  es: ["3sg"],
  man: ["3sg"],
  sie: ["3sg", "3pl"],
  wir: ["1pl"],
  ihr: ["2pl"],
};
