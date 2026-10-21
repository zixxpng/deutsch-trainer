# @dt/grader

Grading and correction engine (exact, rules, LanguageTool, AI).

**Owning workstream:** [WS-03 (Grading and correction engine)](../../docs/plan/workstreams/ws-03-grader.md)

## Usage

```ts
import { createGrader } from "@dt/grader";

const grader = createGrader({ swissSpelling: false, lexicon }); // lexicon: the WS-12 Lexicon (optional)
const result = await grader.grade(
  { type: "exact", exerciseId: "a2.kasus#3", accepted: ["dem"], context: "Ich fahre mit ___ Bus." },
  "den",
  { level: "A2", helperLang: "en", durationMs: 2400, mode: "type" },
);
// result.verdict "wrong", errors[0].tag "KASUS.PRAEPOSITION",
// message "Nach „mit“ steht hier der Dativ: „dem“.", helper in English
```

`context` on exact tasks and `durationMs`, `mode`, `swissSpelling` in the call context are optional
(requested in CCR-030); the grader works without them.

## Layers (lane 3a, no AI)

| Layer | Module | What it does |
| --- | --- | --- |
| L0 normaliser | `normalise.ts` | NFC, quotes, dashes, whitespace, ellipses between gaps; tokens keep offsets in the learner's text |
| L1 accepted answers | `grader.ts`, `compare.ts` | accepted answers and model answers, digits, contractions (`zu dem`/`zum`), allowed spellings (`nachhause`), vocabulary without article |
| L2 German-aware diff | `align.ts`, `classify.ts`, `structure.ts` | token alignment (LCS anchors, Needleman–Wunsch, moved words) + Damerau–Levenshtein; classifiers for case, number words, Swiss ß, real-word confusions (dass/das, seit/seid), umlaut/ß, auxiliary and modal paradigms, function words, lemma rules, participles, typos, endings, fixed expressions; word order (V2, verb-final, bracket, separable prefix, Mittelfeld, questions) with valid variants (Vorfeld, clause swap) |
| L3 lexicon rules | `rules/index.ts` | with a `Lexicon` (WS-12): article errors named as gender, case after a preposition, Genitiv, verb government or Akkusativ/Dativ using the noun's gender and number and the ported Kasus tables; adjective and noun ending reasons; typos that are real words; plural umlauts; participle, auxiliary and irregular Präteritum named with the verb. Without a lexicon the grader stops after L2 |
| Writing analysis | `writing/index.ts` | open tasks without AI: words against the target, sentences, sentence length, subordinate clauses, connectors, Konjunktiv II, passive, relative clauses, infinitive with zu, nominalisations, Redemittel, content points; tips; rubric checklist per `RubricId` for self-assessment |
| Verdict | `verdict.ts` | verdict, score, FSRS rating, confidence |

Message templates per `ErrorTag` are in `taxonomy.ts` (German, "du") and `i18n/en.ts` (helper language).
The declension tables are ported from the legacy Kasus engine (`german/kasus.ts`).

## Gold set

`evals/grader/gold-deterministic.json` (format: `src/eval/gold-schema.ts`) runs with every `pnpm test`
(`test/gold.test.ts`), once with L0–L2 and once with L0–L3 and the fixture lexicon (`test/fixtures/lexicon.ts`).
Both runs must keep verdict accuracy ≥ 98 % and false "wrong" on correct answers ≤ 1 %; the L3 run also tag accuracy ≥ 95 %.
`GOLD_VERBOSE=1` lists tag mismatches, `GOLD_FILTER=<task id part>` prints the results of matching tasks.

## Feedback view model (lane 3d)

`feedback/index.ts` turns a `GradeResult` into what the feedback UI (`apps/web/src/features/feedback`) renders:
`answerHighlights` (marks in learner-answer coordinates, overlaps merged, insertion points for missing words),
`wordDiff` (word-level diff to `corrected`, the changed ending of a similar word), `rubricView` (measured vs.
self-assessed criteria), `canAppeal`, `selfAppeal` (the no-AI "Meine Antwort stimmt auch" as an `AppealEvent`:
`acceptable` with `meta.appeal = "self"`) and `expectedAnswers`.
