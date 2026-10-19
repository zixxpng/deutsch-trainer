# WS-12 Lexicon and dictionary data

**Wave** 1 · **Size** M · **Lanes** 1–2 (12a lexicon build, 12b lookup client and WordPopover content)
**Owns** `pipelines/lexicon`, `packages/lexicon`, lexicon data files and their license notice, WordPopover content component (shell from WS-01)
**Depends on** WS-00 (`LexEntry` contract) · **Unblocks** WS-03 (morphology rules), WS-05 (tap-to-define, leveling), WS-06 (key words), WS-07 (decks), WS-08 (vocabulary bands)

## Goal

A compact, openly licensed German lexicon that works offline: tap any word (also inflected forms) to see lemma,
article, plural, verb forms, meaning and an example; and the data source for flashcards, grading rules and text leveling.

## Data sources

| Source | Provides | License | Notes |
| --- | --- | --- | --- |
| Wiktionary via kaikki.org (wiktextract JSONL, German) | lemmas, part of speech, gender, plural, genitive, verb forms, auxiliary, inflected forms, IPA, English glosses, translations into many languages | CC BY-SA (+ GFDL) | Attribution and share-alike apply to the data files, not to the app code |
| Open frequency list (evaluate: Leipzig Corpora Collection word lists, SUBTLEX-DE, OpenSubtitles-based lists) | frequency rank | check each; pick one compatible with redistribution | Record the choice in `pipelines/lexicon/SOURCES.md` |
| Tatoeba | example sentences with translations | CC BY (verify version) | Optional |

## Tasks

**12.1 Build pipeline** (12a) — `pipelines/lexicon`, run in GitHub Actions on demand (monthly refresh)
- Download the German kaikki.org extract; stream-parse JSONL; keep nouns, verbs, adjectives, adverbs, prepositions, conjunctions, pronouns.
- Normalise into `LexEntry`: gender, plural (or none), genitive, verb principal parts and auxiliary, separable prefix, reflexive flag,
  governed prepositions/cases when present, IPA, short English glosses, translations for the helper languages when present.
- Merge frequency ranks; estimate a level band from rank and part of speech (A1 ≈ top 1,000 everyday lemmas … C1 beyond ~10,000),
  adjusted by a curated override list for classroom vocabulary.
- Acceptance: ≥ 30,000 lemmas; on a 200-word gold list, gender and plural ≥ 98 % correct, verb forms ≥ 97 %.

**12.2 Inflection index** (12a)
- Map every inflected form to its lemmas (from kaikki forms), including separable verbs in split position handled by the client
  (e.g. *fängt … an* → *anfangen* when the particle appears later in the sentence).
- Acceptance: on 50 Klexikon and Wikipedia texts, ≥ 95 % of word tokens resolve to at least one lemma.

**12.3 Packaging** (12a)
- Shards by the first two letters of the normalised form, gzip ≤ 200 KB each, plus a small index; shipped as static assets of the web build (lazy-loaded, cached) and bundled into the apps;
  `LICENSE-DATA.md` next to the data with attribution and the CC BY-SA terms.

**12.4 Lookup client** (12b) — `packages/lexicon`
- `lookup(form)` implementing the `Lexicon` contract: lowercase/umlaut normalisation, inflection index, compound fallback (split *Wohnungssuche*
  into *Wohnung* + *Suche* when the full word is missing), IndexedDB cache, prefetch of common shards.
- Acceptance: p95 lookup ≤ 30 ms from cache; works offline.

**12.5 WordPopover content** (12b)
- Lemma with article (colour + text), plural, verb forms with auxiliary, governed preposition and case, short meaning in the helper language,
  one example, listen button (browser TTS), "+ Karteikarte" (WS-07 `addCard`), link to a grammar page when relevant (e.g. n-Deklination).
- Acceptance: used by WS-05 reader and WS-06 key words; screen reader friendly.

## Tests

Gold-list tests, coverage test on sample texts, shard size check, lookup unit tests (inflected forms, separable verbs, compounds).

## Definition of done (Gate 1 for 12.1–12.4; 12.5 by Gate 2)

Lexicon built and published with license notice; lookup client used by the reader; gold-list and coverage targets met.

## Kickoff prompt

```
You are implementing WS-12 (Lexicon and dictionary data), lane <12a|12b>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md (content and licensing rules), contracts.md (Lexicon, LexEntry) and
workstreams/ws-12-lexicon.md. Wiktionary data is CC BY-SA: keep it in separate data files with LICENSE-DATA.md.
Lane 12a: 12.1–12.3 (start with the gold list, then build against it). Lane 12b: 12.4–12.5.
```
