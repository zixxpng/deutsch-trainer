// Content QA rules (task 2.8): checks on generated exercises, one at a time and across the whole sample.
// Pure functions; run.ts generates the sample, report.ts writes the report.

import { answerText, exerciseSchemaProblems } from "@dt/content";
import type { Exercise, Level } from "@dt/core";

export type Severity = "severe" | "warning";

export type RuleId =
  | "schema"
  | "empty-prompt"
  | "missing-explanation"
  | "placeholder"
  | "empty-answer"
  | "answer-not-in-options"
  | "duplicate-options"
  | "too-few-options"
  | "options-indistinguishable"
  | "gap-count"
  | "tiles-empty"
  | "decoy-equals-tile"
  | "kasus-unsolvable-slot"
  | "kasus-solution-gap"
  | "quotes-unbalanced"
  | "level-length"
  | "key-conflict"
  | "duplicate-item"
  | "ambiguous-typed-answer";

export interface RuleInfo {
  title: string;
  /** Severity of a finding; "depends" rules decide per finding (see the rule). */
  severity: Severity | "depends";
  what: string;
}

export const RULES: Readonly<Record<RuleId, RuleInfo>> = {
  schema: {
    title: "Schema",
    severity: "severe",
    what: "The exercise does not validate against the @dt/core ExerciseSchema.",
  },
  "empty-prompt": { title: "Empty prompt", severity: "severe", what: "No instruction or question." },
  "missing-explanation": { title: "Missing explanation", severity: "severe", what: "The explanation is empty." },
  placeholder: {
    title: "Unfilled placeholder",
    severity: "severe",
    what: "Text contains undefined/NaN or an unfilled template slot ({X}, {R}, {c}, {a|b} …): a generator bug.",
  },
  "empty-answer": { title: "Empty answer", severity: "severe", what: "The answer (or one gap's answer) is empty." },
  "answer-not-in-options": {
    title: "Answer not among the options",
    severity: "severe",
    what: "In the choose mode the right answer cannot be picked.",
  },
  "duplicate-options": {
    title: "Options equal to each other",
    severity: "severe",
    what: "Two options are the same string.",
  },
  "too-few-options": { title: "Too few options", severity: "severe", what: "Fewer than two options to choose from." },
  "options-indistinguishable": {
    title: "Options equal after normalisation",
    severity: "depends",
    what: "Two options differ only in case, quotes or punctuation, which typed answers ignore (legacy normA). Severe when the answer is involved and the item can be typed; otherwise a warning.",
  },
  "gap-count": {
    title: "Gap count",
    severity: "severe",
    what: "A gap exercise has a different number of ___ than answer parts.",
  },
  "tiles-empty": {
    title: "Empty tiles",
    severity: "severe",
    what: "A tiles exercise without tiles or with an empty tile.",
  },
  "decoy-equals-tile": {
    title: "Decoy equals a tile",
    severity: "warning",
    what: "A decoy is the same word as a tile, so the learner sees it twice.",
  },
  "kasus-unsolvable-slot": {
    title: "Kasus slot cannot be solved",
    severity: "severe",
    what: "A tap-mode slot's answer is not among its ending choices.",
  },
  "kasus-solution-gap": {
    title: "Kasus solution with a gap",
    severity: "severe",
    what: "The solution still contains ___.",
  },
  "quotes-unbalanced": {
    title: "Unbalanced German quotes",
    severity: "warning",
    what: "A text has a different number of opening „ and closing “ quotes.",
  },
  "level-length": {
    title: "Sentence too long for the level",
    severity: "warning",
    what: "The longest sentence (gap filled) has more words than the level allows (B1 ≤ 20, B2 ≤ 25, C1 ≤ 32).",
  },
  "key-conflict": {
    title: "One key, different exercises",
    severity: "depends",
    what: "The same progress key stands for exercises with different content, so their progress is shared. Severe for bank items (a bank key names one row), a warning for generated items (legacy keys are coarse on purpose and must stay stable).",
  },
  "duplicate-item": {
    title: "Duplicate exercise",
    severity: "warning",
    what: "The same prompt, sentence and answer appear under different keys.",
  },
  "ambiguous-typed-answer": {
    title: "Ambiguous typed answer",
    severity: "warning",
    what: "The same gap (same prompt, sentence and hint) appears with different answers among items that can be typed: several answers fill the gap, but the typed check accepts only one per item.",
  },
};

export interface Issue {
  rule: RuleId;
  severity: Severity;
  topicId: string;
  /** Exercise key; for findings across items, the keys involved joined by " + ". */
  key: string;
  message: string;
  /** The text the finding is about. */
  example: string;
}

