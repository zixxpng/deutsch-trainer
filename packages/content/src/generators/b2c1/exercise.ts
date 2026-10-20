// Raw legacy items → @dt/core `Exercise` (contracts v1), plus the presentation modes the legacy engine allowed for
// each item (`modesFor` in legacy/src/js/42-adapt.js). The modes go into `tags`, so nothing about how an item may be
// shown is lost; the adaptive engine (lane 2c) chooses among them.
//
// Mapping (task 2.3):
// - `t:"tl"` → `tiles`.
// - `t:"mc"` that may be typed and has a gap → `gap` (answers per gap, the options for the choose mode).
// - every other `t:"mc"` → `choice`. This includes the full-sentence items that legacy lets the learner write
//   (`mode:write`): v1 `rewrite` has no options, so it cannot carry the choose mode legacy starts them with
//   (CCR-020). `rewriteView` gives the rewrite form of such an item for the grader.
// - "Meine Fehler" → `gap` without options; Kasus phrases → `kasus` (phrase shape: CCR-021).
//
// Tags: `mode:<PresentationMode>` for every allowed presentation, `full` (the answer is a whole sentence: show it
// instead of filling the gap), `voc` (vocabulary: typing may leave out the article), `bank:<id>` (bank item, always
// tracked for spaced repetition). Options keep the legacy order (answer first, distractors shuffled); views shuffle
// them for display, as legacy `renderItem` did.

import { type Exercise, ExerciseSchema, type Level, type PresentationMode, type Skill, type SourceRef } from "@dt/core";
import { htmlToText } from "../../html.js";
import type { KasusPhraseData } from "./kasus.js";
import type { GapItem, McItem, RawItem, TilesItem } from "./types.js";

/** Source of all ported generator content: the owner's own material (same as lane 2a's legacy import). */
export const GENERATOR_SOURCE: SourceRef = { kind: "original", license: "proprietary-own" };

export interface ExerciseMeta {
  topicId: string;
  level: Level;
  skill: Skill;
  refId?: string | undefined;
}

export type LegacyMode = "mc" | "tl" | "type" | "write";

const wc = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;
const MEANING =
  /bedeutet|Bedeutung|Wie sicher|Kann man|Was meint|Welche Aussage|Wofür|Was stimmt|Warum|Wie wirkt|Wie reagier|Wann |Wer |Wo |Was macht|Was passiert|Was sagt|Was zeigt|Was empfiehlt|Was fordern|Was wenden|Was rät|Wie lange|Wie viele|Welche Folge|Welchen Vorteil|Welche Regel|drückt|Welche Funktion|Welcher Ton|Welche Haltung|richtig weiter|auch richtig|Umschreibung/;

/** Legacy `modesFor(it)`: which presentations the adaptive engine may choose for an item. */
export function legacyModes(it: RawItem): LegacyMode[] {
  if (it.t === "tl") return ["tl"];
  if (it.t === "gap") return ["type"];
  // the pronoun deck (legacy pronNew) is choose-only; modesFor never saw it
  if (!it.a || it.bank === "pron") return ["mc"];
  if (it.noType) return ["mc"];
  if (MEANING.test(it.q || "") || it.o.length < 4 || it.a === "–") return ["mc"];
  const gap = /___/.test(it.s || "");
  const a = it.a.replace(/ … /g, " ");
  const m: LegacyMode[] = ["mc"];
  if (gap && it.full && it.full === it.a) {
    m.push("write");
    return m;
  }
  if (it.voc) {
    if (wc(a) <= 4) m.push("type");
    return m;
  }
  if (gap && wc(a) <= 5) m.push("type");
  else if (!gap && it.full) {
    if (wc(a) <= 3) m.push("type");
    else m.push("write");
  }
  return m;
}

const PRESENTATION: Readonly<Record<LegacyMode, PresentationMode>> = {
  mc: "choose",
  tl: "tiles",
  type: "type",
  write: "write",
};

/** Presentation modes of an item, including "Laut-Modus" (legacy: tiles items and items with a sentence). */
export function presentationModes(it: RawItem): PresentationMode[] {
  const modes = legacyModes(it).map((m) => PRESENTATION[m]);
  const speakable = it.t === "tl" || (it.t === "mc" && !!it.s && it.bank !== "pron");
  if (speakable) modes.push("speak-aloud");
  return modes;
}

/** Legacy HTML in sentences and explanations → plain text ("<br>" becomes a line break, tags are dropped). */
export const legacyText = (html: string): string => htmlToText(html.replace(/<br\s*\/?>/gi, "\n"));

