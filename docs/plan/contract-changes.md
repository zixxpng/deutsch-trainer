# Contract change requests

Contracts in `packages/core` (spec: `contracts.md`) are frozen after Gate 0. Append a request below; the coordinator
decides, applies the change in one pull request, bumps `@dt/core` and notes the affected workstreams.

Template:

```
## CCR-NNN: <short title>
- Requested by: WS-NN, <date>
- Change: <types / fields / endpoints>
- Why: <what breaks or is impossible without it>
- Affected workstreams: <list>
- Additive or breaking: <additive | breaking>
- Decision: <pending | approved in PR … | rejected because …>
```

## Requests

## CCR-001: Rename the rewrite exercise's `source` to `original`
- Requested by: WS-00, 2026-10-19
- Change: `Exercise` kind `"rewrite"`: field `source: string` becomes `original: string`. `GradeTask` kind `"rewrite"` keeps `source`.
- Why: `ExerciseBase` already has `source: SourceRef`. The intersection made the field `SourceRef & string`, so no rewrite
  exercise could be constructed, and the Zod schema silently dropped the `SourceRef`.
- Affected workstreams: WS-02 (legacy port: full-sentence items), WS-03 (maps `original` to `GradeTask.source`), WS-08
- Additive or breaking: breaking, but applied before v1.0.0 merged, so no released data uses the old name
- Decision: applied in WS-00 (kickoff: "if something in contracts.md is inconsistent, fix it in the same PR")

## CCR-002: `KasusPhrase` is an open placeholder until WS-02
- Requested by: WS-00, 2026-10-19
- Change: `KasusPhrase = Record<string, unknown>` in TypeScript and `z.record(z.string(), z.unknown())` in Zod.
- Why: contracts.md referenced `KasusPhrase` ("ported Kasus engine data") without defining it. The first implementation
  invented a different shape in the TypeScript type and in the schema, neither matching the legacy data
  (`legacy/src/data/kasus.js`: `DETS`, nouns as `{ w, g, weak, pl }`), so ported content would have failed validation.
- Affected workstreams: WS-02 (defines the real shape with a follow-up request when porting the Kasus engine)
- Additive or breaking: additive
- Decision: applied in WS-00

## CCR-003: `SourceRefSchema` enforces the content source rules
- Requested by: WS-00, 2026-10-19
- Change: validation only (types unchanged). `kind: "external"` requires `attribution` and `sourceUrl`;
  `kind: "generated"` requires `generatedBy`. New export `LicenseSchema`.
- Why: CLAUDE.md §7 says every external item carries license, attribution and sourceUrl ("schemas enforce it") and
  AI-generated content is marked `generatedBy`; the schema accepted items without them.
- Affected workstreams: WS-05, WS-06 (external items), WS-04, WS-08 (generated content), WS-12
- Additive or breaking: breaking for invalid data only
- Decision: applied in WS-00

## CCR-004: Represent the legacy "Basis" tier and engine topics
- Requested by: WS-02, 2026-10-19
- Change: additive optional fields. `Topic.basis?: true` and `GrammarRef.basis?: true` mark content of the legacy level "G"
  ("Basis", the tier below B2: `LVBASE` G 1000 < B2 1120 < C1 1240), whose `level` is set to `"B1"`.
  `Topic.special?: "kasus" | "pron"` marks topics practised with a dedicated engine instead of generators
  (`generators: []`). Zod: the same fields on `TopicSchema` (and on the `GrammarRef` schema, see CCR-005).
- Why: `Level` has no value for "G", but 14 topics and 16 grammar pages use it, and the engine port (2.4), the B2 exam
  ("Basis- und B2-Themen") and the legacy progress import (2.7) need to tell those items apart. Mapping G to B1 alone would
  lose that; adding "G" to `Level` would leak a legacy tier into every level switch. Without `special`, the two topics
  without generators (Kasus, Pronomen) cannot be told apart from broken topics.
