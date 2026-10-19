# WS-02 Content and engine port

**Wave** 1 · **Size** XL · **Lanes** 4 (2a static data, 2b generators and parity, 2c adaptive engine, 2d Kurs/Üben/Grammatik UI)
**Owns** `packages/content` (except `generators/beginner/`), `packages/engine`, `content/levels/b2`, `content/levels/c1`, `content/redemittel`, `content/grammar`, `apps/web/src/features/{kurs,ueben,grammatik}`, `pipelines/content-qa`, legacy import logic (`packages/content/src/legacy-import`)
**Depends on** WS-00 (contracts); WS-01 components for lane 2d; WS-03 `Grader` (stub until ready) · **Unblocks** Gate 1, WS-07 (chapter decks), WS-08 (patterns), WS-10

## Goal

Everything the current app can do runs in the new app, from typed content files and tested TypeScript modules,
and existing progress can be imported. Nothing is lost: item keys stay stable so spaced repetition continues.

## Inventory (legacy → new)

| Legacy | New |
| --- | --- |
| `src/data/kasus.js`, `verben.js`, `satzbau.js`, `extra.js`, `buch-b2.js`, `buch-c1.js`, `decks-pronomen.js` | generators and banks in `packages/content/src/generators/b2c1/*` |
| `topics.js` (TOPICS, TMETA, CATS) | `content/topics.json` (+ generator ids) |
| `kurs.js` + `kd/*.js` (20 chapters) | `content/levels/{b2,c1}/chapters/*.json` (`Chapter`) |
| `wortschatz.js` (VOC_RAW + KD words) | chapter `vocabulary` + `content/levels/*/vocab.json` |
| `sprechen.js` + KD scenarios (112) | `content/scenarios/*.json` (v1 shape; WS-04 upgrades to v2) |
| `redemittel.js`, `redemittel-buch.js` | `content/redemittel/*.json` |
| `grammatik.js` (52 REF pages) | `content/grammar/*.json` (`GrammarRef`, body as sanitised HTML or MDX) |
| `70-exam.js` exam definitions | `content/exams/*.json` (WS-10 extends) |
| `42-adapt.js` (Elo, modes, Leitner, rounds, placement) | `packages/engine` (Elo, mode choice, rounds); SRS moves to WS-07's FSRS |
| `localStorage` keys `kt3-*` … `kt6-*`, backup text format | `legacy-import` → `LearningEvent[]` + `LearnerState` |

## Tasks

**2.1 Content compiler** (lane 2a)
- `packages/content` loads `content/**` files, validates with `@dt/core` schemas, and emits versioned, code-split JSON
  chunks per level and chapter into `apps/web/public/content/` at build time (plus a manifest with hashes).
- Acceptance: `pnpm content:check` validates everything and fails with a readable message on any schema error.

**2.2 Port static data** (lane 2a)
- Convert chapters, vocabulary, scenarios, Redemittel, grammar pages, topics and exams from the legacy JS objects into JSON files
  (write a one-off converter script that executes the legacy data files in a Node `vm` and serialises them).
- Acceptance: counts match legacy (20 chapters, 112 scenarios, 52 grammar pages, all vocabulary lines, all Redemittel); spot check of 20 random entries.

**2.3 Port generators with parity tests** (lane 2b)
- Port every generator to TypeScript taking `Rng`, returning `Exercise` (map legacy `t:"mc"` → `choice`/`gap`, `t:"tl"` → `tiles`,
  full-sentence items → `rewrite`, add `lemmaHint` from legacy `h`).
- Keys: keep legacy keys (`id+"#"+i` for banks, generated keys unchanged) so imported progress matches.
- Parity harness: load the legacy bundle in Node with a seeded `Math.random`, generate 500 items per topic in both, compare answers,
  options and keys. Banks: 100 % identical. Generators: identical structure; differences listed and justified.
- Acceptance: parity report committed (`packages/content/parity-report.md`); all 75 topics covered.

**2.4 Adaptive engine** (lane 2c)
- Port Elo ratings (`LVBASE`, `MODEOFF`, target success ≈ 0.72), mode choice (choose → type → write) and its eligibility rules,
  round logic (10 items, due items mixed in, summary data), Kasus auto mode, placement logic (to be extended by WS-10).
- Pure functions over `LearnerState` + `LearningEvent`; `selectNext(topic, state, rng)`; skill-aware (each topic maps to a skill).
- Acceptance: unit tests reproduce legacy behaviour on fixed seeds; coverage ≥ 80 %.

**2.5 Exercise player and Üben** (lane 2d)
- Renderers for `choice`, `gap` (choose and type), `tiles`, `rewrite` (write, compare, self-assess until WS-03 AI is ready), Kasus modes, pronoun drills.
- Üben hub: topics by level with mastery, Gemischt, Wiederholen (due), rounds with summary, rule sheet, "Laut-Modus".
- All answers go through the `Grader` interface (stub = current legacy logic: normalisation, typo rule, accepted variants).
- Acceptance: Playwright runs a full round in each mode; keyboard shortcuts (1–4, Enter) work.

**2.6 Kurs and Grammatik views** (lane 2d)
- Level switcher (A1–C1; A1–B1 empty until WS-08), chapter list with progress, chapter page (intro, modules with reading quiz,
  vocabulary, scenarios, grammar points with practice buttons, portrait, film, exam, strategy), grammar reference with search and level filter.
- Acceptance: visual parity with legacy content; reading quiz records `lesen` events.

**2.7 Legacy import** (lane 2c)
- Parse the backup text (Statistik und Einstellungen → Sicherung erstellen) and raw `kt*` key dumps: stats → initial ratings and event summary,
  `kt6-rating` → ratings, `kt6-items` → SRS seeds (hand to WS-07 migration), `kt6-sz` → scenario history, `kt6-read` → reading results, stars, settings.
- UI: Profil → "Daten aus der alten Version übernehmen" (paste or file). WS-09 later also imports from the claude.ai artifact.
- Acceptance: importing the owner's real backup reproduces mastery per topic within ±2 percentage points.

**2.8 Content QA script** (lane 2b)
- `pipelines/content-qa`: generates N items per topic and flags duplicates, missing explanations, options equal to each other,
  answers not among options, ambiguous typed answers (same gap answerable by several options), level-inappropriate length.
- Outputs a report; feeds the WS-03 gold set and the nightly AI check (WS-11).
- Acceptance: runs in CI (`content:check`) in under 2 minutes; current issues triaged.

## Tests

Parity harness, engine unit tests, schema validation, Playwright smoke for Kurs, Üben, Grammatik.

## Definition of done (contributes to Gate 1)

All legacy practice works in the new app; parity report accepted; legacy import tested with a real backup.

## Kickoff prompt

```
You are implementing WS-02 (Content and engine port), lane <2a|2b|2c|2d>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md, contracts.md and workstreams/ws-02-content-port.md.
The legacy source is in legacy/src. Port, don't redesign: keep content, keys and behaviour identical unless
the brief says otherwise. Lane 2a: tasks 2.1–2.2. Lane 2b: 2.3 and 2.8. Lane 2c: 2.4 and 2.7.
Lane 2d: 2.5–2.6 using packages/ui components (ask WS-01 for missing ones via STATUS.md).
Commit the parity report with your PR.
```
