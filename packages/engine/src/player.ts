// Pure helpers for the exercise player (WS-02 task 2.5): how an exercise is shown and checked in each presentation.
// Ported from the legacy views (legacy/src/js/40-generic.js `renderItem`, `solHTML`; 42-adapt.js `renderAdaptive`,
// `wordDiff`; 30-kasus-engine.js tap/type/spot/case modes). The app renders the parts; nothing here touches the DOM.
//
// Grading goes through @dt/grader: `gradeTaskFor` builds the contract `GradeTask` (plus the optional CCR-030 fields
// `context`, `pre`, `post`), `finalVerdict` applies the player's rules on top of the grader's result.

import type { KasusPhraseData, KasusRole } from "@dt/content";
import { answerText, rewriteView } from "@dt/content/exercise";
import type { Exercise, GradeResult, GradeTask, PresentationMode, Rng } from "@dt/core";

/** A piece of text; `hl` marks what matters (the answer, an ending), shown with the highlighter. */
export interface Segment {
  text: string;
  hl?: true | undefined;
}

const GAP = "___";

/** Options in display order: the generators deliver them answer-first, so the view shuffles them (legacy did too). */
export function displayOptions(ex: Exercise, rng: Rng): string[] {
  if (ex.kind === "choice") return rng.shuffle([...ex.options]);
  if (ex.kind === "gap" && ex.options) return rng.shuffle([...ex.options]);
  return [];
}

/** The answer a choose presentation expects (legacy `it.a`; gap parts joined by " … "). */
export const expectedAnswer = (ex: Exercise): string => answerText(ex) ?? "";

/** The sentence of a choice or gap exercise split at its gaps: text, gap, text, … (`null` = a gap). */
export function sentenceParts(sentence: string): (string | null)[] {
  const out: (string | null)[] = [];
  sentence.split(GAP).forEach((part, i) => {
    if (i > 0) out.push(null);
    if (part) out.push(part);
  });
  return out;
}

const capitalise = (s: string): string => s.replace(/^([a-zäöüß])/, (_m, c: string) => c.toUpperCase());

/** Legacy `fillGap`: the sentence with the answer parts in its gaps, highlighted; leftover gaps removed. */
export function fillGap(sentence: string, answer: string): Segment[] {
  if (answer === "–") return [{ text: sentence.replace(/___ ?/, "") }];
  const parts = answer.split(" … ");
  const out: Segment[] = [];
  let rest = sentence;
  for (const part of parts) {
    const i = rest.indexOf(GAP);
    if (i < 0) break;
    if (i > 0) out.push({ text: rest.slice(0, i) });
    out.push({ text: part, hl: true });
    rest = rest.slice(i + GAP.length);
  }
  rest = rest.replace(/ ?___/g, "");
  if (rest) out.push({ text: rest });
  const first = out[0];
  if (first) out[0] = { ...first, text: capitalise(first.text) };
  return out;
}

/** Legacy `solHTML`: what the feedback shows as the solution. */
export function solutionSegments(ex: Exercise): Segment[] {
  switch (ex.kind) {
    case "tiles": {
      const out: Segment[] = [];
      if (ex.pre) out.push({ text: `${ex.pre} ` });
      out.push({ text: ex.tiles.join(" "), hl: true });
      if (ex.post) out.push({ text: ex.post });
      return out;
    }
    case "choice":
    case "gap": {
      const a = expectedAnswer(ex);
      // a sentence without a gap is the question ("Was bedeutet …?"), not the frame of the answer: show the answer
      // (legacy filled nothing in and repeated the question)
      if (ex.tags?.includes("full") || !ex.sentence?.includes(GAP)) return [{ text: a, hl: true }];
      return fillGap(ex.sentence, a);
    }
    case "rewrite":
      return [{ text: ex.models[0] ?? "", hl: true }];
    case "kasus":
      return kasusSolution(ex.phrase as unknown as KasusPhraseData);
    default:
      return [];
  }
}

/** Plain text of segments. */
export const segmentsText = (s: readonly Segment[]): string => s.map((x) => x.text).join("");

/** Legacy typing help: the base form when known, otherwise the first letters of each word ("C-Test"). */
export function typeHint(ex: Exercise): { text: string; soft: boolean } {
  if (ex.lemmaHint) return { text: ex.lemmaHint, soft: false };
  const voc = ex.tags?.includes("voc") ?? false;
  const a = expectedAnswer(ex);
  const shown = a
    .split(" … ")
    .map((p) =>
      p
        .split(" ")
        .map((w) => (w.length <= 2 || (voc && /^(der|die|das)$/.test(w)) ? w : `${w.slice(0, 1)}…`))
        .join(" "),
    )
    .join(" … ");
  return { text: `Beginnt mit: ${shown}`, soft: true };
}

/** Two gaps typed in one field (legacy note "Zwei Lücken: …"). */
export const hasTwoParts = (ex: Exercise): boolean => / … /.test(expectedAnswer(ex));

