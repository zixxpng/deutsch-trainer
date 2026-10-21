# Status board

Each workstream edits only its own row and adds to "Blocked". The coordinator updates gates and owner decisions.

## Gates

| Gate | Meaning | Status |
| --- | --- | --- |
| G0 | Monorepo builds, CI green, contracts v1, legacy unchanged, single-file build works | done (2026-10-19): CI green and merged with [PR #2](https://github.com/zixxpng/deutsch-trainer/pull/2) |
| G1 | New web app matches legacy (Kurs, Üben, Grammatik, basic Heute); design approved; backup/restore works; AI adapters tested with one local and one free cloud provider; grader core passes | not started |
| G2 | All new features complete behind flags; daily engine works on device and as GitHub Action; evals pass for recommended free models; A1–B1 reviewed (if books provided) | not started |
| G3 | Release: web app on GitHub Pages, desktop and Android builds on GitHub Releases, accessibility and performance budgets, user guides | not started |

## Workstreams

| WS | Name | Wave | Lanes | Status | Branch / PR | Blocked by | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [WS-00](workstreams/ws-00-foundation.md) | Foundation and contracts | 0 | 1 | done | ws-00-foundation, [PR #2](https://github.com/zixxpng/deutsch-trainer/pull/2) (merged) | | 0.1–0.9 done. Legacy byte-identical; contracts v1.0.0 with schema/type parity checks (CCR-001–003); contract test suites in `@dt/platform/contract` and `@dt/ai/contract`; router built from the feature registry; Playwright + axe smoke and review screenshots in CI. Tauri skeleton builds and opens the web app on Linux (not in CI until WS-09b) |
| [WS-01](workstreams/ws-01-design-system.md) | Design system, shell, navigation | 1 | 2 | in review | ws-01/tokens, ws-01/components (stacked), ws-01/comfort, ws-01/motion (stacked) | G0 | 1.1 tokens + self-hosted fonts (from 1.8): Tailwind v4 theme without the default palette, light/dark with a `data-theme` hook, WCAG AA enforced by a unit test (53 pairs × 2 themes). 1.2: all listed components on React Aria + gallery at `/dev/ui` (unlinked, lazy, axe-clean light/dark). Lane 1b, ws-01/shell (stacked on ws-01/components): 1.3 shell (5 tabs + header on phones/tablets, rail with secondary items from 1024 px, section sub-nav, Profil menu, session mode, ⌘K search over `FeatureManifest.search`, heading focus, skip link, scroll restoration, history-aware back) and 1.5 page templates in `@dt/ui`; every feature ≤ 2 taps (e2e). IA derived from feature ids until CCR-010. ws-01/pwa (stacked on ws-01/shell): rest of 1.8: manifest + icons from the "de" mark, service worker precaching fonts and `public/content/**/*.json`, offline reload (e2e), prompt-based "Neue Version verfügbar", offline badge, install hook + InstallCard for WS-09, single file without `public/`, bundle budgets as an e2e gate (initial JS 146 KB gzip), Lighthouse CI on demand. Feature lanes: please load page components with `lazyRouteComponent` (see packages/ui README). ws-01/comfort: 1.6 comfort settings (Farbschema, Schriftgröße S–XL, Bewegung System/Aus, hoher Kontrast with AAA-text token palettes in light and dark, wider letter spacing), instant, stored in the platform settings table (key `comfort`) with a localStorage mirror and a pre-paint script (no flash, single file too); e2e every option light/dark + axe, XL at 360 px on every page. **WS-09: place `<ComfortSettings />` from `apps/web/src/app/ComfortSettings.tsx` in Profil → Einstellungen (`headingLevel` 2 or 3); call `comfortStore.reset()` in "Alle Daten löschen" and `comfortStore.load()` after a backup restore; reuse `getPlatform()` from `apps/web/src/app/platform.ts` instead of opening a second platform.** Manual VoiceOver/TalkBack pass pending (owner device). ws-01/motion (stacked on ws-01/comfort): 1.4 page transitions (View Transitions API on `<main>`, fade fallback), `List stagger` on first load only, `FeedbackPanel` pop/nudge, flashcard flip, phone sheet drag-to-dismiss; 120–280 ms from tokens; e2e proves nothing moves with reduced motion (system and comfort setting); 60 fps on a mid-range Android is a manual check still to do. Also fixed: external `Link` hrefs no longer pass through the router. 1.7, 1.9 open |
| [WS-02](workstreams/ws-02-content-port.md) | Content and engine port | 1 | 4 | in review (2a, 2b, 2c, 2d) | ws-02/content-compiler, ws-02/generators, ws-02/engine, ws-02/player, ws-02/views (stacked) | G0 | 2a: 2.1–2.2 done: content compiler (chunks + manifest, single-file bundle), `content:check` with readable errors, legacy data ported to `content/` (counts and 1,670 entries checked against legacy); CCR-004–006 pending. 2b: 2.3 done: all generators, banks and decks ported to `Rng` → `Exercise` (`createGenerators`), parity harness: 77/77 topics, 36/36 banks, 0 differences (`packages/content/parity-report.md`); 2.8 done: content QA in `content:check` (~1.5 s, `pipelines/content-qa/report/`), findings triaged in `allowlist.json`; CCR-020–021 pending. 2c: 2.4 done: `@dt/engine` (Elo, mode choice, rounds with due items, requeues, Gemischt, Wiederholen, Kasus auto mode, placement, progress helpers; Leitner behind `ReviewScheduler` for WS-07's FSRS; answers as `LearningEvent`s, state = `replay(events)`), legacy parity in a vm on fixed seeds: ~9,400 selections and ~8,600 answers, 0 differences (one listed legacy bug kept fixed), 98 % line coverage; 2.7 logic done in `packages/engine/src/legacy-import` (backup text, key dump, sync document → events + state pieces + SRS seeds for WS-07; German errors): synthetic backup reproduces mastery per topic exactly, real-backup check pending (opt-in test, see engine README); CCR-022 pending. 2d (ws-02/player): 2.5 done: Üben hub (topics by level with mastery, Gemischt, Wiederholen, Prüfung link, "Jetzt dran", level filter) and sessions on `SessionLayout` (rounds of 10, summary, rule sheet with grammar link, Laut-Modus, Kasus modes + settings, pronoun drill, chapter practice via `?sub=&von=`); renderers for choose, type, write (compare + honest self-assessment), tiles, Laut-Modus and the five Kasus modes, options shuffled with the session Rng; every typed or chosen answer through `@dt/grader` (player rules in `@dt/engine` `player.ts`: model answers of all 75 topics graded right in every presentation), shown in the `FeedbackPanel` shell (one mapping in `features/ueben/player/common.tsx` for WS-03 to swap); `LearningEvent`s, seen keys and deck positions persisted via a lazy `createWebPlatform()` wrapper (`features/ueben/data/storage.ts`, same DB, to be swapped for WS-09's `getPlatform()`); keyboard 1–4/Enter, umlaut bar. e2e: a full round per mode (choose, type, write, tiles, Kasus?), reload keeps progress, axe light/dark, 360 px. Bundles: initial 150 KB gzip (unchanged), session 46 KB, generator kit 67 KB. ws-02/views: 2.6 done: Kurs (`/kurs`, `/kurs/<chapter id>` in `MasterDetail`: level switcher A1–C1 with an honest empty state for A1–B1 until WS-08, "Weiter mit Kapitel", chapter list with progress; chapter page with Auftakt, modules with reading quiz (records `lesen` events in the legacy-import shape), module words, tasks and Redemittel, grammar points with practice links into Üben (`?sub=&von=`, "Beenden" returns to the chapter) and the full rule, vocabulary with "Wörter üben", portrait and film, exam and strategy, previous/next) and Grammatik (`/grammatik` with search and level filter, `/grammatik/<refId>` in `ReaderLayout`, sanitised HTML rendered again through the allowlist, course links and practice; `FeatureManifest.search` feeds ⌘K). **Interim owner of `features/heute` until WS-10**: basic Heute (due reviews, weiter üben, Kurs fortsetzen, today's work). e2e: smoke + axe light/dark + 360 px for every new route, reading quiz persisted across reload, global search finds grammar pages. Content shown as ported (owner decisions below pending) |
| [WS-03](workstreams/ws-03-grader.md) | Grading and correction engine | 1–2 | 4 | in review | ws-03/grader-core, ws-03/grader-rules (merged); ws-03/feedback-ui (3d) | | 3a done (3.1–3.6 + deterministic gold set, 820 items A1–C1). L0–L2: verdict accuracy 99.8 %, false "wrong" 0.0 %, tag accuracy 91.9 %. L0–L3 with fixture lexicon: 100 % / 0.0 % / 100 % (in-sample). CCR-030. 3d: 3.11 feedback UI (`GradeFeedback` in features/feedback, drop-in for `FeedbackPanel`; highlights + popovers, word diff, Warum?, rubric bars + self-check, AI label slot) and 3.9 without AI (self appeal as event, "Fehler melden" issue link); demo `/dev/feedback` with live grader output for gold-set answers; CCR-031 |
| [WS-04](workstreams/ws-04-rollenspiel.md) | Rollenspiel 2.0 | 2 | 4 | not started | | G1, WS-09a adapters | |
| [WS-05](workstreams/ws-05-articles.md) | Daily articles | 2 | 4 | not started | | G1, WS-12 | 5a may start in Wave 1 |
| [WS-06](workstreams/ws-06-listening.md) | Listening: daily YouTube shuffle | 2 | 4 | not started | | G1 | 6a may start in Wave 1 |
| [WS-07](workstreams/ws-07-flashcards.md) | Flashcards, Anki import, FSRS | 2 | 4 | not started | | G1, WS-12 | 7a and 7b may start in Wave 1 |
| [WS-08](workstreams/ws-08-beginner-levels.md) | Beginner levels A1–B1 | own clock | 5 | waiting for books | | Owner decision 4 (books) | Procedure ready: guides/book-extraction.md |
| [WS-09](workstreams/ws-09-platform.md) | Device platform: storage, backup, AI setup, apps | 1 and 3 | 2 | in review | ws-09/storage-backup (9.1, 9.2), ws-09/ai-adapters (9.3, stacked), ws-09/profil (9.4, 9.5) | G0 | 9a: Dexie store (100k events: Heute load ≈ 10 ms in Node), backup/restore (JSON or zip, keys opt-in), AI adapters (Gemini default, OpenAI-compatible, Ollama, Chrome Translator) with documentation-based fixtures; CCR-007/008 pending. 9.4/9.5 on ws-09/profil: Profil (level, goals, interests, helper language, minutes, comfort slot for WS-01, install card), KI einrichten (Ohne KI, local, OpenRouter PKCE, own key; mocked e2e), Daten und Sicherung (storage + persist, backup download/share, restore merge/replace, legacy import, delete all), licences page, `translate` task (prompt translate/v1). **App-level platform for other lanes: `apps/web/src/platform/` (`getPlatform()`, `usePlatform()`, `useSetting()`, `useLearnerState()`, `getAIClient()`, `translateText()`, learner profile `PROFILE_KEY`; see its README).** Comfort settings slot: WS-01 please export `ComfortSettings` (props `{ headingLevel?: 2 | 3 }`) and replace the `data-slot="comfort-settings"` placeholder in `features/profil/ProfilPage.tsx`. Backup reminder card for Heute: `BackupReminder` in `features/profil/BackupReminder.tsx`. Live provider check for Gate 1 pending; Pages deploy needs decision 3 |
| [WS-10](workstreams/ws-10-learner-model.md) | Learner model, Heute, onboarding, exams | 3 | 3 | not started | | G2 | 10.1 may start in Wave 2 |
| [WS-11](workstreams/ws-11-launch.md) | Quality, legal, release | 3 | 2 | not started | | G2 | 11.1 and 11.5 start in Wave 2 |
| [WS-12](workstreams/ws-12-lexicon.md) | Lexicon and dictionary data | 1 | 2 | in review | ws-12/lexicon-build, ws-12/lookup-client | | 12.1–12.3 (gold list, build pipeline, inflection index, shards) and 12.4 (lookup client, IndexedDB cache, compounds, separable verbs); real-data numbers from the "Lexicon build" workflow, nothing generated committed |

## Owner decisions

| # | Decision | Default until decided | Decided |
| --- | --- | --- | --- |
| 1 | Free AI providers to support first | Gemini (Google AI Studio free tier) default; local, OpenRouter, Groq, Mistral as alternatives | yes (2026-10-19): not aimed at EU users, Gemini allowed |
| 2 | Builds | Web app (GitHub Pages) + desktop app + Android app; single HTML file as portable extra | |
| 3 | Make the repository public (free GitHub Pages and Actions) | Stay private until Gate 3; use CI artifacts and the single-file build meanwhile | |
| 4 | A1–B1 textbooks (PDFs in `books/`) | — (WS-08 waits; procedure ready) | |
| 5 | Helper languages | English first | |
| 6 | AI news digests (own texts from news facts) | Off | |
| 7 | Recommended Anki decks shown in the app | WS-07 proposes a list for approval | |
| 8 | Personal claude.ai edition | Keep the current artifact; evaluate a new edition in WS-09 (9.10) | |
| 9 | Impressum for the public web page | Owner checks; placeholders until then | |

## Owner setup checklist (all free, all optional until the gate that needs them)

- [ ] For evals: a free Google AI Studio key (plus optionally a local model or other free keys), stored only locally, never committed
- [ ] Optional: free YouTube Data API key as a GitHub secret (adds video durations to the daily feed)
- [ ] When ready to publish: make the repository public and enable GitHub Pages
- [ ] For app updates: a Tauri updater signing key (generated free; private key as a GitHub secret)
- [ ] A1–B1 textbook PDFs in `books/` when available

## Blocked

_Add entries as `WS-NN: question (date)`._

- WS-02: The ported B2/C1 course follows the textbook series "Aspekte neu B2/C1" (legacy `kurs.js`, `kd/*.js`,
  `wortschatz.js`, `redemittel-buch.js`, now `content/levels/*`, `content/redemittel/2-kapitel.json`): chapter, module and
  strategy titles, the book name and portrait/film subjects look taken from the book, module summaries describe the
  book's texts, and the word lists follow its chapters (definitions reworded). Ported unchanged as briefed. Keep as is,
  rename the headings, or rewrite before the repository or the app goes public? Not blocking WS-02. (2026-10-19)
- WS-02: "Meine Fehler" (legacy `MINE` in `kasus.js`, now `packages/content/src/generators/b2c1/data/kasus.ts`) is the
  owner's own error log: 30 first-person sentences that may describe the owner (first semester at a technical
  university, living in Freiberg, a visa appointment at the Ausländerbehörde, "Ich gehöre keiner Religion an"). Ported
  unchanged for parity (it is already in `legacy/`). Keep it in the repository and the app
  for everyone, keep it only in the personal edition, or replace it with neutral sentences before going public?
  Not blocking. (2026-10-20)
- WS-02: To close task 2.7 the owner's real legacy backup is needed once: in the old app, Statistik und Einstellungen →
  Sicherung erstellen → Kopieren, save the text as a file outside the repository, then run the opt-in check in
  `packages/engine/README.md` ("Legacy import"). The file is personal data and must never be committed. Not blocking.
  (2026-10-20)
- WS-12: may the shipped lexicon use FrequencyWords (Hermit Dave, OpenSubtitles 2018) for frequency ranks and levels? Its README says "CC-by-sa-4.0 for content" (the LICENSE file is MIT for the code); that matches the CC BY-SA Wiktionary data. Leipzig and SUBTLEX-DE could not be verified or lack an open licence; evaluation in `pipelines/lexicon/SOURCES.md`. Until confirmed, ranks and levels are built for evaluation only; the pipeline can swap the list (2026-10-19)
- WS-03: "Regel ansehen" links to `/grammatik/<refId>` (refIds from the taxonomy, e.g. `adjektiv-endung`, `ws-verbende`);
  that route does not exist yet. WS-02: please add a rule-page route with this shape, or tell WS-03 the shape and it
  becomes the default of `ruleHref`. Not blocking. (2026-10-20)
- WS-03: "Fehler melden" opens a new issue on github.com/zixxpng/deutsch-trainer; while the repository is private
  (owner decision 3) only collaborators can file it. Keep the link (hidden with `reportBaseUrl={null}` if preferred)
  until the repository is public? Not blocking. (2026-10-20)
