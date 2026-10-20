// Writing analysis without AI (WS-03 task 3.6), ported from the legacy Sprechen analysis
// (legacy/src/js/57-sprechen-view.js: analyze, localFeedbackHTML) and extended: words against the target,
// sentences, average length, subordinate clauses, connectors, Konjunktiv II, passive, relative clauses,
// infinitive with zu, nominalisations, Redemittel, content points; concrete tips; a rubric checklist per
// RubricId for self-assessment.

import type { GradeResult, GradeTask, Level, RubricId } from "@dt/core";
import { isClosedClass } from "../german/classes.js";
import { fold, normaliseAnswer } from "../normalise.js";

const WORD_RE = /[A-Za-zÄÖÜäöüß0-9]+(?:[-'][A-Za-zÄÖÜäöüß0-9]+)*/g;
export const wordCount = (s: string): number => (s.match(WORD_RE) ?? []).length;

/** Subordinating conjunctions (legacy NSW). */
export const SUBORDINATING = [
  "weil",
  "dass",
  "obwohl",
  "wenn",
  "als",
  "nachdem",
  "damit",
  "sodass",
  "während",
  "indem",
  "ob",
  "bevor",
  "seitdem",
  "seit",
  "falls",
  "sobald",
  "solange",
  "wodurch",
  "weshalb",
  "wobei",
  "anstatt",
  "ohne",
];
/** Connectors and correlatives (legacy KAW). */
export const CONNECTORS = [
  "deshalb",
  "deswegen",
  "daher",
  "darum",
  "trotzdem",
  "dennoch",
  "außerdem",
  "zudem",
  "allerdings",
  "jedoch",
  "stattdessen",
  "folglich",
  "somit",
  "einerseits",
  "andererseits",
  "zwar",
  "sowohl",
  "weder",
  "nicht nur",
  "zum einen",
  "schließlich",
  "insbesondere",
];
const BASIC_CONNECTORS = ["und", "aber", "oder", "denn", "dann", "danach", "zuerst"];

export type StructureId = "konjunktiv2" | "passiv" | "relativsatz" | "infinitivZu" | "nominalisierung";

/** Structures with a tip each (legacy RICH, wording kept). */
export const STRUCTURES: { id: StructureId; label: string; re: RegExp; tip: string }[] = [
  {
    id: "konjunktiv2",
    label: "Konjunktiv II",
    re: /\b(würde|würden|würdest|hätte|hätten|hättest|wäre|wären|wärst|könnte|könnten|sollte|sollten|müsste|müssten|dürfte)\b/i,
    tip: "Formuliere einen Wunsch oder Vorschlag im Konjunktiv II: Es wäre sinnvoll, wenn …",
  },
  {
    id: "passiv",
    label: "Passiv",
    re: /\b(wird|werden|wurde|wurden|worden)\b[^.!?]{0,60}\b(ge\w+[tn]|\w+iert)\b/i,
    tip: "Bau einen Satz im Passiv ein: In vielen Firmen wird inzwischen … angeboten.",
  },
  {
    id: "relativsatz",
    label: "Relativsatz",
    re: /\b\w+\s*,\s*(der|die|das|den|dem|denen|dessen|deren)\s/i,
    tip: "Erkläre ein Nomen genauer mit einem Relativsatz: Menschen, die …",
  },
  {
    id: "infinitivZu",
    label: "Infinitiv mit zu",
    re: /\bzu\s+\w+en\b|\bum\b[^.!?]{1,40}\bzu\s+\w+|\b\w+zu\w+en\b(?=[\s,.!?]|$)/i,
    tip: "Nutze einen Infinitiv mit zu: Es ist wichtig, … zu …",
  },
  {
    id: "nominalisierung",
    label: "Nomen auf -ung/-heit/-keit",
    re: /\b\w+(ung|heit|keit|ion|ität)(en)?\b/i,
    tip: "Nominalisiere einen Gedanken: statt „weil sie umgezogen ist“ → „wegen ihres Umzugs“.",
  },
];

export interface WritingAnalysis {
  words: number;
  sentences: number;
  avgSentenceLength: number;
  subordinators: string[];
  connectors: string[];
  basicConnectors: string[];
  structures: StructureId[];
  nominalisations: number;
  redemittel: string[];
  /** Share of distinct words (lexical variety). */
  typeTokenRatio: number;
  /** Content points (task.points) the text seems to address. */
  pointsCovered: string[];
  pointsMissing: string[];
  greeting: boolean;
  closing: boolean;
  opinion: boolean;
  example: boolean;
  contrast: boolean;
  paragraphs: number;
}

export interface WritingOptions {
  redemittel?: string[] | undefined;
  points?: string[] | undefined;
}

const has = (lower: string, w: string) => new RegExp(`[\\s,;:(]${w.replace(/ /g, "\\s+")}[\\s,.;:!?)]`).test(lower);

/** Words of a content point that signal it was addressed (content words, at least four letters). */
function pointKeys(point: string): string[] {
  return (point.toLowerCase().match(WORD_RE) ?? [])
    .filter((w) => w.length >= 4 && !isClosedClass(w))
    .map((w) => fold(w).slice(0, 5));
}

export function analyseWriting(text: string, opts: WritingOptions = {}): WritingAnalysis {
  const lower = ` ${text.toLowerCase().replace(/[„“"‚‘»«]/g, " ")} `;
  const words = wordCount(text);
  const sentenceList = text.split(/[.!?]+(?:\s|$)/).filter((s) => wordCount(s) > 0);
  const tokens = text.toLowerCase().match(/[a-zäöüß]+/g) ?? [];
  const stems = new Set(tokens.map((w) => fold(w).slice(0, 5)));
  const structures = STRUCTURES.filter((s) => s.re.test(text)).map((s) => s.id);
  const redemittel = (opts.redemittel ?? []).filter((r) => {
    const key = normaliseAnswer(r)
      .toLowerCase()
      .replace(/…|\.\.\./g, " ")
      .replace(/[.,:!?]/g, " ")
      .trim()
      .split(/\s+/)
      .slice(0, 4)
      .join(" ");
    return (
      key.length > 6 &&
      lower
        .replace(/[.,:!?]/g, " ")
        .replace(/\s+/g, " ")
        .includes(key)
    );
  });
  const points = opts.points ?? [];
  const covered = points.filter((p) => {
    const keys = pointKeys(p);
    return keys.length > 0 && keys.some((k) => stems.has(k));
  });
  return {
    words,
    sentences: sentenceList.length,
    avgSentenceLength: sentenceList.length ? words / sentenceList.length : 0,
    subordinators: SUBORDINATING.filter((w) => has(lower, w)),
    connectors: CONNECTORS.filter((w) => has(lower, w)),
    basicConnectors: BASIC_CONNECTORS.filter((w) => has(lower, w)),
    structures,
    nominalisations: (text.match(/\b\w+(ung|heit|keit|ion|ität)(en)?\b/gi) ?? []).length,
    redemittel,
    typeTokenRatio: words ? new Set(tokens).size / words : 0,
    pointsCovered: covered,
    pointsMissing: points.filter((p) => !covered.includes(p)),
    greeting: /^\s*(hallo|hi|liebe|lieber|sehr geehrte|guten (tag|morgen|abend))\b/i.test(text),
    closing:
      /(viele|liebe|herzliche|beste|freundliche) grüße|bis bald|bis dann|mit freundlichen grüßen|tschüss|dein[e]?\s+\w+\s*$|euer|eure/i.test(
        text,
      ),
    opinion:
      /meiner (meinung|ansicht) nach|ich (finde|denke|glaube|meine|bin der (meinung|ansicht))|aus meiner sicht/i.test(
        text,
      ),
    example: /zum beispiel|beispielsweise|z\.\s?b\.|etwa wenn|so zum beispiel/i.test(text),
    contrast: /einerseits|andererseits|im gegensatz|dagegen|vorteil|nachteil|jedoch|allerdings/i.test(text),
    paragraphs: text.split(/\n\s*\n/).filter((p) => wordCount(p) > 0).length,
  };
}

/** Typical words per text and sentence length per level (CLAUDE.md level fit; sentence length rough guide). */
const LEVEL_SENTENCE: Record<Level, number> = { A1: 5, A2: 7, B1: 9, B2: 11, C1: 13, C2: 14 };

export const RUBRIC_MIN_WORDS: Record<RubricId, number> = {
  "short-answer": 5,
  "message-a1": 30,
  "message-a2": 40,
  "letter-b1": 80,
  "forum-b2": 150,
  "essay-b2": 200,
  "essay-c1": 250,
  "chat-turn": 3,
  "speaking-monolog": 60,
};

/** Concrete German tips, at most four (legacy localFeedbackHTML, extended per level). */
export function writingTips(a: WritingAnalysis, level: Level, minWords: number): string[] {
  const tips: string[] = [];
  if (minWords && a.words < minWords) {
    tips.push(
      `Dein Text hat ${a.words} Wörter. Für die Aufgabe brauchst du etwa ${minWords}. Ergänze ein Beispiel oder eine Begründung.`,
    );
  }
  if (a.pointsMissing.length) tips.push(`Geh noch auf diesen Punkt ein: ${a.pointsMissing[0]}.`);
  const target = LEVEL_SENTENCE[level];
  if (a.avgSentenceLength && a.avgSentenceLength < target && level !== "A1") {
    tips.push(
      `Deine Sätze sind recht kurz (Schnitt ${a.avgSentenceLength.toFixed(0)} Wörter). Verbinde zwei Gedanken mit einem Nebensatz.`,
    );
  }
  if (level === "A1" || level === "A2") {
    if (a.basicConnectors.length + a.subordinators.length < 2)
      tips.push("Verbinde deine Sätze mit und, aber, dann oder weil.");
  } else {
    if (a.subordinators.length < 2) tips.push("Nutze mehr Nebensätze. Probier: obwohl, während, sodass, indem.");
    if (a.connectors.length < 2)
      tips.push("Verbinde deine Gedanken mit Konnektoren wie außerdem, allerdings, deshalb, trotzdem.");
    const missing = STRUCTURES.filter((s) => !a.structures.includes(s.id));
    const pick = missing[(a.words + a.sentences) % Math.max(missing.length, 1)];
    if (pick && (level === "B2" || level === "C1" || level === "C2")) tips.push(pick.tip);
  }
  return tips.slice(0, 4);
}

type Check = (a: WritingAnalysis, minWords: number) => [number, string];
interface Criterion {
  criterion: string;
  max: number;
  /** Automatic part; undefined = self-assessment only. */
  check?: Check;
  self: string;
}

const lengthCheck: Check = (a, min) => [
  a.words >= min ? 2 : a.words >= min * 0.7 ? 1 : 0,
  `${a.words} von etwa ${min} Wörtern`,
];
const pointsCheck: Check = (a) => {
  const total = a.pointsCovered.length + a.pointsMissing.length;
  if (!total) return [0, "Prüfe selbst, ob du alle Punkte behandelt hast."];
  return [Math.round((2 * a.pointsCovered.length) / total), `${a.pointsCovered.length} von ${total} Punkten erkannt`];
};
const linkCheck =
  (need: number): Check =>
  (a) => {
    const n = a.subordinators.length + a.connectors.length + a.basicConnectors.length;
    return [
      n >= need ? 2 : n > 0 ? 1 : 0,
      `${n} Verbindungen (${[...a.subordinators, ...a.connectors, ...a.basicConnectors].slice(0, 4).join(", ") || "keine"})`,
    ];
  };
const structureCheck =
  (need: number): Check =>
  (a) => {
    const n = a.structures.length + (a.subordinators.length ? 1 : 0);
    return [
      n >= need ? 2 : n > 0 ? 1 : 0,
      a.structures.length ? `erkannt: ${a.structures.join(", ")}` : "kaum komplexe Strukturen",
    ];
  };
const formCheck: Check = (a) => [
  (a.greeting ? 1 : 0) + (a.closing ? 1 : 0),
  `Anrede ${a.greeting ? "ja" : "fehlt"}, Gruß ${a.closing ? "ja" : "fehlt"}`,
];
const opinionCheck: Check = (a) => [
  (a.opinion ? 1 : 0) + (a.example ? 1 : 0),
  `Meinung ${a.opinion ? "ja" : "fehlt"}, Beispiel ${a.example ? "ja" : "fehlt"}`,
];
const argumentCheck: Check = (a) => [
  (a.contrast ? 1 : 0) + (a.paragraphs >= 3 || a.sentences >= 8 ? 1 : 0),
  `Abwägung ${a.contrast ? "ja" : "fehlt"}, Gliederung ${a.paragraphs} Absätze`,
];
const nominalCheck: Check = (a) => [
  a.nominalisations >= 4 ? 2 : a.nominalisations >= 2 ? 1 : 0,
  `${a.nominalisations} Nominalisierungen`,
];

const SELF_LANG = "Schätze selbst ein: Sind deine Sätze verständlich und weitgehend korrekt?";
const SELF_WORDS = "Schätze selbst ein: Nutzt du passende, abwechslungsreiche Wörter?";

/** Rubric checklist per RubricId: automatic checks where measurable, self-assessment otherwise. */
export const RUBRICS: Record<RubricId, Criterion[]> = {
  "short-answer": [
    { criterion: "Frage beantwortet", max: 2, check: pointsCheck, self: "Beantwortet dein Text die Frage?" },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Ein bis drei vollständige Sätze." },
    { criterion: "Sprache", max: 2, self: SELF_LANG },
  ],
  "message-a1": [
    { criterion: "Alle Punkte", max: 2, check: pointsCheck, self: "Hast du alle Punkte der Aufgabe behandelt?" },
    { criterion: "Anrede und Gruß", max: 2, check: formCheck, self: "Beginnst und endest du wie in einer Nachricht?" },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Ist der Text lang genug?" },
    { criterion: "Verständlichkeit", max: 2, self: SELF_LANG },
  ],
  "message-a2": [
    { criterion: "Alle Punkte", max: 2, check: pointsCheck, self: "Hast du alle Punkte der Aufgabe behandelt?" },
    { criterion: "Anrede und Gruß", max: 2, check: formCheck, self: "Beginnst und endest du wie in einer Nachricht?" },
    {
      criterion: "Verbindungen",
      max: 2,
      check: linkCheck(2),
      self: "Verbindest du deine Sätze (und, aber, weil, dann)?",
    },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Ist der Text lang genug?" },
    { criterion: "Sprache", max: 2, self: SELF_LANG },
  ],
  "letter-b1": [
    { criterion: "Aufgabe erfüllt", max: 2, check: pointsCheck, self: "Gehst du auf alle Leitpunkte ein?" },
    {
      criterion: "Textaufbau",
      max: 2,
      check: formCheck,
      self: "Anrede, Einleitung, Schluss und Gruß passen zur Situation?",
    },
    { criterion: "Zusammenhang", max: 2, check: linkCheck(3), self: "Sind die Gedanken mit Konnektoren verbunden?" },
    { criterion: "Strukturen", max: 2, check: structureCheck(1), self: "Nutzt du auch Nebensätze?" },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Ist der Text lang genug?" },
    { criterion: "Wortschatz", max: 2, self: SELF_WORDS },
    { criterion: "Sprache", max: 2, self: SELF_LANG },
  ],
  "forum-b2": [
    {
      criterion: "Meinung und Beispiel",
      max: 2,
      check: opinionCheck,
      self: "Sagst du deine Meinung, begründest sie und gibst ein Beispiel?",
    },
    { criterion: "Aufgabe erfüllt", max: 2, check: pointsCheck, self: "Gehst du auf alle Punkte ein?" },
    { criterion: "Zusammenhang", max: 2, check: linkCheck(4), self: "Sind die Gedanken logisch verbunden?" },
    { criterion: "Strukturen", max: 2, check: structureCheck(2), self: "Nutzt du verschiedene Satzstrukturen?" },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Ist der Text lang genug?" },
    { criterion: "Wortschatz", max: 2, self: SELF_WORDS },
    { criterion: "Sprache", max: 2, self: SELF_LANG },
  ],
  "essay-b2": [
    {
      criterion: "Argumente abgewogen",
      max: 2,
      check: argumentCheck,
      self: "Stellst du Vor- und Nachteile dar und ziehst ein Fazit?",
    },
    { criterion: "Meinung und Beispiel", max: 2, check: opinionCheck, self: "Ist deine Position klar und begründet?" },
    {
      criterion: "Zusammenhang",
      max: 2,
      check: linkCheck(5),
      self: "Sind Einleitung, Hauptteil und Schluss verbunden?",
    },
    {
      criterion: "Strukturen",
      max: 2,
      check: structureCheck(3),
      self: "Nutzt du Passiv, Konjunktiv II, Relativsätze?",
    },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Ist der Text lang genug?" },
    { criterion: "Wortschatz", max: 2, self: SELF_WORDS },
    { criterion: "Sprache", max: 2, self: SELF_LANG },
  ],
  "essay-c1": [
    {
      criterion: "Argumente abgewogen",
      max: 2,
      check: argumentCheck,
      self: "Wägst du differenziert ab und ziehst ein begründetes Fazit?",
    },
    { criterion: "Zusammenhang", max: 2, check: linkCheck(6), self: "Ist der Text klar gegliedert und flüssig?" },
    {
      criterion: "Strukturvielfalt",
      max: 2,
      check: structureCheck(4),
      self: "Nutzt du viele verschiedene Strukturen?",
    },
    { criterion: "Nominalstil", max: 2, check: nominalCheck, self: "Nutzt du, wo es passt, Nominalisierungen?" },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Ist der Text lang genug?" },
    { criterion: "Register", max: 2, self: "Schätze selbst ein: Passt der Stil zu einem formellen Text?" },
    { criterion: "Sprache", max: 2, self: SELF_LANG },
  ],
  "chat-turn": [
    { criterion: "Reaktion passt", max: 2, self: "Reagierst du passend auf dein Gegenüber?" },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Mindestens ein ganzer Satz." },
  ],
  "speaking-monolog": [
    { criterion: "Inhalt und Aufbau", max: 2, check: pointsCheck, self: "Ist dein Beitrag klar aufgebaut?" },
    { criterion: "Verbindungen", max: 2, check: linkCheck(3), self: "Verbindest du deine Gedanken?" },
    { criterion: "Umfang", max: 2, check: lengthCheck, self: "Ist der Beitrag lang genug?" },
    { criterion: "Sprache", max: 2, self: SELF_LANG },
  ],
};

export function rubricChecklist(
  id: RubricId,
  a: WritingAnalysis,
  minWords: number,
): NonNullable<GradeResult["rubric"]> {
  return RUBRICS[id].map((c) => {
    if (!c.check) return { criterion: c.criterion, score: 0, max: c.max, comment: c.self };
    const [score, info] = c.check(a, minWords);
    return { criterion: c.criterion, score: Math.min(c.max, score), max: c.max, comment: `${info}. ${c.self}` };
  });
}

/** Grades an open task without AI: analysis, tips and rubric checklist for self-assessment. */
export function analyseOpen(
  task: Extract<GradeTask, { type: "open" }>,
  answer: string,
  redemittel?: string[],
): GradeResult {
  const a = analyseWriting(answer, { points: task.points, redemittel });
  const minWords = RUBRIC_MIN_WORDS[task.rubricId];
  const rubric = rubricChecklist(task.rubricId, a, minWords);
  const auto = rubric.filter((_, i) => RUBRICS[task.rubricId][i]?.check);
  const max = auto.reduce((s, r) => s + r.max, 0);
  const got = auto.reduce((s, r) => s + r.score, 0);
  const tips = writingTips(a, task.level, minWords);
  const intro = `${a.words} Wörter, ${a.sentences} Sätze. Ohne KI wird der Inhalt nicht bewertet: Geh die Checkliste durch und vergleiche mit der Musterlösung.`;
  return {
    verdict: "partial",
    score: max ? Math.round((100 * got) / max) / 100 : 0.5,
    layer: "rules",
    errors: [],
    explanation: tips.length ? `${intro} ${tips.join(" ")}` : `${intro} Sehr abwechslungsreich formuliert.`,
    rubric,
    confidence: 0.3,
    srsRating: 2,
  };
}