/** Every combination of the accepted forms per gap, joined with spaces (one field for all gaps, as in legacy). */
export function typedVariants(ex: Exercise, max = 64): string[] {
  if (ex.kind === "gap") {
    let combos: string[] = [""];
    for (const forms of ex.answers) {
      const next: string[] = [];
      for (const c of combos) for (const f of forms) if (next.length < max) next.push(c ? `${c} ${f}` : f);
      combos = next;
    }
    return combos.filter(Boolean);
  }
  if (ex.kind === "choice") return [ex.answer.replace(/ … /g, " ")];
  return [];
}

/** The rewrite form of a full-sentence item for the write presentation (CCR-020), or of a `rewrite` exercise. */
export function writeTask(ex: Exercise): { original: string; instruction: string; models: string[] } | null {
  if (ex.kind === "rewrite") return { original: ex.original, instruction: ex.instruction, models: ex.models };
  return rewriteView(ex);
}

/** Task fields beyond the v1 contract that @dt/grader reads (CCR-030). */
type GradeTaskExtras = { context?: string; pre?: string; post?: string };

/** The grader task for an exercise in a presentation, or null when the answer is self-assessed (Laut-Modus). */
export function gradeTaskFor(ex: Exercise, presentation: PresentationMode): (GradeTask & GradeTaskExtras) | null {
  const exerciseId = ex.id;
  const context = "sentence" in ex && ex.sentence?.includes(GAP) ? { context: ex.sentence } : {};
  switch (presentation) {
    case "speak-aloud":
      return null;
    case "tiles":
      if (ex.kind !== "tiles") return null;
      return {
        type: "tiles",
        exerciseId,
        accepted: [ex.tiles, ...(ex.alternatives ?? [])],
        ...(ex.pre ? { pre: ex.pre } : {}),
        ...(ex.post ? { post: ex.post } : {}),
      };
    case "write": {
      const w = writeTask(ex);
      if (!w) return null;
      return { type: "rewrite", exerciseId, source: w.original, instruction: w.instruction, models: w.models };
    }
    case "type":
      if (ex.kind === "kasus") {
        const p = ex.phrase as unknown as KasusPhraseData;
        return { type: "exact", exerciseId, accepted: kasusAccepted(p), context: p.sentence };
      }
      return {
        type: "exact",
        exerciseId,
        accepted: typedVariants(ex),
        ...(ex.lemmaHint ? { lemmaHint: ex.lemmaHint } : {}),
        ...(ex.tags?.includes("voc") ? { voc: true } : {}),
        ...context,
      };
    case "choose":
      if (ex.kind === "kasus") {
        const p = ex.phrase as unknown as KasusPhraseData;
        return { type: "exact", exerciseId, accepted: [p.caseName] };
      }
      return { type: "exact", exerciseId, accepted: [expectedAnswer(ex)], ...context };
  }
}

/**
 * The player's verdict on top of the grader's (both honest, never more generous than the legacy app):
 * - choose: picking any option but the answer is wrong, even when the grader calls the distractor "almost right";
 * - tiles: exact order or a listed alternative only (legacy `tilesOK`), so "partial" counts as wrong;
 * - type and write keep the grader's verdict (the view asks "Nur vertippt?" for partial, legacy's typo check).
 */
export function finalVerdict(presentation: PresentationMode, result: GradeResult, exact?: boolean): GradeResult {
  const wrong = (): GradeResult => ({
    ...result,
    verdict: "wrong",
    score: Math.min(result.score, 0.45),
    srsRating: 1,
  });
  if (presentation === "choose") {
    if (exact === false) return wrong();
    if (exact === true && result.verdict !== "correct") return { ...result, verdict: "correct", score: 1 };
    return result;
  }
  if (presentation === "tiles" && result.verdict === "partial") return wrong();
  return result;
}