/** Legacy `normA`: what typed answers are compared on (quotes, final punctuation, spaces, case ignored). */
export const normA = (s: string): string =>
  s
    .replace(/[„“"‚‘'«»]/g, "")
    .replace(/[.,!?;:]+(\s|$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const WORD_LIMIT: Readonly<Record<Level, number>> = { A1: 12, A2: 16, B1: 20, B2: 25, C1: 32, C2: 40 };

const typeable = (ex: Exercise): boolean => !!ex.tags?.includes("mode:type");
const isBank = (ex: Exercise): boolean => !!ex.tags?.some((t) => t.startsWith("bank:"));

/** The sentence with the answer filled in (or the answer itself when it is a whole sentence). */
export function filledText(ex: Exercise): string {
  if (ex.kind === "gap") {
    let s = ex.sentence;
    for (const forms of ex.answers) s = s.replace("___", forms[0] ?? "");
    return s;
  }
  if (ex.kind === "choice") {
    if (ex.tags?.includes("full")) return ex.answer;
    const s = ex.sentence ?? "";
    return s.includes("___") ? s.replace("___", ex.answer === "–" ? "" : ex.answer) : s;
  }
  if (ex.kind === "tiles") return `${ex.pre} ${ex.tiles.join(" ")}${ex.post}`;
  if (ex.kind === "kasus") return String(ex.phrase.solution ?? "");
  return "";
}

/** All texts of an exercise, with the field they come from. */
export function texts(ex: Exercise): [string, string][] {
  const out: [string, string][] = [
    ["prompt", ex.prompt],
    ["explanation", ex.explanation],
  ];
  if (ex.lemmaHint) out.push(["lemmaHint", ex.lemmaHint]);
  if (ex.kind === "choice") {
    if (ex.sentence) out.push(["sentence", ex.sentence]);
    out.push(["answer", ex.answer], ...ex.options.map((o, i): [string, string] => [`options[${i}]`, o]));
  }
  if (ex.kind === "gap") {
    out.push(["sentence", ex.sentence], ...(ex.options ?? []).map((o, i): [string, string] => [`options[${i}]`, o]));
    ex.answers.forEach((forms, g) => forms.forEach((f, i) => out.push([`answers[${g}][${i}]`, f])));
  }
  if (ex.kind === "tiles")
    out.push(["pre", ex.pre], ["post", ex.post], ...ex.tiles.map((t, i): [string, string] => [`tiles[${i}]`, t]));
  if (ex.kind === "kasus") {
    out.push(
      ["phrase.sentence", String(ex.phrase.sentence ?? "")],
      ["phrase.solution", String(ex.phrase.solution ?? "")],
    );
  }
  return out;
}

const PLACEHOLDER = /\bundefined\b|\bNaN\b|\[object Object\]|\{[A-Za-z]\}|\{[^{}|]*\|[^{}]*\}/;

/** Checks of a single exercise. */
export function checkExercise(ex: Exercise): Issue[] {
  const issues: Issue[] = [];
  const add = (rule: RuleId, severity: Severity, message: string, example: string) =>
    issues.push({ rule, severity, topicId: ex.topicId, key: ex.key, message, example });

  for (const p of exerciseSchemaProblems(ex)) add("schema", "severe", p, ex.key);
  if (!ex.prompt.trim()) add("empty-prompt", "severe", "prompt is empty", ex.key);
  if (!ex.explanation.trim()) add("missing-explanation", "severe", "explanation is empty", ex.prompt);
  for (const [field, text] of texts(ex)) {
    const m = PLACEHOLDER.exec(text);
    if (m) add("placeholder", "severe", `${field} contains “${m[0]}”`, text);
    const open = (text.match(/„/g) ?? []).length;
    const close = (text.match(/“/g) ?? []).length;
    if (open !== close) add("quotes-unbalanced", "warning", `${field}: ${open} „ but ${close} “`, text);
  }

  if (ex.kind === "choice" || ex.kind === "gap") {
    const answer = answerText(ex) ?? "";
    const options = ex.kind === "choice" ? ex.options : (ex.options ?? null);
    const parts = ex.kind === "gap" ? ex.answers.map((f) => f[0] ?? "") : [answer];
    if (parts.some((p) => !p.trim())) add("empty-answer", "severe", "an answer is empty", filledText(ex));
    if (options) {
      if (!options.includes(answer))
        add("answer-not-in-options", "severe", `answer “${answer}” not in [${options.join(" | ")}]`, ex.prompt);
      const seen = new Set<string>();
      for (const o of options) {
        if (seen.has(o)) add("duplicate-options", "severe", `option “${o}” appears twice`, options.join(" | "));
        seen.add(o);
      }
      if (options.length < 2) add("too-few-options", "severe", `${options.length} option(s)`, options.join(" | "));
      const byNorm = new Map<string, string>();
      for (const o of new Set(options)) {
        const n = normA(o);
        const other = byNorm.get(n);
        if (other !== undefined) {
          const withAnswer = other === answer || o === answer;
          add(
            "options-indistinguishable",
            withAnswer && typeable(ex) ? "severe" : "warning",
            `“${other}” and “${o}” are equal when typed`,
            options.join(" | "),
          );
        } else byNorm.set(n, o);
      }
    }
  }
  if (ex.kind === "gap") {
    const gaps = (ex.sentence.match(/___/g) ?? []).length;
    if (gaps !== ex.answers.length)
      add("gap-count", "severe", `${gaps} gap(s) but ${ex.answers.length} answer part(s)`, ex.sentence);
  }
  if (ex.kind === "tiles") {
    if (ex.tiles.length === 0 || ex.tiles.some((t) => !t.trim())) add("tiles-empty", "severe", "empty tile", ex.prompt);
    for (const d of ex.decoys ?? [])
      if (ex.tiles.includes(d)) add("decoy-equals-tile", "warning", `decoy “${d}” is also a tile`, ex.tiles.join(" "));
  }
  if (ex.kind === "kasus") {
    const slots = (ex.phrase.slots ?? []) as { role?: string; ans?: string[]; opts?: string[] }[];
    for (const s of slots)
      if (s.ans?.some((a) => !s.opts?.includes(a)))
        add(
          "kasus-unsolvable-slot",
          "severe",
          `${s.role}: ${s.ans?.join("/")} not in ${s.opts?.join(" ")}`,
          filledText(ex),
        );
    if (filledText(ex).includes("___")) add("kasus-solution-gap", "severe", "solution contains ___", filledText(ex));
  }

  const limit = WORD_LIMIT[ex.level];
  const longest = Math.max(
    0,
    ...filledText(ex)
      .split(/(?<=[.!?])\s+|\n/)
      .map((s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length),
  );
  if (longest > limit) add("level-length", "warning", `${longest} words (limit ${ex.level}: ${limit})`, filledText(ex));
  return issues;
}

/** Content of an exercise for duplicate detection: prompt, sentence and answer. */
function signature(ex: Exercise): string {
  const sentence = ex.kind === "choice" ? (ex.sentence ?? "") : ex.kind === "gap" ? ex.sentence : "";
  return [ex.kind, normA(ex.prompt), normA(sentence), normA(filledText(ex)), normA(answerText(ex) ?? "")].join(
    "\u0000",
  );
}

/** Checks across all sampled exercises: key conflicts, duplicates, ambiguous typed gaps. */
export function checkCorpus(all: readonly Exercise[]): Issue[] {
  const issues: Issue[] = [];
  const byKey = new Map<string, Map<string, Exercise>>();
  const bySignature = new Map<string, Map<string, Exercise>>();
  const byGap = new Map<string, Map<string, Exercise>>();
  for (const ex of all) {
    if (ex.kind === "kasus") continue;
    const sig = signature(ex);
    if (!byKey.has(ex.key)) byKey.set(ex.key, new Map());
    byKey.get(ex.key)?.set(sig, ex);
    if (!bySignature.has(sig)) bySignature.set(sig, new Map());
    bySignature.get(sig)?.set(ex.key, ex);
    if (typeable(ex) && (ex.kind === "gap" || ex.kind === "choice")) {
      const sentence = ex.kind === "gap" ? ex.sentence : (ex.sentence ?? "");
      if (sentence.includes("___") && !ex.tags?.includes("full")) {
        const gap = `${ex.topicId}\u0000${normA(ex.prompt)}\u0000${normA(sentence)}\u0000${ex.lemmaHint ?? ""}`;
        if (!byGap.has(gap)) byGap.set(gap, new Map());
        byGap.get(gap)?.set(normA(answerText(ex) ?? ""), ex);
      }
    }
  }
  for (const [key, variants] of byKey) {
    if (variants.size < 2) continue;
    const list = [...variants.values()];
    const first = list[0] as Exercise;
    issues.push({
      rule: "key-conflict",
      severity: isBank(first) ? "severe" : "warning",
      topicId: first.topicId,
      key,
      message: `${variants.size} different exercises share this key`,
      example: list
        .slice(0, 3)
        .map((e) => filledText(e))
        .join(" ‖ "),
    });
  }
  for (const variants of bySignature.values()) {
    if (variants.size < 2) continue;
    const list = [...variants.values()];
    const first = list[0] as Exercise;
    issues.push({
      rule: "duplicate-item",
      severity: "warning",
      topicId: [...new Set(list.map((e) => e.topicId))].join(" + "),
      key: [...variants.keys()].sort().join(" + "),
      message: `the same exercise under ${variants.size} keys`,
      example: filledText(first),
    });
  }
  for (const variants of byGap.values()) {
    if (variants.size < 2) continue;
    const list = [...variants.values()];
    const first = list[0] as Exercise;
    issues.push({
      rule: "ambiguous-typed-answer",
      severity: "warning",
      topicId: first.topicId,
      key: [...new Set(list.map((e) => e.key))].sort().join(" + "),
      message: `answers: ${list.map((e) => `“${answerText(e)}”`).join(", ")}`,
      example:
        first.kind === "gap" || first.kind === "choice" ? `${first.prompt} ${first.sentence ?? ""}` : first.prompt,
    });
  }
  return issues;
}
