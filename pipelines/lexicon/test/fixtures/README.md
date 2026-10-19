# Test fixtures (synthetic)

**Everything in this folder is synthetic test data written by hand for the unit tests.** None of it was downloaded
from kaikki.org, Wiktionary or a frequency list, and none of it is a measurement of the real data.

- `kaikki-sample.jsonl`: about 30 lines in the shape of the kaikki.org wiktextract JSONL (English edition, German
  entries). The grammar facts are standard German; glosses and example sentences are our own wording. It covers the
  cases the normaliser has to handle: head-line forms and declension/conjugation tables, a badly parsed head line
  (Herz), plural-only and no-plural nouns, a feminine counterpart that must not count as an inflection (Lehrerin),
  homographs (Band), inflected-form and alternative-spelling pages (Tische, daß), a separable verb with
  split-position cells and a qualified second auxiliary (anfangen), aux "sein or haben" (fahren), principal parts only in the head expansion (sagen),
  a reflexive verb with a governed preposition (freuen), dative government (helfen, mit), a two-way preposition (in),
  a contraction (im), an abbreviation (bzw.), an adjective with comparative and superlative cells (groß), a pronoun table with other
  pronouns' rows (er), two proper nouns (Berlin, Musterhausen), an obsolete-only
  entry, a filtered part of speech and two malformed lines.
- `freq-sample.txt`: a tiny made-up frequency list in the `counts` format (`<word> <count>`).

The real-data numbers (lemma count, gold-list accuracy, shard sizes, coverage) come only from the GitHub Actions
workflow `.github/workflows/lexicon.yml`, which downloads the real sources.

The gold list in `../gold/gold-list.json` is different: it is real reference data (200 hand-checked grammar facts),
used to evaluate the real build.
