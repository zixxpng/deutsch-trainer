# WS-07 Flashcards (Karteikarten), Anki import and spaced repetition

**Wave** 2 (7a and 7b can start in Wave 1) · **Size** L · **Lanes** 4 (7a SRS package and migration, 7b Anki import, 7c generated grammar decks, 7d review UI and integrations)
**Owns** `packages/srs`, `packages/anki`, `apps/web/src/features/karteikarten`, `content/decks`, `pipelines/decks`
**Depends on** WS-12 lexicon (enrichment, generated decks), WS-03 (typed cards), WS-01 components, WS-02 (chapter vocabulary, legacy SRS seeds), WS-09 storage (media in OPFS) · **Unblocks** WS-04/05/06 ("+ Karteikarte"), WS-10 (reviews in the plan)

## Goal

Learners don't start from scratch: they import vocabulary decks they downloaded from Anki (or their own Anki collection),
and the app adds generated grammar decks (articles, plurals, verb forms, cases, prepositions, endings, connectors) that
Anki decks rarely cover well. Everything is scheduled with FSRS and fed by reading, listening, role-play and mistakes.

## Tasks

**7.1 `packages/srs`** (7a)
- Wrap `ts-fsrs` (FSRS-6, MIT) behind the `Scheduler` contract; desired retention default 0.9 (setting 0.85–0.95); daily new-card limit.
- Ratings from `GradeResult.srsRating` (typed cards) or buttons (Nochmal, Schwer, Gut, Leicht). One scheduler for flashcards and practice items.
- Acceptance: unit tests against reference intervals; property tests (due never in the past after a review).

**7.2 Legacy migration** (7a)
- Convert the current app's Leitner boxes (`kt6-items`, via WS-02's importer) to FSRS states (box interval → stability estimate, lapses = wrong count).
- Acceptance: migrated items fall due within ±1 day of the legacy schedule.

**7.3 Anki import** (7b) — `packages/anki`
- Formats: `.apkg` with `collection.anki2` / `collection.anki21` (SQLite), `.apkg` with `collection.anki21b` (zstd-compressed SQLite, schema v18,
  Protobuf configuration, newer media map), `.colpkg` (whole collection), CSV/TSV ("Notes in Plain Text").
- Stack: `fflate` (unzip), `fzstd` (zstd), `sql.js` (SQLite in WebAssembly, lazy-loaded), a tiny Protobuf reader for the media map and note types
  in new-format files. Evaluate the `anki-reader` package first; use it if it handles all formats, otherwise implement on the same stack.
- Flow: pick file → preview (`AnkiImportPreview`: decks, note types, counts, media size, scheduling present) → field mapping screen
  (`AnkiFieldMapping`, pre-filled by heuristics: field names like Deutsch/German/Wort/Front → lemma, Englisch/Meaning/Back → meaning, Artikel,
  Plural, Beispiel/Example, `[sound:…]` → audio; detect "der/die/das Wort" in one field) → options (`AnkiImportOptions`) → import with progress.
- HTML stripped safely (allow-list), cloze notes converted to `sentence-cloze`, duplicates detected by lemma.
- Scheduling: if `keepScheduling`, use FSRS memory state from the card `data` (Anki 23.10+ with FSRS on) or estimate from interval, ease and lapses; else start new.
- Media: audio (and optionally images) stored in the Origin Private File System / app storage, with a size warning (> 200 MB) and "ohne Medien importieren".
- Enrichment: fill missing article, plural, verb forms from the lexicon (marked as added).
- Imported decks never leave the device; backups include them only if the learner chooses "mit Karteikarten sichern".
- Acceptance: imports a legacy-format deck, a new-format (anki21b) deck, a cloze deck and a CSV correctly (fixtures created with Anki, committed only if
  self-made); 10,000 notes import in < 20 s on a mid-range laptop; mapping screen usable on a phone.

**7.4 Recommended decks** (7b)
- A short in-app list of public AnkiWeb decks per level (link-outs only; the learner downloads and imports). Criteria: has article/plural, audio,
  sensible size, level tags, not a copy of a textbook's word list. Owner approves the list (decision 7).

**7.5 AnkiConnect (optional, desktop)** (7b)
- For learners who keep using Anki: connect to the AnkiConnect add-on on `localhost` to import decks directly and to add cards created in the trainer
  (from reading, mistakes) to a chosen Anki deck. Clear setup text (allowed origin in AnkiConnect settings for the web build; no setup needed in the app).

**7.6 Generated grammar decks** (7c) — `pipelines/decks` → `content/decks/*.json`
- Card templates: `article` (der/die/das quick buttons, colour + text), `plural`, `verb-forms` (Präsens 3. Person, Präteritum, Partizip II + haben/sein),
  `rektion` (verb/adjective/noun → preposition + case), `praeposition-kasus`, `adjective-ending` (cloze with case/gender context), `connector-order`, `nvv`,
  `redemittel-cloze`, `sentence-cloze`.
- Decks per level A1–C1: genders by rule (-ung, -heit, -keit, -chen …) and exceptions, plural classes, ≥ 300 irregular and mixed verbs, ≥ 200 verbs/adjectives
  with prepositions, two-way prepositions, adjective endings by case and article type, connectors and word order, NVV (B2–C1); chapter decks from WS-02/WS-08.
- Data from the lexicon (WS-12) and our own example sentences; audio via browser TTS.
- Acceptance: decks validate; reviewer check of 100 random notes ≥ 98 % correct.

**7.7 Review UI and integrations** (7d)
- Daily queue (due + new up to limit) across all decks; per-deck study; flip and swipe with Motion; keys 1–4 and Space; typed cards with WS-03 feedback;
  audio on reveal (imported audio or TTS); leech handling (≥ 8 lapses); stats (reviews, retention, forecast).
- `addCard(note)` API for WordPopover, role-play reports, Fehlerheft, practice rounds; custom card editor.
- Heute plan provider "Karteikarten: n fällig"; export CSV; Anki `.apkg` export of the learner's own cards (via a maintained library, else defer).
- Acceptance: 60 fps animations on a mid-range phone; adding a word from the reader creates a correct note in one tap.

## Tests

SRS unit and property tests, Anki import fixtures for each format, deck validation, migration test with the owner's backup, Playwright review session.

## Definition of done (Gate 2)

Anki import (all formats) and generated grammar decks shipped, review UI behind the `karteikarten` flag, integrations working, legacy SRS migrated.

## Kickoff prompt

```
You are implementing WS-07 (Flashcards, Anki import and spaced repetition), lane <7a|7b|7c|7d>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md (imported decks never leave the device), contracts.md (Scheduler, CardState, Note,
Deck, Anki import types) and workstreams/ws-07-flashcards.md. Use ts-fsrs behind the Scheduler contract.
Lane 7a: 7.1–7.2. Lane 7b: 7.3–7.5 (support anki2, anki21, anki21b, colpkg, CSV). Lane 7c: 7.6. Lane 7d: 7.7.
Never commit third-party decks; test fixtures must be self-made.
```
