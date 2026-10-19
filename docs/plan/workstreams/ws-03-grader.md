# WS-03 Grading and correction engine

**Wave** 1 (3a deterministic core) and 2 (3b LanguageTool option, 3c AI judge and evals, 3d feedback UI) · **Size** XL · **Lanes** up to 4
**Owns** `packages/grader`, `packages/ai/prompts/grading`, `apps/web/src/features/feedback`, `evals/grader`
**Depends on** WS-00; WS-12 lexicon for morphology rules (fixture until ready); WS-09 `AIClient` implementations (mock until ready) · **Unblocks** WS-02 (typed answers), WS-04 (corrections), WS-05/06 (summaries), WS-07 (typed cards), WS-10 (exams)

## Goal

Every learner answer is graded accurately and explained helpfully, **without AI for all closed tasks**. The most important
property: a correct answer is never marked wrong. AI (local model or the learner's free key) adds judgement for open
answers and appeals; it can never turn a deterministic "correct" into "wrong".

## Design: layered grader, all on the device

```
answer ─► L0 normalise ─► L1 accepted answers ─► L2 German-aware diff ─► L3 lexicon rules ─► L4 LanguageTool (optional) ─► L5 AI judge (optional)
          quotes, NFC,     exact / variants      token alignment,         gender, case,        on the learner's click        open answers, rewrites
          spaces, punct.   incl. lemma rules     error classification     verb forms           (public API within limits     without a match, appeals
                                                                                               or a local server)
```

| Task | Layers | Without AI |
| --- | --- | --- |
| `exact` (gap, typed word) | L0–L3 | complete |
| `tiles` | L0–L1 + order analysis | complete |
| `rewrite` | L0–L3, L5 if no model answer matches | word-level comparison with the closest model answer + honest self-assessment (current behaviour, improved) |
| `open` (short answer, essay, message) | L4 (if enabled) + L5 | text analysis (length, sentence variety, connectors, structures), LanguageTool findings if enabled, rubric checklist for self-assessment, model answer |
| `dictation` | L0–L2 against the transcript | complete |
| `chat-turn` | L5 (inside role-play coaching) | not graded; guided mode instead |

## Tasks

**3.1 Error taxonomy wiring** (3a)
- `ErrorTag` from `@dt/core`; German message templates per tag ("Hier brauchst du Dativ: *mit* verlangt immer Dativ."), grammar `refId`, default severity.

**3.2 Normaliser** (3a)
- Unicode NFC, typographic quotes and dashes, whitespace, trailing punctuation per task, `ss`/`ß` (flag, option for Swiss spelling),
  noun capitalisation errors as `GROSS_KLEIN` (minor → `partial`).

**3.3 German-aware diff** (3a)
- Token alignment (Needleman–Wunsch or Myers) + Damerau–Levenshtein inside tokens.
- Classifiers in order: typo (one edit, not within the last three letters, not an umlaut swap); umlaut/ß; ending change on the same stem
  (`ENDUNG.*`, refined in L3); wrong word; missing or extra word; same words, different order (`WORTSTELLUNG.*` with V2 and verb-final detection);
  separable prefix placement (`VERB.TRENNBAR`). Spans in learner-answer coordinates.

**3.4 Lexicon rules** (3a, uses WS-12)
- Noun phrases: expected article/adjective/noun endings for gender, number, case (port the legacy Kasus tables); name the case and the reason.
- Verbs: wrong auxiliary, participle, Präteritum form, person ending.
- Acceptance: deterministic gold set (3.9) verdict accuracy ≥ 98 %, false "wrong" on correct answers ≤ 1 %.

**3.5 Verdict, score, SRS rating** (3a)
- `correct` → 3 (4 if fast in a hard mode), `acceptable` → 3, `partial` → 2, `wrong` → 1; `confidence` per layer.

**3.6 Writing analysis without AI** (3a)
- Port and extend the current Sprechen text analysis: word count vs target, sentences, average length, subordinate clauses, connectors,
  Konjunktiv II, passive, relative clauses, infinitive with zu, nominalisations, Redemittel detected; concrete suggestions; rubric checklist
  per `RubricId` for self-assessment.

**3.7 LanguageTool option** (3b)
- Off by default. Setting "Rechtschreibung und Grammatik mit LanguageTool prüfen":
  - public server: only when the learner presses "prüfen", never automatically while typing; respect 20 requests/minute and 20 KB per request;
    show "Geprüft mit LanguageTool" and the privacy note (text goes to LanguageTool's server);
  - local server (desktop): URL of a self-run LanguageTool (`http://localhost:8081`), documented in the setup guide.
- Map rule categories to `ErrorTag`; hide style nitpicks for A1–B1; merge with AI spans (dedupe by overlap).
- Acceptance: works from the apps; from the web build if the public API allows the origin (verify; else app-only); rate limits enforced client-side.

**3.8 AI judge** (3c) — `packages/ai/prompts/grading`
- Prompts per task type for open-model providers: short, explicit JSON shape, a few examples per level, temperature 0.
- `rewrite`: is the answer grammatical, does it meet the instruction (`target`), does it keep the meaning; errors with exact quotes; closest model answer.
- `open`: content against `question`/`points`, language errors, corrected version, CEFR estimate, one next step; rubric per `RubricId`.
- Output validated with `GradeResultSchema`; spans must match the learner text (else dropped); one repair attempt, then fall back to the no-AI result.
- Cache results on the device by hash (task + normalised answer + prompt version).
- Never downgrade: if L0–L3 say `correct`, the AI can only add explanations.

**3.9 Appeal flow** (3c + 3d)
- Low-confidence results and "Meine Antwort stimmt auch": with AI configured, L5 checks the specific item; accepted with confidence ≥ 0.85 → verdict upgraded.
  Without AI: the learner can mark it as correct (counts as `acceptable` with a flag) and optionally report it ("Fehler melden" opens a prefilled GitHub issue
  so maintainers can add the alternative to the content).

**3.10 Evaluation** (3c)
- `evals/grader/`: deterministic gold set (≥ 400 typed answers: correct variants, typos, ending errors, word order), rewrite set (≥ 200), open answers and
  essays across levels (≥ 120, labelled; synthetic plus the owner's real answers with consent).
- Runner executes against each recommended provider/model (local model and free keys from the owner) and records verdict accuracy, false-negative rate
  (primary), span F1, tag accuracy, rubric MAE, latency, failures to produce valid JSON.
- Targets: deterministic false negatives ≤ 1 %. A provider/model is "empfohlen" for grading if verdict agreement ≥ 88 %, false negatives ≤ 3 %, valid JSON ≥ 98 %.
- CI runs the deterministic set on every PR; AI evals run on demand.

**3.11 Feedback UI** (3d) — `features/feedback`
- Inline highlights (colour + underline style per severity), popover with message, suggestion, "Regel ansehen", helper-language line; corrected version with
  word-level diff; "Warum?" (AI `explain` if configured, else the taxonomy explanation); rubric bars; appeal button; "Vorschlag der KI" label on AI findings.
- One component used by Üben, Karteikarten, Lesen, Hören, Sprechen, Prüfung.

## Tests

Classifier unit tests with German edge cases (Tür/Tur, dass/das, Straße/Strasse, seit/seid, separable verbs, verb-final), eval suites, `MockAIClient` tests
for JSON repair and fallbacks, Playwright for the feedback panel.

## Definition of done

3a by Gate 1 (deterministic targets met, used by WS-02's player). 3b–3d by Gate 2 (AI judge with at least one recommended free provider and one local model,
appeal flow, feedback UI everywhere).

## Kickoff prompt

```
You are implementing WS-03 (Grading and correction engine), lane <3a|3b|3c|3d>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md, contracts.md (sections 2, 4, 7, 9) and workstreams/ws-03-grader.md.
North-star metric: never mark a correct answer wrong. All closed tasks must be graded without AI. AI runs on the
learner's own provider through AIClient and may only add or upgrade, never downgrade a deterministic "correct".
Build the gold set for your lane first (3.10), then implement test-first. Lane 3a: 3.1–3.6. Lane 3b: 3.7.
Lane 3c: 3.8–3.10. Lane 3d: 3.11. Report eval numbers per provider/model in every PR.
```
