// Deterministic grader (layers L0–L3) implementing the `Grader` contract from @dt/core.
// exact, tiles, rewrite and dictation are graded without AI; open tasks get the writing analysis with a rubric
// checklist for self-assessment; chat-turn tasks are not graded without AI (guided mode instead).

import type { GradeError, GradeResult, GradeTask, Grader, HelperLang, Lexicon, PresentationMode } from "@dt/core";
import { type Comparison, compare } from "./compare.js";
import { normaliseAnswer, tokenize, words } from "./normalise.js";
import { refineWithLexicon } from "./rules/index.js";
import { renderHelper, renderMessage, tagInfo } from "./taxonomy.js";
import type { Finding, TaskInfo } from "./types.js";
import { confidenceOf, scoreOf, srsRating, verdictOf, verdictRank } from "./verdict.js";
import { analyseOpen } from "./writing/index.js";

export interface GraderOptions {
  /** Accept Swiss spelling (ss for ß). A learner setting; the call context can override it. */
  swissSpelling?: boolean | undefined;
  /** L3 lexicon rules (WS-12 lexicon). Without it the grader stops after L2. */
  lexicon?: Lexicon | undefined;
}

/** Call context: the contract's context plus optional fields requested in CCR-030. */
export type GradeContext = Parameters<Grader["grade"]>[2] & {
  swissSpelling?: boolean | undefined;
  durationMs?: number | undefined;
  mode?: PresentationMode | undefined;
};

/** Optional task fields read beyond the v1 contract (CCR-030). */
interface TaskExtras {
  context?: unknown;
  pre?: unknown;
  post?: unknown;
}

/** Maps spans of a result graded with fixed text around the answer back to the answer itself. */
function shiftSpans(res: GradeResult, answer: string, offset: number): GradeResult {
  const clamp = (n: number) => Math.max(0, Math.min(answer.length, n - offset));
  return {
    ...res,
    errors: res.errors.map((e) => {
      const start = clamp(e.start);
      const end = Math.max(start, clamp(e.end));
      return { ...e, start, end, text: answer.slice(start, end) };
    }),
  };
}

/** The deterministic grader; its context also accepts the optional fields of CCR-030. */
export interface DeterministicGrader extends Grader {
  grade(task: GradeTask, answer: string, ctx: GradeContext): Promise<GradeResult>;
}

export function createGrader(options: GraderOptions = {}): DeterministicGrader {
  return {
    grade: async (task: GradeTask, answer: string, ctx: GradeContext) => {
      const p = plan(task, answer, ctx, options);
      if ("done" in p) return p.done;
      let comps = compareAll(p);
      const lexicon = options.lexicon;
      if (lexicon) comps = await Promise.all(comps.map((c) => refineWithLexicon(c, p.answer, p.info, lexicon)));
      return p.post(finish(p.answer, comps, ctx));
    },
  };
}

