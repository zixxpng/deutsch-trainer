# Lexicon data sources

Evaluated 2026-10-19 for WS-12. Licence statements were read from the sources themselves where the network allowed
it; the development container could reach GitHub but not kaikki.org, Leipzig or Ghent, so those points are marked.
Anything legal is for the owner to confirm (see "Blocked" in `docs/plan/STATUS.md`).

## Dictionary: Wiktionary via kaikki.org (chosen)

| | |
| --- | --- |
| What | German entries of the English Wiktionary, extracted by wiktextract: <https://kaikki.org/dictionary/German/> |
| File | `kaikki.org-dictionary-German.jsonl.gz` (about 98 MB gzip, about 1.1 GB JSONL, October 2026); fallback `kaikki.org-dictionary-German.jsonl` |
| Licence | Wiktionary text: CC BY-SA 4.0 (contributions before June 2023: CC BY-SA 3.0, adaptable under later versions) and GFDL. We use the CC BY-SA 4.0 option. wiktextract's code is MIT and is not redistributed. |
| Provides | lemma, part of speech, gender, plural, genitive, verb principal parts, auxiliary, inflection tables, IPA, English glosses, usage examples, case government notes |
| Not provided | translations into the other helper languages: English-Wiktionary entries for German words have no translation tables. Follow-up: merge `translations` from the German-Wiktionary extract (kaikki.org `dewiktionary`), which the normaliser already reads when present. |
| Note | Third-party projects report that kaikki.org marks the per-language endpoints as deprecated. If they disappear, the build can read the all-languages dump (`raw-wiktextract-data.jsonl.gz`, much larger); the reader already filters by `lang_code`. |
| Attribution | `LICENSE-DATA.md` next to the data; every entry links to its Wiktionary page (`source.sourceUrl`). |

## Frequency list (pluggable, owner confirmation pending)

The pipeline reads any list in three formats (`--freq-format counts | leipzig | ranked`), maps word forms to
lemmas through the inflection index, and ranks lemmas by summed counts. No frequency list is required: without one
there are no ranks, no rank-based levels and no proper nouns.

| Candidate | Licence as found | Fit for redistribution with CC BY-SA data | Verdict |
| --- | --- | --- | --- |
| **FrequencyWords** by Hermit Dave, `content/2018/de/de_50k.txt` (OpenSubtitles 2018), <https://github.com/hermitdave/FrequencyWords> | README (read 2026-10-19): "MIT License for code. CC-by-sa-4.0 for content." The `LICENSE` file is MIT (code). Built from OPUS OpenSubtitles 2018, whose data "may be used with attribution to OpenSubtitles" (as quoted in the wordfreq README). | Same licence as the dictionary data, so the combined files stay CC BY-SA 4.0. The lists are word counts, not subtitle text. Open point: the content licence is a two-line README statement. | **Default for builds, pending owner confirmation.** Attribution is in `LICENSE-DATA.md`. |
| **wordfreq** by Robyn Speer, <https://github.com/rspeer/wordfreq> | README (read 2026-10-19): code Apache 2.0, data CC BY-SA 4.0; includes Google Books Ngrams (own terms), SUBTLEX (redistributed with the authors' e-mail permission), OSCAR, Twitter, Reddit. The FAQ answers "Can I convert wordfreq to … a CSV file?" with "No" (attribution would get lost). Data frozen since 2024 (`SUNSET.md`). | Compatible on paper, but the author asks people not to extract the lists, and several upstream terms apply. Needs a msgpack reader and wordfreq's own tokenisation. | Not chosen. |
| **SUBTLEX-DE** (Brysbaert et al. 2011), crr.ugent.be | No open licence found; the site was not reachable from the development container. wordfreq's README says its author needed e-mail permission to redistribute it. | Unclear; would need the authors' permission. | Not chosen. |
| **Leipzig Corpora Collection** word lists, wortschatz.uni-leipzig.de | Not verified: the download site was not reachable from the development container. | Unclear until someone reads the current terms. | Not chosen yet. The reader supports the format (`leipzig`), so it can replace the default if the owner prefers it and the terms fit. |

## Level overrides (original)

`data/level-overrides.json` lists classroom vocabulary (weekdays, months, family, food, body, school objects,
colours) with a CEFR level. It is written for this project from everyday knowledge, not copied from a published word
list, and replaces the rank-based estimate for matching lemmas.

## Gold list (original)

`test/gold/gold-list.json`: 200 words with gender and plural, verb principal parts and auxiliary, prepositions' cases
and adjective comparison. Written by hand from standard German grammar; not taken from a textbook.

## Optional: Tatoeba

Example sentences with translations (licence to verify on tatoeba.org before use; not reachable from the development
container). Not used yet: the Wiktionary usage examples (one per entry, short) cover the WordPopover for now.
