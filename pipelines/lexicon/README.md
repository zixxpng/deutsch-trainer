# pipelines/lexicon

Builds the offline German lexicon (WS-12, tasks 12.1–12.3): Wiktionary data from kaikki.org, normalised into the
`LexEntry` contract, an inflection index that maps every form to its lemmas, frequency ranks and level bands, packed
into small shards for lazy loading. The lookup client is `packages/lexicon`; the shard format both sides share is
`packages/lexicon/src/format.ts`.

**Owning workstream:** [WS-12 (Lexicon and dictionary data)](../../docs/plan/workstreams/ws-12-lexicon.md)

## Run it

The real build needs the kaikki.org extract (about 98 MB gzip) and, optionally, a frequency list. It runs in GitHub
Actions (`.github/workflows/lexicon.yml`, manual or on pushes to `ws-12/**` branches) and uploads the shards and
reports as an artifact. Nothing generated is committed. Locally (Node 22.18+ or 24, native TypeScript):

```sh
node pipelines/lexicon/src/cli/build.ts --kaikki kaikki.org-dictionary-German.jsonl.gz \
  --freq de_50k.txt --freq-format counts --out pipelines/lexicon/dist/lexicon
node pipelines/lexicon/src/cli/evaluate.ts      # gold list + lemma count (--enforce to fail below target)
node pipelines/lexicon/src/cli/check-shards.ts  # gzip budget and integrity
node pipelines/lexicon/src/cli/coverage.ts --titles pipelines/lexicon/eval/coverage-titles.json  # needs network
node pipelines/lexicon/src/cli/summary.ts       # Markdown summary of all reports
```

Outputs go to `pipelines/lexicon/dist/` (git-ignored): `lexicon/index.json`, `lexicon/shards/<key>.json`,
`lexicon/LICENSE-DATA.md`, and `report/*.json`.

`pnpm --filter @dt/lexicon-pipeline test` runs the unit tests on synthetic fixtures (`test/fixtures`, see its README).

## How it works

1. **Read** (`src/kaikki.ts`): stream the JSONL line by line (gunzip on the fly), pre-filter by part of speech and
   language, validate the used fields with Zod; malformed lines are counted, not fatal.
2. **Normalise** (`src/normalise.ts`, `src/forms.ts`): nouns, verbs, adjectives, adverbs, prepositions,
   conjunctions, pronouns; determiners, numerals, particles, interjections, contractions and abbreviations
   (indexed with and without the dot) as `other`; proper nouns as nouns without rank or level. Gender, plural (null = no plural), genitive from head-line forms,
   then the head expansion text, then the declension table. Verb principal parts and auxiliary likewise; separable
   prefix from the split present form; reflexive from the first sense; governed prepositions and cases from
   `+obj` templates, gloss notes and preposition categories; IPA; up to three short English glosses; one short usage
   example. Inflected-form and alternative-spelling pages only feed the index. Auxiliaries with a usage or region
   qualifier ("Northwest German colloquial sein") do not count, so `both` means both are standard.
3. **Assemble** (`src/assemble.ts`): ids `lemma:pos[:n]` (homographs numbered in source order), the inflection index
   (lowercase form → lemma ids; finite forms of separable verbs in split position as `[id, particle]`, resolved by the
   client only when the particle follows in the sentence), frequency ranks per lemma (a form's count is shared by the
   lemmas it can belong to), level bands (`src/level.ts`: A1 ≤ 1,000, A2 ≤ 2,500, B1 ≤ 5,000, B2 ≤ 10,000, C1 beyond;
   closed word classes one band easier; `data/level-overrides.json` wins).
4. **Shard** (`src/shard.ts`): key = first two letters of the folded spelling (ä→a, ß→ss), split one letter deeper
   where a shard would exceed 200 KB gzip; entries go by lemma, forms by spelling. `index.json` lists keys, sizes,
   a prefetch order (shards covering the most running text) and the attribution.

## Acceptance (checked in the workflow)

| Check | Target |
| --- | --- |
| Lemmas | ≥ 30,000 |
| Gold list (`test/gold/gold-list.json`, 200 words) | gender and plural ≥ 98 %, verb forms ≥ 97 % |
| Shards | each ≤ 200 KB gzip; index, files and references consistent |
| Coverage (`eval/coverage-titles.json`, 25 Klexikon + 25 Wikipedia articles) | ≥ 95 % of word tokens resolve, using the lookup client (`@dt/lexicon`: inflection index, separable verbs in their sentence, compounds) |

The coverage CLI runs the real client from `packages/lexicon` under Node's type stripping; `src/node/resolve-ts.ts`
maps its bundler-style `.js` imports to the `.ts` files.

Sources and licences: [SOURCES.md](SOURCES.md). Data licence notice shipped with the data: [LICENSE-DATA.md](LICENSE-DATA.md).