const INSTRUCTION_START = /Beginne(?:\s+(?:den Satz|deine Antwort|die Antwort))?\s+mit\s+[„"“]([^“”"]+)[“”"]/i;

export function requiredStartOf(instruction: string): string[] | undefined {
  const m = INSTRUCTION_START.exec(instruction);
  if (!m) return undefined;
  const ws = words(tokenize((m[1] ?? "").replace(/…|\.\.\./g, " ")));
  return ws.length ? ws.map((t) => t.fold) : undefined;
}

function sourceStems(source: string): string[] {
  return words(tokenize(source))
    .map((t) => t.lower)
    .filter((w) => w.length >= 4)
    .map((w) => w.replace(/(e|st|t|en|n)$/, ""))
    .filter((w) => w.length >= 3);
}

function baseTask(mode: TaskInfo["mode"], ctx: GradeContext, options: GraderOptions): TaskInfo {
  return {
    mode,
    voc: false,
    swiss: ctx.swissSpelling ?? options.swissSpelling ?? false,
    target: "",
    sourceStems: [],
    gapMidSentence: false,
  };
}

interface Plan {
  answer: string;
  candidates: string[];
  info: TaskInfo;
  extra: Extra;
  post: (res: GradeResult) => GradeResult;
}

const same = (res: GradeResult) => res;

/** Decides how a task is graded: an immediate result, or candidates to compare with. */
function plan(
  task: GradeTask,
  answer: string,
  ctx: GradeContext,
  options: GraderOptions,
): Plan | { done: GradeResult } {
  switch (task.type) {
    case "exact": {
      const context = (task as GradeTask & TaskExtras).context;
      const info: TaskInfo = { ...baseTask("exact", ctx, options), lemmaHint: task.lemmaHint, voc: task.voc ?? false };
      return checkEmpty(
        {
          answer,
          candidates: task.accepted,
          info,
          extra: { context: typeof context === "string" ? context : undefined },
          post: same,
        },
        ctx,
      );
    }
    case "tiles": {
      const extras = task as GradeTask & TaskExtras;
      const pre = typeof extras.pre === "string" && extras.pre.trim() ? `${extras.pre.trim()} ` : "";
      const post = typeof extras.post === "string" && extras.post.trim() ? ` ${extras.post.trim()}` : "";
      if (words(tokenize(answer)).length === 0) return { done: taskError(answer, "empty", ctx) };
      return {
        answer: pre + answer + post,
        candidates: task.accepted.map((seq) => pre + seq.join(" ") + post),
        info: baseTask("tiles", ctx, options),
        extra: {},
        post: (res) => (pre || post ? shiftSpans(res, answer, pre.length) : res),
      };
    }
    case "rewrite": {
      const info: TaskInfo = {
        ...baseTask("rewrite", ctx, options),
        target: `${task.target ?? ""} ${task.instruction}`,
        sourceStems: sourceStems(task.source),
      };
      if (words(tokenize(answer)).length > 0 && unchanged(answer, task.source)) {
        return { done: taskError(answer, "unchanged", ctx, task.models[0]) };
      }
      return checkEmpty(
        {
          answer,
          candidates: task.models,
          info,
          extra: { requiredStart: requiredStartOf(task.instruction) },
          post: (res) => {
            if (res.verdict === "partial" || res.verdict === "wrong") {
              // model answers are never exhaustive: a different sentence may still be right
              if (res.errors.length > 2 || res.errors.some((e) => e.tag === "WORTWAHL" || e.tag === "SONSTIGES")) {
                res.confidence = Math.min(res.confidence, 0.55);
                res.explanation =
                  "Deine Lösung weicht von der Musterlösung ab. Andere Formulierungen können auch richtig sein: Vergleiche selbst.";
              }
            }
            return res;
          },
        },
        ctx,
      );
    }
    case "dictation":
      return checkEmpty(
        { answer, candidates: [task.transcript], info: baseTask("dictation", ctx, options), extra: {}, post: same },
        ctx,
      );
    case "open":
      if (words(tokenize(answer)).length === 0) return { done: taskError(answer, "empty", ctx) };
      return { done: analyseOpen(task, answer) };
    case "chat-turn":
      return { done: neutral(answer, ctx) };
  }
}

function checkEmpty(p: Plan, ctx: GradeContext): Plan | { done: GradeResult } {
  return words(tokenize(p.answer)).length === 0 ? { done: taskError(p.answer, "empty", ctx, p.candidates[0]) } : p;
}

/** Synchronous core of the grader (L0–L2, no lexicon). */
export function gradeSync(
  task: GradeTask,
  answer: string,
  ctx: GradeContext,
  options: GraderOptions = {},
): GradeResult {
  const p = plan(task, answer, ctx, options);
  if ("done" in p) return p.done;
  return p.post(finish(p.answer, compareAll(p), ctx));
}

/** The learner copied the source sentence (same words and the same sentence type). */
function unchanged(answer: string, source: string): boolean {
  const end = (s: string) => (/[?!]\s*[“"]?\s*$/.exec(s.trim())?.[0]?.trim().charAt(0) ?? ".") as string;
  return normaliseAnswer(answer).toLowerCase() === normaliseAnswer(source).toLowerCase() && end(answer) === end(source);
}

function neutral(answer: string, ctx: GradeContext): GradeResult {
  if (words(tokenize(answer)).length === 0) return taskError(answer, "empty", ctx);
  return {
    verdict: "partial",
    score: 0.5,
    layer: "rules",
    errors: [],
    explanation:
      "Ohne KI wird dieser Text nicht automatisch bewertet. Nutze die Checkliste und vergleiche mit der Musterlösung.",
    confidence: 0.3,
    srsRating: 2,
  };
}

function taskError(answer: string, variant: "empty" | "unchanged", ctx: GradeContext, corrected?: string): GradeResult {
  const finding: Finding = {
    tag: "INHALT",
    severity: "major",
    variant,
    params: {},
    start: 0,
    end: answer.length,
    confidence: 0.95,
    kind: "task",
    exp: [],
  };
  return {
    verdict: "wrong",
    score: 0,
    layer: "rules",
    errors: [toGradeError(finding, answer, ctx.helperLang)],
    corrected,
    confidence: 0.95,
    srsRating: 1,
  };
}

interface Extra {
  context?: string | undefined;
  requiredStart?: string[] | undefined;
}

function compareAll(p: Plan): Comparison[] {
  const out: Comparison[] = [];
  for (const cand of p.candidates) {
    const fast = p.info.mode !== "dictation" && normaliseAnswer(p.answer) === normaliseAnswer(cand);
    const c: Comparison = fast
      ? {
          candidate: cand,
          findings: [],
          notes: [],
          noteConfidence: 1,
          matched: 1,
          total: 1,
          identical: p.answer.trim() === cand.trim(),
        }
      : compare(p.answer, cand, { task: p.info, context: p.extra.context, requiredStart: p.extra.requiredStart });
    out.push(c);
    if (fast) break;
  }
  return out;
}

function finish(answer: string, comps: Comparison[], ctx: GradeContext): GradeResult {
  let best: { c: Comparison; verdict: GradeResult["verdict"]; score: number } | null = null;
  for (const c of comps) {
    const verdict = verdictOf(c.findings, c.notes.length);
    const score = scoreOf(verdict, c.findings, c.matched, c.total);
    if (
      !best ||
      verdictRank(verdict) > verdictRank(best.verdict) ||
      (verdictRank(verdict) === verdictRank(best.verdict) &&
        (score > best.score + 1e-9 ||
          (Math.abs(score - best.score) < 1e-9 && c.findings.length < best.c.findings.length)))
    ) {
      best = { c, verdict, score };
    }
  }
  if (!best) return taskError(answer, "empty", ctx);
  const { c, verdict, score } = best;
  const expectedWords = words(tokenize(c.candidate)).length;
  return {
    verdict,
    score,
    layer: verdict === "correct" ? "exact" : "rules",
    errors: c.findings.map((f) => toGradeError(f, answer, ctx.helperLang)),
    corrected: verdict === "correct" || verdict === "acceptable" ? undefined : c.candidate,
    explanation: explanationOf(verdict, c),
    confidence: confidenceOf(verdict, c.findings, c.noteConfidence, c.identical),
    srsRating: srsRating(verdict, { durationMs: ctx.durationMs, mode: ctx.mode, expectedWords }),
  };
}

function explanationOf(verdict: GradeResult["verdict"], c: Comparison): string | undefined {
  if (verdict === "acceptable") {
    const n = c.notes[0] ?? "";
    if (n === "article") return `Richtig. Lern das Nomen immer mit Artikel: „${c.candidate}“.`;
    if (n === "object") return `Richtig. Vollständig: „${c.candidate}“.`;
    if (n.startsWith("order:")) return "Auch richtig: Du hast eine andere Wortstellung gewählt.";
    if (n === "contraction") return `Auch richtig. Meist sagt man: „${c.candidate}“.`;
    if (n === "number") return `Auch richtig. Als Wort: „${c.candidate}“.`;
    if (n === "variant") return "Auch richtig: Beide Schreibweisen sind erlaubt.";
    return `Auch richtig. Musterlösung: „${c.candidate}“.`;
  }
  if (verdict === "partial") return "Fast richtig. Achte auf die markierten Stellen.";
  return undefined;
}

export function toGradeError(f: Finding, answer: string, helperLang: HelperLang | undefined): GradeError {
  const info = tagInfo(f.tag);
  const err: GradeError = {
    start: f.start,
    end: f.end,
    text: answer.slice(f.start, f.end),
    tag: f.tag,
    severity: f.severity,
    message: renderMessage(f.tag, f.variant, f.params),
  };
  if (f.suggestion !== undefined) err.suggestion = f.suggestion;
  const helper = renderHelper(f.tag, f.variant, f.params, helperLang);
  if (helper !== undefined) err.helper = helper;
  if (info.refId !== undefined) err.refId = info.refId;
  return err;
}
