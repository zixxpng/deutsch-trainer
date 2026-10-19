# WS-08 Beginner levels A1, A2, B1

**Wave** 1–2, on its own clock (starts when the owner provides the books) · **Size** XL · **Lanes** 5 (8a book extraction, 8b A1, 8c A2, 8d B1, 8e beginner generators and explanations) + reviewer
**Owns** `content/levels/a1`, `content/levels/a2`, `content/levels/b1`, `content/levels/progression.yaml`, `packages/content/src/generators/beginner`, beginner scenarios (`content/scenarios/a1-*`, `a2-*`, `b1-*`, with WS-04), beginner listening scripts (with WS-06), helper-language explanation files for these levels, `pnpm content:coverage` script
**Depends on** owner decision 4 (books in `books/`), WS-00 schemas, WS-02 patterns (chapter format, generator style), WS-12 (frequency bands) · **Unblocks** WS-07 chapter decks, WS-10 placement A1–C1

## Goal

Complete A1, A2 and B1 courses that follow the structure of the owner's textbooks (themes, grammar order), written as
original content, aligned to CEFR and the exams (Goethe Start Deutsch 1, Goethe A2, Goethe B1, telc, DTZ), with
explanations beginners can understand, including in their own language.

## Inputs

- The owner's textbooks as PDFs in `books/` (git-ignored), provided when ready.
- [`docs/plan/guides/book-extraction.md`](../guides/book-extraction.md): the binding procedure for analysing and extracting the books.
- Public references: CEFR descriptors, exam specifications and model tests published by the exam providers, the BAMF framework curriculum
  for integration courses; official word lists only as a coverage reference, never copied.
- Patterns: `content/levels/b2|c1` chapters, `packages/content` generators.

## Tasks

**8.1 Book extraction** (8a) — follow the guide step by step
- Intake and manifest, triage (text layer vs scanned), landmark pages, extraction (visual reading of structure pages by the subagent,
  `pdftotext` for text layers, `ocrmac`/Tesseract only where needed), per-chapter structure, mapping to topic ids.
- Output: `content/levels/<lv>/syllabus.yaml` (committed, structure only) and raw files in `books/extracted/` (git-ignored).
- Acceptance: the guide's quality checks pass; **stop for the owner's confirmation** of each level's syllabus before content work on that level.

**8.2 Progression and gap analysis** (8a)
- `content/levels/progression.yaml`: every grammar topic A1–C1 with level, first chapter, prerequisites, generator id or "new".
- Typical new beginner topics (adjust to the books): sein/haben, Präsens regelmäßig und unregelmäßig, W-Fragen und Ja/Nein-Fragen, Artikel
  (bestimmt, unbestimmt, kein), Nominativ und Akkusativ, Negation nicht/kein, Possessivartikel, trennbare Verben, Modalverben, Imperativ,
  Uhrzeit und Datum, Präpositionen (Zeit, Ort), Dativ, Komparativ, reflexive Verben, weil/dass/wenn/ob, Präteritum von sein/haben/Modalverben,
  Adjektivdeklination, Konjunktiv II (höflich), als/wenn, Infinitiv mit zu, Passiv Präsens.
- Gap list handed to 8e (generators), WS-04 (scenarios), WS-06 (channels for themes), WS-10 (exam tasks).

**8.3 Beginner generators** (8e)
- Seeded TypeScript generators per new topic: recognition first (choice), then typing with `lemmaHint`; short sentences; vocabulary from the
  WS-12 frequency bands for the level; explanations in simple German plus helper-language keys.
- Acceptance: content QA passes; reviewer checks 200 samples per generator (≥ 98 % correct and unambiguous).

**8.4 Chapter content** (8b A1, 8c A2, 8d B1 — one agent per level, in parallel, in chapter order)
- Per chapter (count mirrors the book): intro, 3–4 modules, 2+ original reading texts (A1 60–120 words, A2 120–200, B1 200–350) with questions,
  1–2 dialogues (reused as role-play scripts and listening scripts), vocabulary (30–50 entries: article, plural, simple definition, English gloss),
  Redemittel, everyday tips (Anmeldung, Arzt, Bank, Wohnung, Arbeit, Kita, Behörden), 2+ scenarios (Scenario v2 with simple personas and a
  scripted dialogue for the no-AI mode), grammar points with practice links, exam mapping.
- Written by Claude Code subagents during development (no API key); fictional, diverse characters; no textbook text.
- Vocabulary coverage: run `pnpm content:coverage <level>` against the locally extracted book word list (guide step 6.3); target ≥ 80 %.
- Acceptance: chapters validate; reviewer pass after every 3 chapters; owner spot-checks 2 chapters per level.

**8.5 Helper-language explanations** (8e)
- Every beginner grammar page and topic rule: simple German plus translations for the configured helper languages (English first), drafted by a
  subagent, stored per language, marked `generatedBy`; English reviewed fully, others spot-checked (native reviewers welcome via contributions).

**8.6 Beginner UX requirements** (tickets to WS-01/WS-02)
- Choice before typing, audio for every word and sentence (browser TTS), slower progression, more examples, larger der/die/das targets,
  explanation-language toggle on every rule.

**8.7 Placement pool** (8a, with WS-10)
- ≥ 60 A1–B1 items with difficulty estimates in the exercise format.

**Reviewer** (after each batch)
- German correctness, level fit (vocabulary, sentence length, grammar only up to the chapter), one unambiguous answer per exercise, originality
  (no sentence close to the book), cultural sensitivity, consistent characters. Reports in `content/levels/<lv>/reviews/`.

## Definition of done (Gate 2 or later, depending on when the books arrive)

A1, A2, B1 complete and reviewed; generators live; English explanations; placement pool delivered.

## Kickoff prompt

```
You are implementing WS-08 (Beginner levels), lane <8a|8b|8c|8d|8e>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md (content rules are critical), contracts.md (Chapter, Exercise, Scenario),
workstreams/ws-08-beginner-levels.md and docs/plan/guides/book-extraction.md. Look at content/levels/b2 for the format.
The books in books/ are a reference for structure only: never copy their texts, exercises, dialogues or word lists.
Lane 8a: 8.1, 8.2, 8.7 (stop after each syllabus for the owner's confirmation). Lanes 8b–8d: 8.4 for your level.
Lane 8e: 8.3 and 8.5.
```
