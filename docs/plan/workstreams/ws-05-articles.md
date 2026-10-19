# WS-05 Daily articles (Lesen)

**Wave** 2 (5a can start in Wave 1) · **Size** L · **Lanes** 4 (5a source adapters, 5b leveling and exercises, 5c daily feed Action, 5d reader UI)
**Owns** `packages/daily/src/articles`, `packages/ai/prompts/reading`, `pipelines/daily-feed` (articles step and workflow), `apps/web/src/features/lesen`, `evals/articles`
**Depends on** WS-12 lexicon (glossary, tap-to-define, rare-word metrics), WS-09 `NativeBridge` (CORS-free fetch in apps), WS-03 (grading), WS-01 components · **Unblocks** WS-10 (reading in the plan)

## Goal

Fresh texts every day at every level (A1–C1) from different websites, built **on the device** (no server), with reading
tools and exercises that work without AI. Full text only where the license allows it.

## Source tiers

| Tier | Shown in the app | Sources (verify each in 5.1) | Web build can fetch? | Levels |
| --- | --- | --- | --- | --- |
| Full text | text in the reader, with attribution and license | MiniKlexikon (CC BY-SA), Klexikon (CC BY-SA), German Wikipedia "Artikel des Tages" via the Wikimedia feed API (CC BY-SA), German Wikinews (CC BY 2.5), public-domain literature (Wikisource) | yes (MediaWiki/Wikimedia APIs allow CORS, `origin=*`) — verify per wiki | A1–A2, A2–B1, C1, B1–C1, C1 |
| Teaser | headline, short teaser, level estimate, link to the original; tasks after reading | nachrichtenleicht.de, DW (Nachrichten, Top-Thema, Langsam gesprochene Nachrichten), tagesschau.de (≤ 60 requests/hour, no republication), ZDFheute, SRF, ORF | mostly no (no CORS) → apps fetch directly; web build uses the optional daily feed | A2–C1 |
| Own texts | original texts written for the platform | owner decision 6, off by default | — | A1–B2 |

Never store or show the full text of a teaser-tier article. Respect each source's terms and rate limits; identify the app in the user agent where the platform allows it.

## How a day's reading is built (same code on the device and in the Action)

```
candidates ─► extract (full tier) ─► dedupe ─► level ─► glossary ─► exercises ─► select ─► cache
SourceAdapters  Readability / MediaWiki  URL + simhash  metrics   lexicon     deterministic   rules     IndexedDB
                                                                                (AI questions optional, on demand)
```

- **Apps**: run the pipeline on first open each day (and on "Neue Texte laden"), fetching all sources via native HTTP.
- **Web build**: fetch CORS-friendly sources directly; merge teasers from the optional daily feed (`data/daily/latest.json`); if offline, show cached days.
- **Daily feed Action** (optional, free): runs the same package in Node and publishes the JSON for the web build.

## Tasks

**5.1 Source adapters** (5a) — `packages/daily/src/articles/sources`
- One `SourceAdapter` per source (contracts section 9) with `cors` flag. Wikipedia: Wikimedia featured feed (`/feed/v1/wikipedia/de/featured/{yyyy}/{mm}/{dd}`, field `tfa`),
  fallback to previous days. Klexikon/MiniKlexikon: MediaWiki API, rotate through categories, skip used ones. Teaser sources: RSS/Atom feeds.
- `pipelines/daily-feed/SOURCES.md`: license, terms, rate limits, CORS status per source (tested).
- Acceptance: for a given date, ≥ 20 candidates across ≥ 6 sources in Node and in the desktop app; web build gets ≥ 3 full-text candidates on its own.

**5.2 Extraction and cleanup** (5a)
- Full tier: MediaWiki parse API or Readability on DOMParser (browser) / linkedom (Node); remove references, tables, infoboxes; Wikipedia intro + up to two
  sections (~600–900 words) with "Weiterlesen auf Wikipedia"; Markdown output; attribution string.
- Acceptance: 20 sample extractions read cleanly in both runtimes.

