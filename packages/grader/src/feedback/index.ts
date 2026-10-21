// View model for the feedback UI (WS-03 task 3.11): pure helpers that turn a GradeResult into what the feedback
// component renders. Highlight segments in learner-answer coordinates, a word-level diff to the corrected version,
// the rubric split into measured and self-assessed criteria, and the no-AI appeal ("Meine Antwort stimmt auch").

import type { ErrorTag, GradeError, GradeResult, GradeTask, Severity } from "@dt/core";
import { RUBRICS } from "../writing/index.js";

// ---------------------------------------------------------------------------------------------------------------
// Highlight segments

export interface TextSegment {
  kind: "text";
  start: number;
  end: number;
  text: string;
}

/** One highlighted stretch of the answer; overlapping findings share one mark. */
export interface MarkSegment {
  kind: "mark";
  start: number;
  end: number;
  /** Empty for a missing word or punctuation mark (an insertion point). */
  text: string;
  /** Indices into `result.errors`, in reading order. */
  errors: number[];
  /** `major` if any of its findings is major. */
  severity: Severity;
}

export type AnswerSegment = TextSegment | MarkSegment;

export interface AnswerHighlights {
  segments: AnswerSegment[];
  /** Finding numbers shown to the learner (1-based, reading order), by index into `result.errors`. */
  numbers: number[];
  /** Indices into `result.errors` in reading order. */
  order: number[];
}

const clampTo = (n: number, max: number) => Math.max(0, Math.min(max, Number.isFinite(n) ? Math.trunc(n) : 0));

/**
 * Splits the learner's answer into plain text and marks. Spans are clamped to the answer; findings whose spans
 * overlap (or that point at the same insertion point) are merged into one mark, so every character belongs to at
 * most one mark and the answer reads exactly as typed.
 */
export function answerHighlights(answer: string, errors: readonly GradeError[]): AnswerHighlights {
  const spans = errors.map((e, index) => {
    const start = clampTo(e.start, answer.length);
    const end = Math.max(start, clampTo(e.end, answer.length));
    return { index, start, end, severity: e.severity };
  });
  const order = [...spans].sort((a, b) => a.start - b.start || a.end - b.end || a.index - b.index);
  const numbers: number[] = new Array(errors.length).fill(0);
  order.forEach((s, i) => {
    numbers[s.index] = i + 1;
  });

  const groups: { start: number; end: number; errors: number[]; severity: Severity }[] = [];
  for (const s of order) {
    const last = groups[groups.length - 1];
    const overlaps =
      last !== undefined &&
      (s.start < last.end || (s.start === last.start && (s.end === s.start || last.end === last.start)));
    if (last && overlaps) {
      last.end = Math.max(last.end, s.end);
      last.errors.push(s.index);
      if (s.severity === "major") last.severity = "major";
    } else {
      groups.push({ start: s.start, end: s.end, errors: [s.index], severity: s.severity });
    }
  }

  const segments: AnswerSegment[] = [];
  let pos = 0;
  for (const g of groups) {
    if (g.start > pos) segments.push({ kind: "text", start: pos, end: g.start, text: answer.slice(pos, g.start) });
    segments.push({ kind: "mark", start: g.start, end: g.end, text: answer.slice(g.start, g.end), ...pick(g) });
    pos = Math.max(pos, g.end);
  }
  if (pos < answer.length) segments.push({ kind: "text", start: pos, end: answer.length, text: answer.slice(pos) });
  return { segments, numbers, order: order.map((s) => s.index) };
}

function pick(g: { errors: number[]; severity: Severity }): Pick<MarkSegment, "errors" | "severity"> {
  return { errors: g.errors, severity: g.severity };
}

// ---------------------------------------------------------------------------------------------------------------
// Word-level diff

export interface DiffToken {
  op: "equal" | "delete" | "insert";
  text: string;
  /** Whitespace before the token in its own string ("" before punctuation that follows a word). */
  space: string;
  /**
   * For an inserted word that replaces a similar deleted word ("kleine" → "kleinen"): the changed part of this
   * word as [start, end) offsets, so the UI can highlight just the ending.
   */
  changed?: [number, number] | undefined;
}