/** Legacy `wordDiff`: the learner's words, marking those that do not occur in the model answer. */
export function wordDiff(mine: string, model: string): { word: string; inModel: boolean }[] {
  const norm = (w: string) =>
    w
      .replace(/[„“"‚‘'«»]/g, "")
      .replace(/[.,!?;:]+$/g, "")
      .toLowerCase();
  const modelWords = new Set(model.split(/\s+/).map(norm));
  return mine
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({ word, inModel: modelWords.has(norm(word)) }));
}

// ---------- Kasus modes ----------

/** The model phrase with endings highlighted, capitalised when it starts the sentence. */
export function kasusPhraseSegments(p: KasusPhraseData, index = 0): Segment[] {
  const words = p.words[index] ?? p.words[0] ?? [];
  const out: Segment[] = [];
  words.forEach((parts, wi) => {
    if (wi > 0) out.push({ text: " " });
    for (const part of parts) out.push(part.h ? { text: part.t, hl: true } : { text: part.t });
  });
  if (p.leading) {
    const first = out.find((s) => s.text.trim());
    if (first) first.text = capitalise(first.text);
  }
  return out.filter((s) => s.text !== "");
}

/** The sentence with the model phrase (legacy `solution`). */
export function kasusSolution(p: KasusPhraseData): Segment[] {
  const i = p.sentence.indexOf(GAP);
  if (i < 0) return [{ text: p.solution }];
  const before = p.sentence.slice(0, i);
  const after = p.sentence.slice(i + GAP.length);
  return [...(before ? [{ text: before }] : []), ...kasusPhraseSegments(p), ...(after ? [{ text: after }] : [])];
}

/** Accepted typed phrases: as listed, plus the capitalised form when the phrase starts the sentence. */
export function kasusAccepted(p: KasusPhraseData): string[] {
  return p.leading ? [...p.answers, ...p.answers.map(capitalise)] : [...p.answers];
}

/** Tap mode: the phrase built from the chosen endings (`null` = not chosen yet, shown as "▢"). */
export function kasusTapWords(p: KasusPhraseData, choices: readonly (string | null)[]): Segment[][] {
  return p.slots.map((s, i) => {
    let stem = s.fixed ?? s.stem ?? "";
    if (i === 0 && p.leading) stem = capitalise(stem);
    if (s.fixed) return [{ text: stem }];
    const ch = choices[i] ?? null;
    if (ch === null) return [{ text: stem }, { text: "▢" }];
    return ch === "–" ? [{ text: stem }] : [{ text: stem }, { text: ch, hl: true }];
  });
}

/** Tap mode: the assembled phrase as text, once every slot has an ending. */
export function kasusTapAnswer(p: KasusPhraseData, choices: readonly (string | null)[]): string | null {
  if (p.slots.some((s, i) => !s.fixed && (choices[i] ?? null) === null)) return null;
  return kasusTapWords(p, choices)
    .map((w) => w.map((s) => s.text).join(""))
    .join(" ");
}

/** Tap mode: the roles whose ending is wrong (legacy `tapCheck`). */
export function kasusTapWrong(p: KasusPhraseData, choices: readonly (string | null)[]): KasusRole[] {
  const wrong = new Set<KasusRole>();
  p.slots.forEach((s, i) => {
    if (s.fixed || !s.role) return;
    const ch = choices[i] ?? null;
    if (ch === null || !(s.ans ?? []).includes(ch)) wrong.add(s.role);
  });
  return [...wrong];
}

const kasusNorm = (s: string) =>
  s
    .trim()
    .replace(/[.,!?;:]+$/, "")
    .replace(/\s+/g, " ")
    .toLowerCase();

/** Kasus typing (legacy `typeCheck`): right when it matches an accepted phrase (case and end punctuation ignored). */
export const kasusTypedOk = (p: KasusPhraseData, raw: string): boolean =>
  p.answers.some((a) => kasusNorm(a) === kasusNorm(raw));

/** Kasus typing: which words are wrong, when the learner typed as many words as the phrase has. */
export function kasusTypedWrong(p: KasusPhraseData, raw: string): KasusRole[] {
  if (kasusTypedOk(p, raw)) return [];
  const typed = raw.trim().split(/\s+/);
  const model = p.words[0] ?? [];
  if (typed.length !== model.length) return [];
  const wrong = new Set<KasusRole>();
  model.forEach((_w, i) => {
    const accepted = p.words.map((o) =>
      (o[i] ?? [])
        .map((x) => x.t)
        .join("")
        .toLowerCase(),
    );
    const mine = (typed[i] ?? "").toLowerCase().replace(/[.,!?]$/, "");
    if (!accepted.includes(mine)) wrong.add(p.roles[i] ?? "Nomen");
  });
  return [...wrong];
}

/** Spot mode: the words shown (one possibly replaced by a wrong form), capitalised when leading. */
export function kasusSpotWords(p: KasusPhraseData, spot: { alt: number; word: string | null }): string[] {
  return p.tokens.map((t, i) => {
    const w = i === spot.alt && spot.word !== null ? spot.word : t.w;
    return i === 0 && p.leading ? capitalise(w) : w;
  });
}

/** Spot mode: the learner's tap (word index, or -1 for "Alles richtig") as the grader answer and expected value. */
export const spotAnswer = (index: number): string => (index < 0 ? "Alles richtig" : `Wort ${index + 1}`);

const CASE_NAMES = { N: "Nominativ", A: "Akkusativ", D: "Dativ", G: "Genitiv" } as const;

/** The four cases in the order of the "Kasus?" mode (legacy `CN`). */
export const KASUS_CASES: readonly { id: "N" | "A" | "D" | "G"; name: string }[] = (["N", "A", "D", "G"] as const).map(
  (id) => ({ id, name: CASE_NAMES[id] }),
);

/** The sentence of a Kasus phrase with its gap (text, gap, text). */
export const kasusSentenceParts = (p: KasusPhraseData): (string | null)[] => sentenceParts(p.sentence);