function tagsOf(it: RawItem): string[] {
  const tags = presentationModes(it).map((m) => `mode:${m}`);
  if (it.t === "mc" && it.full) tags.push("full");
  if (it.t === "mc" && it.voc) tags.push("voc");
  if (it.t !== "tl" && it.bank) tags.push(`bank:${it.bank}`);
  return tags;
}

/** Exercise id: "<level>.<topic>.<key>", e.g. "b2.konj2.k2b#3". */
export const exerciseId = (meta: ExerciseMeta, key: string): string =>
  `${meta.level.toLowerCase()}.${meta.topicId}.${key}`;

function baseOf(it: RawItem, meta: ExerciseMeta) {
  return {
    id: exerciseId(meta, it.k),
    key: it.k,
    topicId: meta.topicId,
    level: meta.level,
    skill: meta.skill,
    prompt: it.q,
    explanation: legacyText(it.ex),
    ...(meta.refId ? { refId: meta.refId } : {}),
    ...(it.t !== "tl" && it.h !== undefined ? { lemmaHint: it.h } : {}),
    tags: tagsOf(it),
    source: GENERATOR_SOURCE,
  };
}

function tilesExercise(it: TilesItem, meta: ExerciseMeta): Exercise {
  return {
    ...baseOf(it, meta),
    kind: "tiles",
    pre: it.pre,
    post: it.post,
    tiles: [...it.tiles],
    ...(it.decoy.length ? { decoys: [...it.decoy] } : {}),
    ...(it.alts?.length ? { alternatives: it.alts.map((a) => [...a]) } : {}),
  };
}

function gapExercise(it: GapItem, meta: ExerciseMeta): Exercise {
  return { ...baseOf(it, meta), kind: "gap", sentence: legacyText(it.s), answers: [[...it.answers]] };
}

function mcExercise(it: McItem, meta: ExerciseMeta): Exercise {
  const sentence = legacyText(it.s);
  if (legacyModes(it).includes("type") && /___/.test(sentence)) {
    return {
      ...baseOf(it, meta),
      kind: "gap",
      sentence,
      answers: it.a.split(" … ").map((part) => [part]),
      options: [...it.o],
    };
  }
  return {
    ...baseOf(it, meta),
    kind: "choice",
    ...(sentence ? { sentence } : {}),
    options: [...it.o],
    answer: it.a,
  };
}

export function toExercise(it: RawItem, meta: ExerciseMeta): Exercise {
  if (it.t === "tl") return tilesExercise(it, meta);
  if (it.t === "gap") return gapExercise(it, meta);
  return mcExercise(it, meta);
}

/** A Kasus phrase as an exercise (kind "kasus"; the phrase carries all mode data). */
export function kasusExercise(phrase: KasusPhraseData, key: string, meta: ExerciseMeta): Exercise {
  const lines = phrase.chain.map((s) => `${s.k}: ${s.v}`);
  if (phrase.spoken) lines.push(`Gesprochen meist: ${phrase.spoken}`);
  return {
    id: exerciseId(meta, key),
    key,
    topicId: meta.topicId,
    level: meta.level,
    skill: meta.skill,
    prompt: "Ergänze die Wortgruppe.",
    explanation: lines.join("\n"),
    ...(meta.refId ? { refId: meta.refId } : {}),
    source: GENERATOR_SOURCE,
    kind: "kasus",
    phrase: { ...phrase },
  };
}

/** Problems of a value against the @dt/core `ExerciseSchema` ("<path>: <message>"); [] when valid. */
export function exerciseSchemaProblems(value: unknown): string[] {
  const result = ExerciseSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
}

/** The answer of a choice or gap exercise as one string (legacy `a`: gap parts joined by " … "). */
export function answerText(ex: Exercise): string | null {
  if (ex.kind === "choice") return ex.answer;
  if (ex.kind === "gap") return ex.answers.map((forms) => forms[0] ?? "").join(" … ");
  return null;
}

/**
 * The rewrite form of a full-sentence choice item (tag `mode:write`), for the "write" presentation and the grader's
 * rewrite task: what v1 `rewrite` would hold if it could also carry the options (CCR-020).
 */
export function rewriteView(ex: Exercise): { original: string; instruction: string; models: string[] } | null {
  if (ex.kind !== "choice" || !ex.tags?.includes("mode:write")) return null;
  const m = /^Welche[rs]? (.+?) (?:ist|passt)(?: richtig)?\?$/.exec(ex.prompt);
  return {
    original: ex.sentence ?? "",
    instruction: m ? `Forme den Satz um: ${m[1]}.` : ex.prompt,
    models: [ex.answer],
  };
}