interface WordToken {
  text: string;
  key: string;
  space: string;
}

const DIFF_TOKEN_RE = /[\p{L}\p{M}\p{N}]+(?:['’ʼ\-‐‑][\p{L}\p{M}\p{N}]+)*|[^\s\p{L}\p{M}\p{N}]/gu;

function diffKey(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[„“”"«»]/g, '"')
    .replace(/[‚‘’ʼ]/g, "'")
    .replace(/[‐‑‒–—]/g, "-");
}

function diffTokens(s: string): WordToken[] {
  const out: WordToken[] = [];
  let pos = 0;
  for (const m of s.matchAll(DIFF_TOKEN_RE)) {
    const start = m.index ?? 0;
    out.push({ text: m[0], key: diffKey(m[0]), space: s.slice(pos, start).length > 0 ? " " : "" });
    pos = start + m[0].length;
  }
  return out;
}

/**
 * Word-level diff from the learner's answer to the corrected version (longest common subsequence over words and
 * punctuation). Deletions come before the insertions that replace them.
 */
export function wordDiff(from: string, to: string): DiffToken[] {
  const a = diffTokens(from);
  const b = diffTokens(to);
  const n = a.length;
  const m = b.length;
  // lcs[i][j] = LCS length of a[i..] and b[j..]
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    const row = lcs[i] as number[];
    const next = lcs[i + 1] as number[];
    for (let j = m - 1; j >= 0; j--) {
      row[j] = a[i]?.key === b[j]?.key ? (next[j + 1] ?? 0) + 1 : Math.max(next[j] ?? 0, row[j + 1] ?? 0);
    }
  }
  const ops: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    const ai = a[i];
    const bj = b[j];
    if (ai && bj && ai.key === bj.key) {
      ops.push({ op: "equal", text: bj.text, space: bj.space });
      i++;
      j++;
    } else if (ai && (!bj || (lcs[i + 1]?.[j] ?? 0) >= (lcs[i]?.[j + 1] ?? 0))) {
      ops.push({ op: "delete", text: ai.text, space: ai.space });
      i++;
    } else if (bj) {
      ops.push({ op: "insert", text: bj.text, space: bj.space });
      j++;
    }
  }
  return markChangedParts(reorder(ops));
}

/** Within each run of changes, deletions first, then insertions. */
function reorder(ops: DiffToken[]): DiffToken[] {
  const out: DiffToken[] = [];
  let run: DiffToken[] = [];
  const flush = () => {
    out.push(...run.filter((t) => t.op === "delete"), ...run.filter((t) => t.op === "insert"));
    run = [];
  };
  for (const t of ops) {
    if (t.op === "equal") {
      flush();
      out.push(t);
    } else run.push(t);
  }
  flush();
  // A word that replaces a deleted word is shown next to it, so it needs a space even where the corrected
  // version has none (at the start of the text).
  for (let k = 1; k < out.length; k++) {
    const t = out[k] as DiffToken;
    if (t.op === "insert" && out[k - 1]?.op === "delete" && t.space === "" && /^[\p{L}\p{N}]/u.test(t.text)) {
      t.space = " ";
    }
  }
  return out;
}

/** Pairs the i-th deleted and the i-th inserted word of a run and marks the changed part of similar words. */
function markChangedParts(ops: DiffToken[]): DiffToken[] {
  let k = 0;
  while (k < ops.length) {
    if (ops[k]?.op !== "delete") {
      k++;
      continue;
    }
    const dels: DiffToken[] = [];
    while (ops[k]?.op === "delete") dels.push(ops[k++] as DiffToken);
    const ins: DiffToken[] = [];
    while (ops[k]?.op === "insert") ins.push(ops[k++] as DiffToken);
    for (let p = 0; p < Math.min(dels.length, ins.length); p++) {
      const d = dels[p] as DiffToken;
      const t = ins[p] as DiffToken;
      const changed = changedPart(d.text, t.text);
      if (changed) t.changed = changed;
    }
  }
  return ops;
}

function changedPart(from: string, to: string): [number, number] | undefined {
  if (to.length < 3 || !/\p{L}/u.test(to)) return undefined;
  let pre = 0;
  while (pre < from.length && pre < to.length && from[pre] === to[pre]) pre++;
  let suf = 0;
  while (suf < from.length - pre && suf < to.length - pre && from[from.length - 1 - suf] === to[to.length - 1 - suf]) {
    suf++;
  }
  // Only similar words: they share at least half of the shorter word.
  if (pre + suf < Math.ceil(Math.min(from.length, to.length) / 2)) return undefined;
  const start = pre;
  const end = to.length - suf;
  // Nothing inserted (letters only removed): no part of the new word to highlight.
  return end > start ? [start, end] : undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Rubric

export interface RubricItemView {
  criterion: string;
  score: number;
  max: number;
  comment: string;
  /** Measured by the analysis (or an AI rubric score) vs. left to the learner's own judgement. */
  kind: "measured" | "self";
}

/**
 * The rubric with each criterion marked as measured or self-assessed. Without AI the writing analysis cannot judge
 * language and vocabulary; those criteria have score 0 and are the learner's to check (`RUBRICS` has no check).
 */
export function rubricView(result: GradeResult, task?: GradeTask): RubricItemView[] {
  const rubric = result.rubric ?? [];
  const defs = task?.type === "open" && result.layer !== "ai" ? RUBRICS[task.rubricId] : undefined;
  return rubric.map((r, i) => {
    const def = defs?.[i];
    const self = def !== undefined && def.criterion === r.criterion && def.check === undefined;
    return { ...r, kind: self ? "self" : "measured" };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Appeal without AI (task 3.9)

/** The learner says the answer is right too. Recorded by the caller as a LearningEvent. */
export interface AppealEvent {
  kind: "self-accept";
  exerciseId?: string | undefined;
  taskType: GradeTask["type"];
  answer: string;
  /** What the grader said. */
  original: { verdict: GradeResult["verdict"]; score: number; layer: GradeResult["layer"]; tags: ErrorTag[] };
  /** How it counts now: `acceptable`, flagged as the learner's own judgement. Fits `LearningEvent.outcome`. */
  outcome: { verdict: "acceptable"; score: number; errors: ErrorTag[] };
  srsRating: 3;
  /** For `LearningEvent.meta`: the learner model can leave self-accepted answers out of the error profile. */
  meta: { appeal: "self"; originalVerdict: GradeResult["verdict"]; originalScore: number };
}

/** Score of an `acceptable` answer (the grader's value). */
export const APPEAL_SCORE = 0.9;

/** Can the learner say "Meine Antwort stimmt auch"? Only for closed tasks the grader did not accept. */
export function canAppeal(result: GradeResult, task?: GradeTask): boolean {
  if (result.verdict === "correct" || result.verdict === "acceptable") return false;
  return task === undefined || (task.type !== "open" && task.type !== "chat-turn");
}

export function selfAppeal(result: GradeResult, answer: string, task?: GradeTask): AppealEvent {
  const exerciseId = task && "exerciseId" in task ? task.exerciseId : undefined;
  return {
    kind: "self-accept",
    exerciseId,
    taskType: task?.type ?? "exact",
    answer,
    original: {
      verdict: result.verdict,
      score: result.score,
      layer: result.layer,
      tags: [...new Set(result.errors.map((e) => e.tag))],
    },
    outcome: { verdict: "acceptable", score: APPEAL_SCORE, errors: [] },
    srsRating: 3,
    meta: { appeal: "self", originalVerdict: result.verdict, originalScore: result.score },
  };
}

/** The accepted answers or model answers of a task, for a report. */
export function expectedAnswers(task: GradeTask): string[] {
  switch (task.type) {
    case "exact":
      return task.accepted;
    case "tiles":
      return task.accepted.map((seq) => seq.join(" "));
    case "rewrite":
      return task.models;
    case "dictation":
      return [task.transcript];
    default:
      return [];
  }
}