**5.3 Level estimation without AI** (5b)
- Metrics: Wiener Sachtextformel, average sentence length, share of words beyond frequency ranks 2,000 and 5,000 (WS-12), subordinate clause rate,
  average compound length. A small logistic model or thresholds fitted on labelled samples (MiniKlexikon ≈ A1–A2, Klexikon ≈ A2–B1, nachrichtenleicht
  teasers ≈ A2–B1, DW Top-Thema ≈ B1, Wikipedia ≈ C1); coefficients committed as JSON.
- Acceptance: on 100 labelled texts, ≥ 75 % within ±1 level; model runs in < 20 ms per text.

**5.4 Glossary and exercises without AI** (5b)
- Glossary: 8–12 words above the learner's band, with article, plural, short meaning in the helper language (lexicon), example from the text.
- Exercises (full tier only): gap-fill of glossary words (first-letter hints), article/adjective-ending gaps in noun phrases (lexicon-checked),
  preposition gaps, word-order tiles from short sentences, "Welches Wort passt?" choice from glossary. Every item validated (one unambiguous answer).
- Teaser tier: generic tasks after reading on the original site (3-sentence summary, new words to save, self-rating).
- Acceptance: content QA script finds < 2 % ambiguous items on 30 articles.

**5.5 AI extras (optional, on the device)** (5b)
- `articleQuestions` (4–6 comprehension questions: choice, richtig/falsch, one open) and `summaryFeedback`, generated on demand with the learner's provider,
  cached per article. Prompt in `packages/ai/prompts/reading`.
- Acceptance: on 30 articles, a reviewer (Claude Code subagent during development) rates ≥ 90 % of questions answerable and unambiguous for the recommended models.

**5.6 Selection** (5b)
- Daily set: ≥ 2 items per level band (A1–A2, B1, B2, C1) when available, ≥ 3 different sources, topic variety, no repeats within 60 days,
  1–3 "Heute für dich" picks at the learner's level ± 1 weighted by interests.

**5.7 Daily feed Action** (5c)
- `.github/workflows/daily-feed.yml` (cron 04:00 UTC): runs `pipelines/daily-feed` (Node), writes `data/daily/<date>.json` and `latest.json` (+ WS-06 videos step),
  validates with `DailyFeedSchema`, publishes to GitHub Pages; keeps 30 days. No secrets needed (optional `YOUTUBE_API_KEY` for WS-06).
- Acceptance: a week of green runs; output ≤ 1 MB per day.

**5.8 Reader UI** (5d)
- Lesen home: "Heute für dich", filters (level, topic, source, length), archive (cached days), saved.
- Reader: Literata, adjustable size, ≤ 68 characters per line; glossary words marked; tap a word → WordPopover (WS-12, inflected forms, "+ Karteikarte");
  tap-and-hold a sentence → read aloud (browser TTS) and translate (Chrome Translator API or AI provider, if available); attribution footer.
- Teaser card: headline, teaser, source, level, "Im Original lesen" (`openExternal`), then the tasks.
- After reading: exercises (WS-03 grading), AI questions if available, "Schreib darüber" → Sprechen writing task; `lesen` events.
- Offline: last 14 days cached.
- Acceptance: Playwright flow (open, tap word, exercises) passes with mocked sources; tap-to-define hit rate ≥ 90 % on inflected words.

## Tests

Adapter tests with recorded fixtures (no live calls in CI), extraction snapshots, leveling eval, exercise QA, Playwright reader flow.

## Definition of done (Gate 2)

Daily reading works in the desktop app (all sources) and in the web build (full-text sources + feed); a week of feed runs green; licensing documented and shown.

## Kickoff prompt

```
You are implementing WS-05 (Daily articles), lane <5a|5b|5c|5d>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md (content rules), contracts.md (Article, SourceAdapter, DailyFeed, NativeBridge)
and workstreams/ws-05-articles.md. No server: the pipeline runs on the device (apps fetch via NativeBridge) and optionally
in a GitHub Action. Everything must work without AI; AI questions are an on-demand extra. Full text only for open-license
sources. Lane 5a: 5.1–5.2. Lane 5b: 5.3–5.6. Lane 5c: 5.7. Lane 5d: 5.8.
```
