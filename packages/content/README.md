# @dt/content

Course content for the app: the schemas of the files in `content/`, the compiler that turns them into code-split JSON
chunks, the runtime source that loads those chunks, and the one-off import of the legacy B2/C1 data.

**Owning workstream:** [WS-02 (Content and engine port)](../../docs/plan/workstreams/ws-02-content-port.md)

| Entry point | Runs in | What |
| --- | --- | --- |
| `@dt/content` | browser, Node | schemas and types (content files and chunks), `createFetchContentSource`, `createInlineContentSource`, `sanitizeHtml`, `examBand`; the B2/C1 generators (`createGenerators`, see below) |
| `@dt/content/compiler` | Node | `checkContent`, `buildChunks`, `packChunks`, `compileContentDir` (used by the build and by `pnpm content:check`) |
| `@dt/content/bundle` | browser | generated: all chunks in one ES module, for the single-file build |
| `@dt/content/ts-hooks` | Node | lets `node` run the workspace TypeScript directly (type stripping + `.js` → `.ts` resolution) |
| `@dt/content/parity`, `@dt/content/legacy-runtime` | Node, tests | the parity harness and the legacy vm runtime (used by `@dt/engine`'s parity tests) |

## Commands

```sh
pnpm --filter @dt/content build          # content/ → apps/web/public/content/ + packages/content/dist/bundle.js
pnpm content:check                       # validate content/ (pipelines/content-qa), readable errors, exit 1 on problems
pnpm --filter @dt/content import:legacy  # re-run the legacy import (rewrites content/** from legacy/src, then Biome-formats it)
pnpm --filter @dt/content import:generators  # re-run the one-off import of the generator data (src/generators/b2c1/data/)
pnpm --filter @dt/content parity         # legacy vs. port parity harness; rewrites parity-report.md, exit 1 on any difference
```

`pnpm build:web` and `pnpm build:single` run the content build first: `@dt/web` depends on `@dt/content`, so Turbo's
`^build` runs it. `packages/content/turbo.json` declares `content/**` as an input and `apps/web/public/content/**` as an
output, so a cache hit restores the generated files and any content edit invalidates the cache. `pnpm dev` does not run
it; run the build once (or after editing content) before `pnpm dev`.

## Files in `content/`

All files are JSON, validated strictly (unknown keys are errors). Collections are read in file-name order; where the
order matters it is stated below. Items whose v1 contract type has a `source` field carry it per item; other files have
one `source` for the whole file, which the compiler copies onto every item it emits.

| Path | Schema | Legacy origin |
| --- | --- | --- |
| `topics.json` | `TopicsFileSchema` (categories, topics) | `topics.js` (CATS, TOPICS with TMETA applied) |
| `levels/<lvl>/level.json` | `LevelFileSchema` | `kurs.js` (KURS.name, .book) |
| `levels/<lvl>/vocab.json` | `VocabFileSchema` (core word list per chapter) | `wortschatz.js` (VOC_RAW as written) |
| `levels/<lvl>/chapters/<lvl>-<NN>.json` | `ChapterSourceSchema` (a v1 `Chapter` without `vocabulary`) | `kurs.js` + `kd/*.js` |
| `scenarios/general.json`, `scenarios/chapters/<lvl>-<NN>.json` | `ScenarioFileSchema` (scenario **v1**) | `sprechen.js` + `kd/*.js` (SZ) |
| `scenarios/groups.json`, `scenarios/daily-questions.json` | groups, "Frage des Tages" | SZGROUPS, TAGESFRAGEN |
| `redemittel/<n>-<name>.json` | `RedemittelFileSchema` | `redemittel.js`, `redemittel-buch.js` |
| `grammar/<n>-<group>.json` | `GrammarFileSchema` (one group, its pages in order) | `grammatik.js` (RGRP, REF) |
| `exams/<name>.json`, `exams/bands.json` | `ExamSchema`, `ExamBandsFileSchema` | `70-exam.js`, `kasus.js` (EXR, SK, QUOTA) |

Other folders (`listening/`, `decks/`, …) belong to other workstreams; `content:check` only checks their JSON syntax.

### Stable keys and order (never reorder, only append)

The legacy app keyed progress by position, and the legacy import (task 2.7) maps that progress onto this content:

- **Chapter vocabulary** is built by the compiler exactly as legacy `VOC` was: the `vocab.json` list of the chapter, then
  every new lemma from the intro, the modules and the film. Entry ids are `<chapter id>#<index>` (`B2-1#0`); legacy
  vocabulary item keys are `wsa`/`wsd`/`wsr` + id.
- **Redemittel**: the position in the concatenation of `redemittel/*.json` is the legacy favourite key (`kt4-stars`).
- **Scenarios** keep their legacy ids; `general.json` comes first, then `chapters/` in order (legacy display order).
- **Reading results** are keyed `<chapter id>-<module index>` (`kt6-read`), so module order is fixed.
- **Kasus exam items** keep their legacy ids (`kasus0` … `pron97`).
- **Topic generators** are listed in legacy order, duplicates included (they weight the draw), because chapter practice
  refers to them by index (`generatorIdx`). Generator ids: `bank:<bankId>` for `bankMC` banks (item keys `<bankId>#<i>`),
  `vocab:<scope>` for `gVocab(scope)`, otherwise the legacy function name (`gPerfTiles`). Lane 2b ports them under these ids.

### Fields beyond contracts v1 (pending change requests)

Workarounds, documented in `src/schemas.ts` and requested in `docs/plan/contract-changes.md`:

- **CCR-004** legacy level "G" (Basis): stored as `level: "B1"` plus `basis: true` on topics and grammar pages; exams use the
  tier `"basis"`. Topics practised with a dedicated engine have `special: "kasus" | "pron"` and no generators.
- **CCR-005** `GrammarRef`, `RedemittelCategory` and `Redemittel` have no Zod schema in `@dt/core`; mirrors live here and a
  type test (`test/contract-types.check.ts`) keeps them identical. Grammar pages add `topicIds` and `bookChapter`.
- **CCR-006** `Module.title` and `Module.goal` (the chapter plan's module headings), `VocabEntry.pluralOnly` (legacy "nur Plural").

Scenarios are in the **v1** shape: the legacy fields under v2 names where they match (`situation`, `grammarFocus`,
`minWords`, `model`, `example`), plus `partnerRole`, `opening` and `points`, which WS-04 turns into `persona` and `goals`.
Exam definitions have no v1 contract yet; WS-10 extends `ExamSchema`.

Legacy deviations, all lossless and covered by tests: articles are only set on nouns (legacy computed one for every line
starting with der/die/das but only used it for nouns); grammar HTML is sanitised, which only quotes attributes
(`class=e` → `class="e"`).

## Compiled output

`apps/web/public/content/` (git-ignored, rebuilt on every build):

- `manifest.json`: `{ format: 1, version, chunks: { <id>: { file, sha256, bytes } } }`. `version` is a hash over all
  chunks; chunk files are named `<id>.<hash>.json`, so they can be cached forever.
- Chunks: `levels`, `topics`, `grammar`, `redemittel`, `exams`, `scenarios/meta`, and per level and chapter
  `chapter/<id>`, `vocab/<level>`, `scenarios/<level>`. `ChunkData<id>` gives the type of each.

Load them with the same API in every build:

```ts
import { createFetchContentSource } from "@dt/content";
const content = createFetchContentSource(`${import.meta.env.BASE_URL}content/`, (url) => fetch(url).then((r) => r.text()));
const chapter = await content.load("chapter/B2-3"); // typed as CompiledChapter
```

### Single-file build (decision)

The single HTML file is opened from `file://`, where `fetch` of neighbouring files is blocked, so it cannot use the chunk
folder. Decision: **the single-file build embeds the whole compiled content** as one ES module, `@dt/content/bundle`
(`dist/bundle.js`, about 0.9 MB of JSON before gzip; the legacy single file was 880 KB in total), and reads it through
`createInlineContentSource`, which serves the same chunks as the fetch source. Select the source with the build-time
constant so the web build never includes the bundle:

```ts
declare const __BUILD_TARGET__: string; // set by vite.config.ts / vite.singlefile.config.ts
export const content =
  __BUILD_TARGET__ === "single-file"
    ? createInlineContentSource(() => import("@dt/content/bundle"))
    : createFetchContentSource(`${import.meta.env.BASE_URL}content/`, (url) => fetch(url).then((r) => r.text()));
```

`vite-plugin-singlefile` inlines the dynamic import, so the content works offline with no request. A test imports the
generated module with plain Node and checks that both sources return identical chunks.

Known follow-ups outside this package: the PWA precaches only `js,css,html` by default, so the web app needs `json` in
the Workbox `globPatterns` (or runtime caching of `content/`) to have content offline; and Vite copies `public/` into
`dist-single/` as well, so the single-file folder also contains an unused `content/` copy (`publicDir: false` in
`vite.singlefile.config.ts` would drop it).

## Legacy import

`src/legacy-import/` runs `legacy/src/js/00-core.js`, `10-tables.js`, all of `legacy/src/data/` and `70-exam.js` in
order in a Node `vm` (like `legacy/build.mjs` concatenates them), with two snapshots inserted so that `VOC_RAW` and the
Redemittel lists are read as their files define them (legacy code extends both in place). `convert.ts` maps the objects
to the files above. `legacy/` is only read, never changed.

Tests (`test/legacy-port.test.ts`) load the legacy data the same way and compare it with the committed `content/`, using
expectations written against the legacy field names (not the converter): counts, order, a seeded random spot check of 20
entries (at least one of every kind), and the same comparison for all 1,670 entries.

## Generators (task 2.3)

`src/generators/b2c1/` ports every legacy generator, bank and deck to TypeScript on the `@dt/core` `Rng` (no
`Math.random`). Browser-safe. `src/generators/beginner/` belongs to WS-08.

```ts
import { createGenerators } from "@dt/content";
const set = createGenerators({ topics: topicsChunk.topics, vocabulary: [...vocabB2.entries, ...vocabC1.entries] });
const ex = set.draw("konj2", rng);          // legacy topic draw rnd(TOPIC[tp].g)() → Exercise
set.get("bank:k2b")?.byIndex?.(3, rng);     // a bank row for spaced repetition (key "k2b#3")
set.decks.toJSON();                         // deck state to persist (legacy kt4-decks); pass back as `decks`
```

- **Ids**: as in `content/topics.json` (`bank:<id>`, `vocab:<scope>`, legacy function names). The special topics have
  no generators there (CCR-004); `SPECIAL_GENERATORS` lists their draw lists: `kasus` → `kasus:phrase` (legacy
  `build`), `pron` → `bank:pron` (pronoun deck). "Meine Fehler" (`bank:mine`) belongs to `kasus` but is a separate
  mode, not part of the draw. Kasus settings (case/determiner/context filters, Fallen-Fokus): `genKasus(rng, { settings })`.
- **Keys** are the legacy ones (`<bank>#<i>`, `wsa`/`wsd`/`wsr` + vocabulary id, `prt|…`, `tr<i>` …). New keys only where
  legacy had none: `pron#<i>`, `mine#<i>`, `kasus|<template>|<noun>|<number>|<determiner>|<adjective>`.
- **Decks**: every row of a pool once before repeats (legacy `deckNext`), state in a `DeckStore`.
- **Data**: `data/*.ts` were imported once from the final values of the legacy constants (after `extra.js` and
  `buch-c1.js` ran) and are the source of truth now. Positions are part of keys: only append.
- **Exercise mapping** (`exercise.ts`): `t:"tl"` → `tiles`; `t:"mc"` that legacy lets the learner type and that has a
  gap → `gap`; every other `t:"mc"` → `choice`, including full-sentence items legacy lets the learner write (v1
  `rewrite` has no options for the choose mode legacy starts them with; CCR-020; `rewriteView(ex)` gives the rewrite
  form). "Meine Fehler" → `gap`, Kasus phrases → `kasus` (phrase shape `KasusPhraseData`, CCR-021). `lemmaHint` from
  legacy `h`. Legacy HTML (`<br>`, `<strong>`) becomes plain text.
- **Tags** carry what v1 has no field for: `mode:choose|type|write|tiles|speak-aloud` (legacy `modesFor` + Laut-Modus;
  the adaptive engine chooses among them), `full` (show the answer instead of filling the gap), `voc` (typing may
  leave out the article), `bank:<id>` (always tracked for spaced repetition). Options keep the legacy order with the
  answer first: views shuffle them for display, as legacy `renderItem` did.
- **Not here**: choosing among modes, the "recently seen" retry of `genItem`, requeue after mistakes, rounds and Elo
  (lane 2c, `packages/engine`).

### Parity harness

`src/parity/` runs the legacy files in a `vm` with `Math.random` fed from `createRng(seed)` and the port from a second
`createRng(seed)`; because the port draws in the legacy order with the legacy arithmetic, equal streams give equal
items, and a final read of both streams checks that both consumed the same count. The result is
[`parity-report.md`](parity-report.md) (generated; `test/parity.test.ts` fails if it is out of date): all 77 topics
(75 with generators + Kasus and Pronomen), 500 draws each, all 36 banks row by row, both decks, 7 Kasus settings
variants and 98 data constants, with zero differences.

