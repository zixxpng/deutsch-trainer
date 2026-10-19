# Deutsch-Trainer 2.0: improvement plan

**Revision 2 (2026-10-19).** Rebuilt around the owner's constraints: no paid AI and no running costs, no login,
runs on the device, a daily YouTube listening shuffle, Anki deck import, and a documented procedure for analysing
the A1–B1 textbooks. Revision 1 (server, accounts, paid Claude API) is replaced entirely.

This folder is the single source of truth. One coordinator (a person or a Claude session) hands self-contained
workstreams to parallel subagents.

| File | Purpose |
| --- | --- |
| `README.md` (this file) | Constraints, decisions, architecture, AI options, tech stack, roadmap, costs, risks, open decisions |
| [`conventions.md`](conventions.md) | Rules every agent follows. Becomes the root `CLAUDE.md` in WS-00 |
| [`contracts.md`](contracts.md) | Shared TypeScript contracts, frozen after WS-00 so lanes work in parallel |
| [`STATUS.md`](STATUS.md) | Board: workstreams, gates, owner decisions, setup checklist |
| [`contract-changes.md`](contract-changes.md) | Requests to change a frozen contract |
| [`workstreams/`](workstreams/README.md) | One brief per workstream with tasks, acceptance criteria and a kickoff prompt |
| [`guides/book-extraction.md`](guides/book-extraction.md) | How to analyse and extract the A1–B1 textbooks when they arrive |
| [`guides/free-ai.md`](guides/free-ai.md) | Free AI options, what works where, setup steps for learners |

---

## 1. Goals and constraints

