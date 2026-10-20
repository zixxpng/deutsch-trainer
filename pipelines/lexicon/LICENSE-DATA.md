# Lexicon data licence

This notice travels with the built lexicon data (`index.json`, `shards/*.json`). It covers the data files only.
The application code of Deutsch-Trainer is licensed separately (see `LICENSE` in the repository root); using the
data in the app does not put the app code under these terms.

## Licence

The lexicon data is licensed under the **Creative Commons Attribution-ShareAlike 4.0 International licence
(CC BY-SA 4.0)**: <https://creativecommons.org/licenses/by-sa/4.0/>.

You may share and adapt the data for any purpose, including commercially, provided that you:

- **give attribution**: credit the sources listed below, link to the licence, and indicate if you changed the data;
- **share alike**: distribute your adaptations of the data under CC BY-SA 4.0 (or a compatible licence);
- add no legal terms or technological measures that restrict others from doing what the licence permits.

The data is provided as is, without warranties.

## Sources and attribution

1. **Wiktionary** (English edition, German entries), by the Wiktionary contributors,
   <https://en.wiktionary.org/>. Text available under CC BY-SA 4.0 (contributions before June 2023 under CC BY-SA 3.0,
   which allows adaptations under later versions) and the GNU Free Documentation Licence. Each entry links to its
   Wiktionary page (`source.sourceUrl`), where the full list of authors is available in the page history.
2. **wiktextract / kaikki.org** (Tatu Ylonen), <https://kaikki.org/dictionary/German/>, which extracted the
   machine-readable data from Wiktionary. Ylonen, T. (2022): *Wiktextract: Wiktionary as Machine-Readable Structured
   Data*. LREC 2022, pp. 1317–1325.
3. **Frequency ranks and level estimates**, when present (`frequencyRank`, `level`), are derived from the frequency
   source named in `index.json` (`sources`). The default build uses *FrequencyWords* by Hermit Dave,
   <https://github.com/hermitdave/FrequencyWords>, content licensed CC BY-SA 4.0, generated from the OpenSubtitles 2018
   corpus (<http://opus.nlpl.eu/OpenSubtitles2018.php>, data originating from <https://www.opensubtitles.org/>).
   *Pending owner confirmation (STATUS.md, Blocked); builds made before that confirmation are for evaluation only.*
4. **Level overrides** (`pipelines/lexicon/data/level-overrides.json`) are original to Deutsch-Trainer.

## Changes made

The data was converted and abridged by the Deutsch-Trainer lexicon pipeline (`pipelines/lexicon`): entries were
filtered by part of speech; gender, plural, genitive, verb principal parts, auxiliary, separable prefix, reflexive
use, governed cases, IPA, up to three short English glosses and one usage example were selected and normalised;
inflected forms were collected into a lookup index; frequency ranks and estimated CEFR levels were added; and the
result was split into shards.
