# @dt/grader

Grading and correction engine (exact, rules, LanguageTool, AI).

**Owning workstream:** [WS-03 (Grading and correction engine)](../../docs/plan/workstreams/ws-03-grader.md)

## Usage

```ts
import { createGrader } from "@dt/grader";

const grader = createGrader({ swissSpelling: false });
const result = await grader.grade(
  { type: "exact", exerciseId: "a2.kasus#3", accepted: ["dem"], context: "Ich fahre mit ___ Bus." },
  "den",
  { level: "A2", helperLang: "en", durationMs: 2400, mode: "type" },
);
// result.verdict "wrong", errors[0].tag "ENDUNG.ARTIKEL", message in German, helper in English
```

`context` on exact tasks and `durationMs`, `mode`, `swissSpelling` in the call context are optional
(requested in CCR-030); the grader works without them.

## Layers (lane 3a, no AI)

| Layer | Module | What it does |
| --- | --- | --- |
| L0 normaliser | `normalise.ts` | NFC, quotes, dashes, whitespace, ellipses between gaps; tokens keep offsets in the learner's text |
| L1 accepted answers | `grader.ts`, `compare.ts` | accepted answers and model answers, digits, contractions (`zu dem`/`zum`), allowed spellings (`nachhause`), vocabulary without article |
| L2 German-aware diff | `align.ts`, `classify.ts`, `structure.ts` | token alignment (LCS anchors, Needleman–Wunsch, moved words) + Damerau–Levenshtein; classifiers for case, number words, Swiss ß, real-word confusions (dass/das, seit/seid), umlaut/ß, auxiliary and modal paradigms, function words, lemma rules, participles, typos, endings, fixed expressions; word order (V2, verb-final, bracket, separable prefix, Mittelfeld, questions) with valid variants (Vorfeld, clause swap) |
| Verdict | `verdict.ts` | verdict, score, FSRS rating, confidence |

Message templates per `ErrorTag` are in `taxonomy.ts` (German, "du") and `i18n/en.ts` (helper language).
The declension tables are ported from the legacy Kasus engine (`german/kasus.ts`).

## Gold set

`evals/grader/gold-deterministic.json` (format: `src/eval/gold-schema.ts`) runs with every `pnpm test`
(`test/gold.test.ts`) and must keep verdict accuracy ≥ 98 % and false "wrong" on correct answers ≤ 1 %.
`GOLD_VERBOSE=1` lists tag mismatches, `GOLD_FILTER=<task id part>` prints the results of matching tasks.