| # | Request | Workstream(s) |
| --- | --- | --- |
| 1 | Articles to read, pulled from different websites daily | [WS-05 Daily articles](workstreams/ws-05-articles.md), [WS-12 Lexicon](workstreams/ws-12-lexicon.md) |
| 2 | Dynamic role-play with natural conversations | [WS-04 Rollenspiel 2.0](workstreams/ws-04-rollenspiel.md) |
| 3 | Good rating and correction engine for typed answers | [WS-03 Grader](workstreams/ws-03-grader.md) |
| 4 | Listening tab that shuffles daily through German YouTube content, with practice | [WS-06 Listening](workstreams/ws-06-listening.md) |
| 5 | Flashcards for grammar, cases, articles at all levels; start from downloaded Anki decks | [WS-07 Flashcards](workstreams/ws-07-flashcards.md) |
| 6 | Beginner levels A1, A2, B1 based on the owner's books | [WS-08 Beginner levels](workstreams/ws-08-beginner-levels.md), [book guide](guides/book-extraction.md) |
| 7 | Modern, fluid, responsive UI, easy to navigate | [WS-01 Design system and shell](workstreams/ws-01-design-system.md) |
| 8 | Further improvements | [Section 12](#12-suggestions-beyond-the-list) |

**Constraints (binding for every workstream)**

1. **No running costs for the owner.** No paid API keys, no servers, no paid hosting.
2. **AI is optional and free.** Every feature works without AI. With AI, learners use a local model on their own computer
   or their own free key from a free provider. The project never holds a key.
3. **No login.** Progress lives on the device. Moving to another device works with a backup file.
4. **Device first.** Installable app on desktop and Android that runs locally; on iPhone the reliable free route is
   the installable web app (see D3). Works offline except for fetching new articles and playing videos.
5. **Legally clean content.** Textbooks only for structure; copyrighted articles as headline + teaser + link; YouTube only
   through the official player or a link; imported Anki decks stay on the learner's device.

## 2. Where we are today

- Vanilla JavaScript, ~5,400 lines concatenated by `build.mjs` into one 880 KB HTML file; all files share one scope.
- Levels B2 and C1. Heute plan, Kurs (20 chapters), adaptive Üben (Elo + Leitner), Sprechen (112 scenarios, AI only inside
  the private claude.ai artifact), Grammatik, exam simulation. Progress in `localStorage` (`kt3-*` … `kt6-*`).

The new requirements (five levels, daily content, video, Anki import, packaged apps, free AI providers) need a modular
codebase. The current app moves to `legacy/` and stays usable until the new one reaches parity (Gate 1).

## 3. Key decisions

| ID | Decision | Why | Rejected |
| --- | --- | --- | --- |
| D1 | TypeScript monorepo; port existing content and logic, don't rewrite it | Typed contracts let parallel agents work safely; keeps the 20 chapters, 112 scenarios, generators | Extending the single file |
| D2 | Local-first React app, **no backend** | Zero cost, no accounts, works offline, private by design | Supabase/Firebase backend (costs, accounts) |
| D3 | One codebase, three builds: **(a) desktop and Android app** with Tauri 2 (fully local, can fetch any source); **(b) installable web app** (static files on free GitHub Pages; the only free reliable route for iPhone, works offline after the first visit); **(c) portable single HTML file** (desktop browsers, reduced features) | Covers every device without running a server | Native iOS app (needs a paid Apple developer account); Capacitor (fine alternative, but Tauri also covers desktop) |
| D4 | Progress stored on the device (IndexedDB); transfer by backup file; automatic backup to a chosen folder in the apps | Login isn't needed to track progress | Accounts and cloud sync |
| D5 | AI through one provider-agnostic adapter; **default: Google AI Studio (Gemini API) free tier** with the learner's own free key; alternatives: local model, OpenRouter, Groq, Cerebras, Mistral, or none | No cost to the owner; Gemini has the best free German quality and works from the browser | Paid Claude API; GitHub Models (retired July 2026) |
| D6 | Daily content engine runs **on the device** (apps fetch sources directly) and, optionally, as a free GitHub Action that publishes a static daily feed for the web app | Fresh content without a server | A hosted backend with cron jobs |
| D7 | Deterministic first: leveling, exercises from articles, grading layers all work without AI; AI adds questions, feedback, conversation | Works for everyone, offline, free | AI-only features |
| D8 | FSRS spaced repetition (`ts-fsrs`) for everything; **Anki `.apkg` import** as the main vocabulary source, plus generated grammar decks | Learners don't start from scratch; FSRS is what Anki uses | Building all vocabulary decks ourselves |
| D9 | Progress as an append-only event log; state derived locally | Clean backups and merges, analytics on device | Mutable blobs |
| D10 | Course content ships with the app as versioned JSON | Offline, reviewable in git, contributions via pull requests | Downloading course content at runtime |

## 4. Architecture

```mermaid
flowchart LR
  subgraph Device["Learner's device (desktop app, Android app, or installed web app)"]
    UI["Features: Heute, Kurs, Üben, Karteikarten, Lesen, Hören, Sprechen, Prüfung"]
    LOGIC["engine · srs · grader · learner-model · daily engine · anki import"]
    IDB[("IndexedDB / app storage: events, cards, media, cache")]
    LEX["lexicon shards"]
    AI["AI adapter (optional)"]
    BK["backup file / auto-backup folder"]
  end
  LOCAL["Local model: Ollama or LM Studio (same computer)"]
  FREE["Learner's own free key: OpenRouter, Groq, Cerebras, Mistral"]
  SRC["Public sources: Wikipedia, Klexikon, Wikinews, RSS teasers, YouTube channels"]
  YT["YouTube player (official embed or YouTube app)"]
  GHA["Optional: GitHub Action daily feed (static JSON on GitHub Pages)"]

  UI --> LOGIC --> IDB
  LOGIC --> LEX
  UI --> AI
  AI --> LOCAL
  AI --> FREE
  LOGIC -->|"apps: direct fetch"| SRC
  LOGIC -->|"web app: CORS-friendly sources + feed"| GHA
  GHA --> SRC
  UI --> YT
  IDB <--> BK
```

Platform adapters (`packages/platform`, `packages/ai`) hide the differences between builds: native HTTP and file access in
the Tauri apps, browser APIs in the web app.

## 5. AI without costs

Details and learner setup steps: [guides/free-ai.md](guides/free-ai.md).

| Option | Works in | Limits (October 2026, check before relying on them) | Privacy | Best for |
| --- | --- | --- | --- | --- |
| No AI | everywhere | none | nothing leaves the device | everyone, offline |
| **Google AI Studio (Gemini API) free key — default** | everywhere, including iPhone and the web app | per model, e.g. Gemini Flash ≈ 10 requests/minute, ≈ 1,500/day | free-tier prompts may be used by Google to improve products and read by human reviewers | everyone outside the EU/EEA, Switzerland and UK |
| Ollama or LM Studio (local model, e.g. a 12–24B open model) | desktop app; web app on the same computer after allowing its origin | your hardware | stays on the device | laptop users, unlimited use |
| OpenRouter free models (one-click connect with OAuth PKCE) | everywhere, including iPhone (CORS supported) | about 20 requests/minute, 50 requests/day without ever buying credits | sent to OpenRouter and the model host | phone users, a few conversations a day |
| Groq free key | desktop and Android app (no browser CORS) | about 30 requests/minute; around 1,000 requests/day on large models | sent to Groq | fast role-play |
| Cerebras free key | desktop and Android app | about 1 million tokens/day, 30 requests/minute | sent to Cerebras | longer texts |
| Mistral free "Experiment" key | desktop and Android app (no browser CORS) | about 1 request/second; free tier requires opting in to training on your data | sent to Mistral (EU company), used for training | European provider, good German |
| Chrome on-device Translator API | desktop Chrome | translation only | on device | helper-language translations |
| Claude in the personal claude.ai edition | owner only, inside claude.ai | the owner's Claude plan | Anthropic | the owner (optional build, see WS-09) |

Note: the Gemini free tier is not available for apps serving users in the EU/EEA, Switzerland or UK. The platform isn't aimed at those regions, so Gemini is the default; learners there can use the other options. Not usable: GitHub Models (retired), Chrome's on-device Prompt API (no German support listed yet).

**What each feature does with and without AI**

| Feature | Without AI | With AI |
| --- | --- | --- |
| Üben, Karteikarten, Kurs, Grammatik | complete (deterministic grading layers) | "Meine Antwort stimmt auch" check, explanations in other words |
| Writing tasks | text analysis, checklist, model answer; optional LanguageTool check on request | full feedback: errors, corrected version, level estimate |
| Rollenspiel | guided mode and scripted dialogues | free conversation with a persona, corrections, hints, report |
| Daily articles | level, glossary, gap-fill and grammar-in-context exercises | comprehension questions, summary feedback, sentence translation |
| Listening (YouTube) | daily shuffle, key words, notes, self-check, word saving | feedback on your summary |
| Placement, exams | complete except writing/speaking scoring (self-assessed with rubric) | writing/speaking scored by rubric |

## 6. Tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Language | TypeScript, strict | Contracts in `packages/core` |
| Monorepo | pnpm workspaces + Turborepo | Packages match workstream ownership |
| Runtime | Node 24 LTS | build and pipelines only |
| UI | React 19 + Vite, TanStack Router, TanStack Query, Zustand | SPA, code-split per route |
| Styling and components | Tailwind CSS v4 with CSS-variable tokens, React Aria Components, Motion + View Transitions | Workbook design carried over |
| Fonts | Atkinson Hyperlegible Next, Literata, **self-hosted** (OFL) | No Google Fonts requests (privacy) |
| Local data | Dexie (IndexedDB), `navigator.storage.persist()`, Origin Private File System for media | |
| Validation | Zod | content files, imported decks, AI JSON, fetched data |
| i18n | i18next | German UI; helper-language explanations; RTL for Arabic and Persian |
| Web app | vite-plugin-pwa (Workbox), deployed to GitHub Pages | Needs the repository public on GitHub Free, or a single-file build until then |
| Desktop and Android | Tauri 2 (plugins: http for CORS-free fetch, fs, dialog, opener, updater) | Releases on GitHub; unsigned builds show OS warnings (documented) |
| Portable file | vite-plugin-singlefile | No YouTube embeds (players need a web origin), CORS limits apply |
| AI | `packages/ai`: OpenAI-compatible client (OpenRouter, Groq, Cerebras, Mistral, LM Studio), Ollama client, Chrome Translator API, claude.ai `sample` (personal edition) | Prompts versioned in the repo; JSON validated and repaired |
| Grammar check (optional) | LanguageTool: public API only on the learner's click and within its limits, or a local LanguageTool server | Public API forbids automated requests |
| Spaced repetition | `ts-fsrs` (FSRS-6, MIT) | |
| Anki import | `sql.js` (SQLite in WebAssembly), `fflate` (zip), `fzstd` (Anki 2.1.50+ compression), small protobuf reader | `.apkg` legacy and new formats, `.colpkg`, CSV |
| Lexicon | Wiktionary via kaikki.org (CC BY-SA) + open frequency list | |
| Text-to-speech | Browser `speechSynthesis`; optional pre-generated audio with Piper (Thorsten voice, CC0) | |
| Video | YouTube IFrame Player API (`youtube-nocookie.com`, click-to-load) in the web app; open in the YouTube app where embedding fails | |
| Daily feed (optional) | GitHub Actions cron → static JSON on GitHub Pages | free for public repositories |
| Tests | Vitest, Testing Library, Playwright, axe-core, Lighthouse CI | |
| Lint and format | Biome | |

## 7. Repository layout and ownership

```
apps/
  web/src/
    app/ styles/ dev-ui/ ..................................................... WS-01
    features/
      registry.ts            append one line per feature .................... WS-00 creates
      heute/ onboarding/ pruefung/ ........................................... WS-10
      kurs/ ueben/ grammatik/ ................................................ WS-02
      feedback/ .............................................................. WS-03
      sprechen/ .............................................................. WS-04
      lesen/ ................................................................. WS-05
      hoeren/ ................................................................ WS-06
      karteikarten/ .......................................................... WS-07
      profil/                settings, AI setup, backup, import .............. WS-09
  native/                    Tauri 2 shell (desktop + Android) ............... WS-09
packages/
  core/                      contracts, schemas, taxonomy, rng ............... WS-00
  ui/ ........................................................................ WS-01
  content/                   compiler + B2/C1 generators ..................... WS-02
    src/generators/beginner/ ................................................. WS-08
  engine/                    ratings, mode choice, rounds .................... WS-02
  srs/ ....................................................................... WS-07
  anki/                      .apkg/.colpkg/CSV import, optional AnkiConnect .. WS-07
  grader/ .................................................................... WS-03
  ai/                        provider adapters, settings, JSON repair ........ WS-09
    prompts/grading/ ......................................................... WS-03
    prompts/roleplay/ ........................................................ WS-04
    prompts/reading/ ......................................................... WS-05
  daily/                     daily content engine
    src/articles/ ............................................................ WS-05
    src/youtube/ ............................................................. WS-06
  lexicon/ ................................................................... WS-12
  learner-model/ ............................................................. WS-10
  platform/                  storage, backup, native bridge .................. WS-09
content/
  levels/b2/ levels/c1/ grammar/ redemittel/ topics.json ...................... WS-02
  levels/a1/ levels/a2/ levels/b1/ ............................................ WS-08
  scenarios/ ................................................................. WS-04
  listening/                 YouTube channel catalog, own scripts ............ WS-06
  decks/                     generated grammar decks ......................... WS-07
pipelines/
  daily-feed/                GitHub Action wrapper around packages/daily ..... WS-05 (+ WS-06 step)
  lexicon/ ................................................................... WS-12
  decks/ ..................................................................... WS-07
  audio/                     optional Piper audio packs ...................... WS-06
  content-qa/ ................................................................ WS-02, WS-11
evals/                       datasets + runners per free provider ........... WS-03, WS-04, WS-05
legacy/                      current app, kept buildable ..................... WS-00
books/                       owner's textbooks (git-ignored) ................. WS-08 reads
docs/plan/                   this plan
```

## 8. Roadmap

```mermaid
flowchart TD
  W0["Wave 0: WS-00 Foundation"] --> A["WS-01 Design system"]
  W0 --> B["WS-02 Content and engine port"]
  W0 --> C["WS-03a Grader core"]
  W0 --> D["WS-09a Storage, backup, AI adapters, web app deploy"]
  W0 --> E["WS-12 Lexicon"]
  W0 -.early.-> E1["WS-06a YouTube catalog"]
  W0 -.early.-> E2["WS-07a FSRS + Anki import"]
  W0 -.when books arrive.-> E3["WS-08a Book extraction"]
  A & B & C & D --> G1{"Gate 1: parity, design, local data, AI adapters"}
  G1 --> F1["WS-03b AI judge + evals"]
  G1 --> F2["WS-04 Rollenspiel 2.0"]
  G1 --> F3["WS-05 Daily articles"]
  G1 --> F4["WS-06 Daily YouTube listening"]
  G1 --> F5["WS-07 Flashcards"]
  G1 --> F6["WS-08 A1, A2, B1"]
  F1 & F2 & F3 & F4 & F5 & F6 --> G2{"Gate 2: features complete"}
  G2 --> H1["WS-09b Desktop + Android apps, auto-backup, releases"]
  G2 --> H2["WS-10 Learner model, Heute, onboarding, exams"]
  G2 --> H3["WS-11 Quality, legal, launch"]
  H1 & H2 & H3 --> G3{"Gate 3: release"}
```

| Wave | Parallel lanes | Gate |
| --- | --- | --- |
| 0 | 1 | **G0**: builds, CI green, contracts v1, legacy unchanged |
| 1 | 5 + early starts | **G1**: new web app matches legacy (Kurs, Üben, Grammatik, basic Heute); owner approves design; backup/restore works; AI adapters tested with one local and one free cloud provider; grader core passes gold tests |
| 2 | 6–8 | **G2**: all features complete; daily engine works on device and as GitHub Action; evals pass for the recommended free models; A1–B1 reviewed (if books provided) |
| 3 | 3 | **G3**: web app live on GitHub Pages, desktop and Android builds on GitHub Releases, accessibility and performance budgets met, user docs written |

Target: a usable release after **7 to 10 weeks** with 4–6 agents in parallel and owner reviews twice a week. Book-based
A1–B1 content runs on its own clock and can ship after the first release.

## 9. Running it with subagents

1. Coordinator picks the next wave in [STATUS.md](STATUS.md) and checks inputs (owner decisions, books, test keys for evals).
2. One subagent per lane, each in its own git worktree and branch (`ws-05/daily-engine`), started with the kickoff prompt in its brief.
3. Agents edit only their owned paths, use stubs for missing dependencies, open a pull request per task group, update STATUS.md.
4. Coordinator reviews (CI, screenshots, eval numbers), merges, answers cross-lane questions, handles contract change requests.
5. Owner reviews at each gate on a local build or the GitHub Pages preview.

Kickoff prompt template (each brief has its own version):

```
You are implementing WS-XX (<name>) of the Deutsch-Trainer 2.0 plan.
Read, in order: docs/plan/README.md, docs/plan/conventions.md, docs/plan/contracts.md,
docs/plan/workstreams/ws-XX-<name>.md. Work only inside the paths that brief owns.
Constraints: no paid services, no backend, no login; every feature must work without AI.
Start with the first open task group; use stubs for anything not built yet. When a task group meets its
acceptance criteria, open a pull request "WS-XX: <task group>" with test results (and screenshots for UI),
and update your row in docs/plan/STATUS.md. Never change packages/core contracts; request changes in
docs/plan/contract-changes.md. Record missing owner decisions under "Blocked" in STATUS.md.
```

Definition of done for every pull request: acceptance criteria met, tests green, Biome clean, docs updated, STATUS.md updated,
UI screenshots at phone and desktop width in light and dark.

## 10. Costs

| Item | Cost |
| --- | --- |
| Hosting | €0: no server. Web app on GitHub Pages (free for public repositories) |
| Daily feed | €0: GitHub Actions minutes are free for public repositories |
| AI | €0 for the owner. Learners use local models or their own free tiers |
| App distribution | €0: GitHub Releases. Unsigned apps show a warning on first start (Windows SmartScreen, macOS Gatekeeper); paid code signing is optional later |
| iPhone | €0 via the installable web app. A native iOS app would need a paid Apple developer account (not planned) |

## 11. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Free AI tiers change or disappear | Provider-agnostic adapter, any OpenAI-compatible endpoint can be added in settings; full offline mode |
| Open models correct German less reliably | Deterministic grading first; evals per recommended model; AI feedback labelled as suggestions; appeals only upgrade, never downgrade a deterministic "correct" |
| Browser blocks most AI providers (CORS) | OpenRouter and local models in the web app; Groq, Cerebras, Mistral in the desktop and Android apps |
| YouTube embeds fail inside app webviews (error 153 without a referrer) | Serve the app from a localhost origin in Tauri; otherwise open the video in the YouTube app and return for the tasks |
| YouTube channel RSS is occasionally unavailable | Bundled channel catalog with a video snapshot; retries; optional YouTube Data API key in the GitHub Action |
| Data loss on a device (no cloud) | Persistent storage request, backup reminders, automatic backup folder in the apps, import from backup |
| Storage eviction in Safari/iOS | Installed web app + persistent storage request + backup reminders |
| Copyright (articles, books, videos, Anki decks) | Licensing tiers, attribution fields, link-out, structure-only use of books, imported decks never leave the device |
| Content errors at A1–B1 | Reviewer agents, owner spot checks, in-app "Fehler melden" (opens a prefilled GitHub issue, no personal data) |
| Parallel agents conflict | Ownership map, frozen contracts, feature registry, CI, one coordinator |

## 12. Suggestions beyond the list

| Suggestion | Why | Where | Priority |
| --- | --- | --- | --- |
| Explanations in the learner's language | Beginners can't learn grammar from German-only explanations | WS-01, WS-08, WS-12 | High |
| Tap-to-define dictionary everywhere, offline | Reading and listening become usable at every level | WS-12, WS-05 | High |
| Fehlerheft: error profile with targeted drills | Turns mistakes into practice | WS-03, WS-10 | High |
| Exam centre A1–C1 with timed mock exams | Common goal; reuses all content | WS-10 | High |
| Adaptive YouTube levels: "zu leicht / passt / zu schwer" per video adjusts channel levels for this learner | Videos have no transcript to measure difficulty | WS-06 | High |
| Use an existing Anki installation (AnkiConnect) on desktop | Learners who already use Anki keep one review queue | WS-07 | Medium |
| Schreibwerkstatt: write, get feedback, rewrite | Revising is where writing improves | WS-03, WS-04 | Medium |
| Listen to any sentence or word | Pronunciation model without a microphone | WS-06, WS-07 | Medium |
| Goals, interests, exam-date countdown plan | Personal, motivating plans | WS-10 | Medium |
| Device-to-device transfer with a QR code (peer-to-peer, later) | Easier than files | WS-09 (later) | Low |
| Austrian and Swiss usage notes | Many learners live in AT or CH | WS-08, WS-12 | Low |

## 13. Decisions needed from the owner

Defaults let work start; change them in [STATUS.md](STATUS.md#owner-decisions).

1. **Free AI providers to support first.** Decided: Google AI Studio (Gemini) free tier as default; local models, OpenRouter, Groq and Mistral as alternatives.
2. **Builds.** Default: web app (GitHub Pages) + desktop app + Android app; single HTML file as a portable extra.
3. **Make the repository public** so GitHub Pages and Actions are free. Until then: local builds and the single-file version.
4. **A1–B1 books.** Provide when ready; [guides/book-extraction.md](guides/book-extraction.md) describes the process.
5. **Helper languages.** Default: English first.
6. **AI news digests** (own texts from news facts). Default: off.
7. **Recommended Anki decks** list in the app. Default: WS-07 proposes, owner approves.
8. **Personal claude.ai edition.** Default: keep the current artifact as is; evaluate a new edition in WS-09.
9. **Impressum** for the public web page. Default: owner checks whether it's required; placeholders until then.

## Sources

- Gemini API terms (paid services only for apps serving EEA, Swiss, UK users): [ai.google.dev/gemini-api/terms](https://ai.google.dev/gemini-api/terms)
- GitHub Models retirement (July 2026): [klymentiev.com/blog/github-models-shutdown](https://klymentiev.com/blog/github-models-shutdown)
- OpenRouter free model limits: [truefoundry.com blog](https://www.truefoundry.com/de/blog/openrouter-rate-limits-your-free-tier-depends-on-what-youve-already-paid); OAuth PKCE: [openrouter.ai/docs/guides/overview/auth/oauth](https://openrouter.ai/docs/guides/overview/auth/oauth)
- Groq free tier: [benchlm.ai/md/free-tier/groq.md](https://benchlm.ai/md/free-tier/groq.md); no browser CORS: [apistatuscheck.com/blog/groq-api-cors-error](https://apistatuscheck.com/blog/groq-api-cors-error)
- Mistral free tier (1 request/second, training opt-in): [help.mistral.ai](https://help.mistral.ai/en/articles/225174-what-are-the-limits-of-the-free-tier); no browser CORS: [apistatuscheck.com/blog/mistral-api-cors-error](https://apistatuscheck.com/blog/mistral-api-cors-error)
- Cerebras free tier: [benchlm.ai/md/free-tier/cerebras.md](https://benchlm.ai/md/free-tier/cerebras.md)
- Ollama origins (CORS): [docs.ollama.com/faq](https://docs.ollama.com/faq.md)
- Chrome Prompt API: [developer.chrome.com/docs/ai/prompt-api](https://developer.chrome.com/docs/ai/prompt-api?hl=de); Translator API (desktop only): [developer.chrome.com/docs/ai/translator-api](https://developer.chrome.com/docs/ai/translator-api)
- LanguageTool public API rules: [dev.languagetool.org/public-http-api](https://dev.languagetool.org/public-http-api)
- YouTube embed error 153 in WebViews: [iframely.com/help](https://iframely.com/help/501993-you-tube-error-153-in-android-web-view)
- YouTube channel RSS in 2026: [wprssaggregator.com/youtube-rss-feed](https://www.wprssaggregator.com/youtube-rss-feed/)
- Anki package format: [eikowagenknecht.com/posts/understanding-the-anki-apkg-format](https://eikowagenknecht.com/posts/understanding-the-anki-apkg-format/); browser reader: [anki-reader](https://classic.yarnpkg.com/en/package/anki-reader)
- Tauri HTTP plugin (CORS-free requests): [github.com/idootop/tauri-plugin-cors-fetch](https://github.com/idootop/tauri-plugin-cors-fetch)
- Licensing of content sources: [Klexikon](https://klexikon.zum.de/wiki/Hilfe:In_English), [Wikinews](https://meta.wikimedia.org/wiki/Wikinews/License), [tagesschau terms summary](https://docs.searxng.org/dev/engines/online/tagesschau.html), [kaikki.org](https://kaikki.org/dictionary/German/meaning/P/Pl/Plural.html), [ts-fsrs](https://www.jsdelivr.com/package/npm/ts-fsrs), [Piper Thorsten voice](https://huggingface.co/Trelis/piper-de-de-thorsten-medium)