- Workaround until decided: `@dt/content` extends the schemas with exactly these fields (`packages/content/src/schemas.ts`).
- Affected workstreams: WS-02 (engine, Üben), WS-10 (placement, exams), WS-08 (B1 content next to the Basis topics)
- Additive or breaking: additive
- Decision: pending

## CCR-005: Schemas for GrammarRef and Redemittel; grammar page links; sources on every item
- Requested by: WS-02, 2026-10-19
- Change: add `GrammarRefSchema`, `RedemittelCategorySchema` and `RedemittelSchema` to `@dt/core` (the types exist, the
  schemas do not). Add optional `GrammarRef.topicIds?: string[]` (topics to practise the rule, legacy `t2`) and
  `GrammarRef.bookChapter?: string` (where the rule is taught, e.g. "B2 · Kapitel 5", legacy `src`). Add optional
  `source?: SourceRef` to `GrammarRef`, `RedemittelCategory`, `Redemittel`, `Topic` and `VocabEntry` so every item can
  carry its source (CLAUDE.md §7).
- Why: content files must be validated with core schemas; today WS-02 mirrors three types in `@dt/content` (kept
  identical by a type test). The grammar reference links rules to practice ("Üben" buttons) and to course chapters; v1
  has nowhere to put those links. Items without a `source` field get it from their file today.
- Workaround until decided: mirrors and extra fields in `packages/content/src/schemas.ts`; the compiler copies each
  file's `source` onto the items it emits.
- Affected workstreams: WS-02, WS-07 (decks from Redemittel and grammar), WS-12 (VocabEntry sources)
- Additive or breaking: additive
- Decision: pending

## CCR-006: Module headings and plural-only nouns
- Requested by: WS-02, 2026-10-19
- Change: additive optional fields `Module.title?: string` and `Module.goal?: string` (the chapter plan lists each module
  with a heading and what the learner does there, legacy `KURS[..].m`), and `VocabEntry.pluralOnly?: true` for nouns
  without a singular (legacy "Pl", shown as "nur Plural"; `plural` stays unset).
- Why: all 80 legacy modules have a heading and a goal line; v1 `Module` only has `summary`. `VocabEntry.plural` can say
  "no plural" (`null`) or "unknown" (unset) but not "only plural" (8 legacy nouns), which flashcards and the article
  drill need (legacy skips the article question for these nouns).
- Workaround until decided: extra fields in `packages/content/src/schemas.ts` (`ModuleSchema`, `VocabEntrySchema`).
- Affected workstreams: WS-02 (Kurs view), WS-07 (plural cards), WS-08 (beginner chapters use the same shape), WS-12
- Additive or breaking: additive
- Decision: pending

## CCR-007: Abort signal, response headers and body stream for `NativeBridge.fetch`
- Requested by: WS-09, 2026-10-19
- Change: `NativeBridge.fetch` init gains `signal?: AbortSignal`; the response gains
  `headers: { get(name: string): string | null }` and `body: ReadableStream<Uint8Array> | null` (null where the platform
  can't stream).
- Why: streamed AI replies (SSE, Ollama's NDJSON) need the body as a stream, rate-limit handling needs `retry-after`,
  and "Stopp" in role-play needs abort. With v1 the adapters can only read the whole reply at once.
- Workaround until decided: `@dt/platform` exports `WebNativeBridge` / `BridgeFetchInit` / `BridgeResponse` with these
  fields (implemented by `createWebNativeBridge`); the `@dt/ai` adapters treat them as optional and fall back to
  `text()` without incremental streaming.
- Affected workstreams: WS-09 (the Tauri bridge in 9b implements the same fields), WS-04 (streaming, stop), WS-05 and
  WS-06 (may read headers such as ETag)
- Additive or breaking: additive
- Decision: pending

## CCR-008: `"gemini"` as an `AIProviderConfig.kind`
- Requested by: WS-09, 2026-10-19
- Change: `AIProviderConfig.kind` gains `"gemini"` (and the id comment lists `"gemini"`).
- Why: owner decision 1 makes Gemini the default provider, and `GeminiClient` uses Gemini's native API (streaming,
  JSON Schema output), but the kind union only knows `"openai-compatible" | "ollama" | "claude-sample" | "chrome-translator"`.
- Workaround until decided: `configFromPreset("gemini")` reports kind `"openai-compatible"` (Gemini also serves that API)
  and `createAIClient` routes the reserved id `"gemini"` to `GeminiClient`. After the change, only the preset and the
  router change in `@dt/ai`.
- Affected workstreams: WS-09 (presets, setup screen), WS-04 and WS-03 only if they switch on `kind` (they shouldn't need to)
- Additive or breaking: additive
- Decision: pending

## CCR-010: Let a feature name its navigation section
- Requested by: WS-01, 2026-10-20
- Change: `FeatureManifest.nav` gains an optional `section?: "heute" | "kurs" | "ueben" | "medien" | "sprechen" | "profil"`
  (the brief's information architecture), and `placement` is documented as a hint only. Optional
  `subLabel?: string` for the label inside the section's sub-navigation (e.g. "Training" for Üben's start page).
- Why: the shell groups the 12 features into five tabs plus the Profil menu (Üben = Training, Karteikarten, Prüfung,
  Grammatik; Medien = Lesen, Hören). `nav.placement` ("tab" | "rail" | "menu") cannot say that, and today's values
  contradict it (Grammatik and Karteikarten say "tab", Sprechen says "rail"). Until then the grouping is derived from
  feature ids in `apps/web/src/app/ia.ts`; unknown features fall back to the Profil menu so nothing is unreachable,
  but a new feature cannot choose its section without editing the shell.
- Affected workstreams: WS-01 (reads it in `ia.ts`), every feature lane (may set it; nothing breaks if they don't)
- Additive or breaking: additive
- Decision: pending

## CCR-020: Options on the rewrite exercise
- Requested by: WS-02 (lane 2b), 2026-10-20
- Change: additive optional field on `Exercise` kind `"rewrite"`: `options?: string[]` (choices for the choose
  presentation; the first model answer is among them). Zod: the same on `ExerciseRewriteSchema`.
- Why: legacy full-sentence items (12 topics: nvtk, nvkf, nvpe, subjobj, mf, infz, modpart, kondc1, rede, …; 2,916 of the
  37,500 draws in the parity run)
  start in the choose mode and move on to writing the whole sentence as the learner improves. v1 `rewrite` cannot
  hold the options, so mapping them to `rewrite` (as the WS-02 brief says) would drop the choose mode and make
  beginners write whole sentences at once.
- Workaround until decided: these items are `choice` exercises with the tags `mode:write` and `full`;
  `rewriteView(ex)` in `@dt/content` returns the rewrite form (original, instruction as legacy `writeQ`, models) for
  the grader's `GradeTask` `rewrite`. Once approved they become `rewrite` with `options` (one mapping change).
- Affected workstreams: WS-02 (lanes 2b, 2c, 2d), WS-03 (rewrite grading), WS-08
- Additive or breaking: additive
- Decision: pending

## CCR-021: Real shape of KasusPhrase
- Requested by: WS-02 (lane 2b), 2026-10-20 (follow-up announced in CCR-002)
- Change: replace the placeholder `KasusPhrase = Record<string, unknown>` with the ported phrase data
  (`KasusPhraseData` in `packages/content/src/generators/b2c1/kasus.ts`): `template`, `context`, `contextLabel`,
  `case`, `caseName`, `trigger`, `sentence` (with "___"), `leading`, `noun`, `number`, `determiner`, `genderIndex`,
  `adjective`, `adjectiveEnding { e, mode }`, `words` (accepted phrases as words of parts `{ t, h? }`), `answers`,
  `roles`, `nounWhy`, `solution`, `slots` (tap mode), `tokens` (spot mode), `chain` (five-step explanation `{ k, v, r? }`),
  `spoken?`, `hints { determiner, adjective, noun, plural, gender }`. All plain text. Zod schema to match.
- Why: the Kasus modes (tap, type, case, spot, speak) need these fields; with the placeholder every consumer has to
  cast. The shape is checked against the legacy engine by the parity harness (1,700 phrases identical).
- Workaround until decided: `kind: "kasus"` exercises carry the data in `phrase` (valid under the placeholder);
  consumers import the `KasusPhraseData` type from `@dt/content`.
- Affected workstreams: WS-02 (lanes 2c, 2d)
- Additive or breaking: breaking only for the placeholder type (no released data uses it)
- Decision: pending

## CCR-022: Where the engine's item memory, recent items and placement ratings live
- Requested by: WS-02 (lane 2c), 2026-10-20
- Change: additive optional field `LearnerState.engine?: { items: Record<string, ItemMemory>; seen: Record<string,
  string[]>; placementRatings?: Partial<Record<"G" | "B2" | "C1", number>> }` (types from `@dt/engine`: per-item
  answers, mistakes, difficulty adjustment, review state, bank row or snapshot of a generated item), or the decision
  that `ProgressStore` keeps the engine state as a second derived cache next to `LearnerState`. Zod to match if added.
- Why: the adaptive engine needs per-item memory (difficulty adjustment `adj`, bank row, the copy of a wrongly answered
  generated item, the review state until FSRS takes over), the recently drawn keys and the placement's start ratings
  per tier. `LearnerState.ratings` fits the topic ratings exactly, but `srs: Record<string, CardState>` cannot hold the
  rest, and `placement` holds a level, not ratings. All of it is derived from the event log (`replay(events)`), except
  `seen` (a recency filter, not logged). Until decided, `@dt/engine` keeps it in its own `EngineState`.
- Affected workstreams: WS-02 (lanes 2c, 2d), WS-07 (FSRS state per item), WS-09 (ProgressStore, backup), WS-10
- Additive or breaking: additive
- Decision: pending

## CCR-030: Optional grading context (exercise sentence, answer time, mode, Swiss spelling)
- Requested by: WS-03, 2026-10-19
- Change (all optional fields, section 4):
  - `GradeTask` kind `"exact"`: `context?: string` — the exercise sentence with `___` for the gap(s).
  - `GradeTask` kind `"tiles"`: `pre?: string; post?: string` — the fixed text around the tiles.
  - `Grader.grade` context: `durationMs?: number`, `mode?: PresentationMode`, `swissSpelling?: boolean`.
- Why: without the sentence the grader cannot name the reason for a case error ("mit verlangt Dativ"), tell a
  relative-pronoun slot from an article, or know that a gap is mid-sentence (noun capitalisation). Without `pre`/`post`
  a tiles answer that is a subordinate clause cannot be checked for verb-final order when the conjunction is fixed text.
  Task 3.5 rates a fast correct answer in a hard mode as Easy (4), which needs the answer time and the presentation mode.
  Swiss spelling (task 3.2) is a learner setting the caller passes per call.
- Workaround until decided: `@dt/grader` reads these fields when present (its exported `GradeContext` type adds the
  context fields; `createGrader({ swissSpelling })` sets the default). Callers using only v1 fields keep working.
- Affected workstreams: WS-02 (Üben player passes context, mode, time), WS-07 (typed cards), WS-10 (exams)
- Additive or breaking: additive
- Decision: pending

## CCR-031: Convention for appealed answers in `LearningEvent.meta`
- Requested by: WS-03 (lane 3d), 2026-10-20
- Change (documentation only, no type change): an answer the learner marked as right without AI ("Meine Antwort
  stimmt auch") is logged with `outcome.verdict: "acceptable"`, `outcome.errors: []` and
  `meta: { appeal: "self", originalVerdict: <grader verdict>, originalScore: <number> }`. An AI-upgraded appeal
  (lane 3c) uses `meta.appeal: "ai"`. Section 5 of contracts.md would mention the keys.
- Why: the learner model (WS-10) and the Fehlerheft should be able to leave self-accepted answers out of the error
  profile or weigh them lower, and content maintainers can find frequently appealed items. `@dt/grader` exports
  `selfAppeal()` that builds this outcome; `GradeFeedback` hands it to the caller via `onAppeal`.
- Workaround until decided: WS-03 uses these keys; `meta` already allows them.
- Affected workstreams: WS-02, WS-07, WS-10 (callers recording the event), WS-03
- Additive or breaking: additive (convention)
- Decision: pending
- Decision: pending

## CCR-040: Optional adjective comparison and proper-noun flag on `LexEntry`, `LexEntrySchema` in core
- Requested by: WS-12, 2026-10-19 (WS-12 numbers CCRs in its lane range CCR-040 to CCR-049)
- Change: additive optional fields on `LexEntry`: `comparison?: { comparative: string; superlative: string }` (adjectives
  and adverbs, e.g. "größer", "am größten") and `proper?: boolean` (proper nouns such as "Berlin"); export a
  `LexEntrySchema` from `@dt/core` (today `LexEntryDataSchema` lives in `@dt/lexicon/format` with a compile-time parity
  check against the contract type).
- Why: the WordPopover (12.5) and WS-07 adjective cards need the comparison forms, which Wiktionary provides but
  `LexEntry` cannot hold; proper nouns currently become `pos: "noun"` without level, indistinguishable from common nouns.
  Workaround until decided: comparison forms are only in the inflection index (lookup of "größer" works, display does
  not); proper nouns are nouns without rank or level; plural-only nouns have no gender and `plural` equal to the lemma.
- Affected workstreams: WS-12, WS-07 (adjective cards), WS-05 (glossary)
- Additive or breaking: additive
- Decision: pending

## CCR-050: Learner profile schema in `@dt/core`
- Requested by: WS-09, 2026-10-20
- Change: add `LearnerProfile` and `LearnerProfileSchema` (`version: 1`, `level: Level | null`, `goals: ("alltag" |
  "beruf" | "studium" | "pruefung")[]`, `interests: string[]`, `helperLang: HelperLang | null`, `dailyMinutes: number`)
  plus the setting key `"learner.profile"` and the interest ids (`INTERESTS`) to `@dt/core`.
- Why: Profil (WS-09) and onboarding (WS-10) write the profile; Heute's `PlanContext` (level, minutes, interests),
  Lesen (WS-05) and Hören (WS-06, "Dein Thema") read it. Features should not import each other.
- Workaround until decided: the schema and constants live in `apps/web/src/platform/profile.ts`, exported from
  `apps/web/src/platform/index.ts`; after approval they move to core and that file re-exports them.
- Affected workstreams: WS-09, WS-10, WS-05, WS-06
- Additive or breaking: additive
- Decision: pending

## CCR-060: `CC-BY-NC` licence for non-commercial open texts
- Requested by: WS-05, 2026-10-24
- Change: add `"CC-BY-NC"` to `SourceRef["license"]` and `LicenseSchema` (`Article.license` follows).
- Why: the owner asked for the texts of Deutsch-Lesen.com in the reader (daily news at A1–C2 under CC BY-NC 4.0); no
  existing value describes a non-commercial licence, and calling it CC BY would hide the restriction.
- Affected workstreams: WS-05 (source and reader licence line), WS-06 (may use it for transcripts later)
- Additive or breaking: additive
- Decision: approved by the owner on 2026-10-24 (decision card in the Lesen thread, together with the CLAUDE.md §7 rule);
  applied in PR #34
