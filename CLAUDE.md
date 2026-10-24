# Deutsch-Trainer Agent Guide (CLAUDE.md)

## How to run

- **Install dependencies:** `pnpm i`
- **Development server:** `pnpm dev` (starts Vite at http://localhost:5173)
- **Run all unit tests:** `pnpm test`
- **Typecheck:** `pnpm typecheck`
- **Lint & format check:** `pnpm lint` (or `pnpm lint:fix`)
- **Content check:** `pnpm content:check` (JSON under `content/`; WS-02 adds schema validation)
- **Playwright smoke + axe:** `pnpm e2e` (builds web and single-file first; runs against `vite preview` on port 4173; set `PLAYWRIGHT_PORT` to use another port)
- **Build web app:** `pnpm build:web` (outputs to `apps/web/dist`)
- **Build single-file offline HTML:** `pnpm build:single` (outputs to `apps/web/dist-single`)
- **Build legacy app:** `pnpm --filter @dt/legacy build` (outputs to `legacy/dist`)

---

# Conventions for every agent

## 1. Read order

1. `docs/plan/README.md` (constraints, decisions, architecture)
2. this file
3. `docs/plan/contracts.md` (shared types)
4. your workstream brief in `docs/plan/workstreams/`

## 2. Product constraints (never break these)

- **No paid services, no servers, no login.** Nothing may require the owner to pay or run a backend.
- **Every feature works without AI.** AI only adds value on top. Without AI the feature degrades gracefully (see README section 5).
- **Offline first.** Everything except fetching new daily content, playing videos and calling an AI provider works offline.
- **Data stays on the device.** No telemetry, no analytics, no tracking. External requests are limited to: the daily content
  sources, the YouTube player (after the learner's click), the AI provider the learner configured, LanguageTool when the learner
  presses "prüfen" with that option on, and the optional static daily feed.

## 3. Ownership

- Edit only the paths your workstream owns (README section 7 and the "Owns" line of your brief).
- Shared files are append-only:
  - `apps/web/src/features/registry.ts`: one import line for your feature.
  - `docs/plan/STATUS.md`: your own row and the "Blocked" list.
  - `docs/plan/contract-changes.md`: append requests.
- Shared packages with sub-owners (`packages/ai/prompts/*`, `packages/daily/src/*`): stay in your subfolder.
- Need something from another lane? Use its interface or a stub; ask through STATUS.md.

## 4. Contracts

- `packages/core` holds the contracts from `contracts.md`; frozen at v1 after Gate 0.
- To change one: append a request to `contract-changes.md`; the coordinator applies approved changes in one pull request.

## 5. Language and tone

- UI copy is German, addressed with "du", sentence case, short. Encouraging but honest: never praise a wrong answer.
- Code, comments, docs and commit messages are English.
- German content follows current orthography (ß/ss, capitalisation, „typografische Anführungszeichen“).
- Helper-language texts come from translation files, never hard-coded in components.

## 6. Design rules ("Klar", design v5)

The full design language, with examples, is in `docs/plan/design-language.md`. The short version:

- Design tokens only (colours, spacing, radii, shadows, type, motion). No raw hex values in components.
- **Feel:** clear, warm and spacious (owner request 2026-10-24, replacing Lavendel). A warm off-white page, white
  cards on a soft shadow, generous corners and whitespace, pill-shaped controls, one dark hero on Heute. Light is the
  default theme everywhere; "System" and "Dunkel" stay as choices. Dark is a warm charcoal, never pure black.
- **Navigation:** a collapsible sidebar on desktops (emoji well, label and count per section; the current section an
  ink pill with its pages under it; Tagesziel and "Dein Lernprofil" at the bottom), the tab dock on phones. Lists sit
  beside their detail on desktops (Sprechen), chapters are cover cards and a chapter's parts are tabs (Kurs).
- **Shapes:** every control is a pill (`rounded-full`). Cards are `rounded-lg` (24 px), hero and feature panels
  `rounded-xl` (32 px). Icons and emoji sit in round 44 px wells.
- **Colour roles** (tokens in `packages/ui/src/styles/tokens.css`; every pair is checked by the token tests):
  - **Royal blue = what to do** (`brand`, `brand-soft`, `on-brand`): primary buttons, links, focus, marked words.
  - **Ink = where you are**: the selected pill (sidebar, tabs, segmented control, chips) is filled ink.
  - **Section hues** (`heute` = brand, `kurs`, `ueben`, `medien`, `sprechen`, each with a `-soft` tint): emoji wells,
    chapter cover tints, data marks. Never a large saturated field behind text.
  - **Hero** (`hero`, `hero-glow`, `on-hero`): the dark panel of the Heute greeting and the Sprechen scene header.
  - **Gradients:** only `bg-feature` (brand-soft into blush, one panel per screen) and the hero's corner glow.
  - **Highlighter yellow** (`hl`): endings, the answer, the selected word and the wordmark.
  - **Green and red** (`ok`, `bad`): right and wrong feedback only.
  - **Article colours** (`der`, `die`, `das`): always with the article text.
- **Elevation:** cards use `shadow-card` (linked cards add `lift`); things that float use `shadow-overlay`. Inside a
  card, structure comes from tone steps (`surface-2`), not borders.
- **Type:** Atkinson Hyperlegible Next (UI) and Literata (German texts and hero headlines), **self-hosted** woff2
  files (both OFL). No Google Fonts requests. Never all caps, never monospace micro-labels.
- **Life:** 3D emoji (Microsoft Fluent Emoji, MIT, bundled as 128 px WebP in `packages/ui/src/emoji/`, emitted as
  files and precached, never fetched) give every section, chapter, scene, empty state and result a face. Use `Emoji`,
  `EmojiWell`, `Avatar` and `Celebration` / `Confetti`. Emoji are decorative (`alt=""`) unless they carry meaning
  alone. Never use system emoji characters in UI copy. Lucide line icons stay for controls.
- **Motion** (Hallmark floor rules): `transform` and `opacity` only, never `transition: all`; pills press to 97 %,
  linked cards lift, lists rise in, feedback pops once, confetti on a good result; respect `prefers-reduced-motion`.
- Accessibility: WCAG 2.2 AA, 44 px touch targets, visible focus, colour never the only signal.
- Mobile first: 360 px wide works with no horizontal scrolling; respect safe areas (the dock floats above them).

## 7. Content rules

- Textbooks in `books/` are a reference for **structure only** (see `guides/book-extraction.md`). Never copy their texts,
  exercises, dialogues, images or word lists into the repository.
- Copyrighted web content (news sites, DW, tagesschau …) appears only as headline, short teaser and link. Open-licensed content
  (CC BY, CC BY-SA, public domain) may appear in full with attribution. Non-commercial content (CC BY-NC, such as
  Deutsch-Lesen.com) may too while the app is free and shows no ads (owner decision, 2026-10-24); it has to leave before
  any paid tier, subscription or advertising.
- YouTube videos only through the official embedded player or a link to YouTube. Never download, re-host or transcribe them.
- Imported Anki decks belong to the learner: they stay on the device, are never uploaded, never bundled into the repository.
  The repository may link to recommended public decks but never contains third-party decks.
- Every external item carries `license`, `attribution` and `sourceUrl` (schemas enforce it). CC BY-SA data (Wiktionary,
  Klexikon, Wikipedia) stays in separate files with their license notice.
- No real personal data. Example people are fictional and diverse.
- Every exercise has one correct answer or an explicit list of alternatives, an explanation, a level tag and a stable `key`.
- AI-generated content is marked `generatedBy` and passes the content QA script plus a review before release.
- Level fit: A1 texts 60–120 words, A2 120–200, B1 200–350, B2 350–600, C1 600+.

## 8. Code rules

- TypeScript strict; no `any` except at validated boundaries; Biome clean.
- Logic in `packages/*` as small pure functions with tests; side effects in `apps/*` and `packages/platform`.
- Generators use the seeded `createRng(seed)` from `@dt/core`, never `Math.random` directly.
- Validate all external input with Zod: content files, imported decks, fetched articles and feeds, AI JSON, backup files.
- **No secrets in the repository or in builds.** Learners' AI keys live only on their device (secure storage in the apps,
  IndexedDB in the web app), are never logged and are excluded from backups unless the learner opts in.
- Prompts live in `packages/ai/prompts/<feature>/` as versioned modules (`v3.ts`); every AI call validates its output and has a no-AI fallback.
- Network code goes through `packages/platform` (native HTTP in Tauri, `fetch` in the browser) so CORS differences stay in one place.
- Feature flags in `apps/web/src/flags.ts`; unfinished features stay behind a flag on `main`.
- Each feature folder exports a `FeatureManifest` and registers it in `registry.ts`.

## 9. Tests and quality gates

- Unit tests for all logic; ≥ 80 % line coverage in `engine`, `srs`, `grader`, `learner-model`, `anki`, `daily`.
- Playwright smoke test for every route you add, with an axe check (no serious violations). Network and AI are mocked in CI.
- Content changes pass schema validation and the content QA script.
- Performance budgets (Lighthouse mobile, mid-range phone): initial JS ≤ 180 KB gzip, route chunks ≤ 100 KB gzip, LCP ≤ 2.5 s, CLS < 0.1, INP < 200 ms.
- AI features need an eval in `evals/` run against the recommended free providers or a local model, with results in the PR.

## 10. Git and pull requests

- Branch `ws-NN/<short-task>`; Conventional Commits (`feat(lesen): add reader view`).
- Add the attribution trailer your environment specifies to commit messages and pull request descriptions.
- One pull request per task group; CI green; UI pull requests include screenshots at 390 px and 1280 px, light and dark.
- Never commit `books/`, PDFs, `.env*`, keys, imported decks or personal data.

## 11. When blocked

Write the question under "Blocked" in `STATUS.md` with your workstream ID and continue with another task.
Never guess an owner decision (money, legal, public name, which books, which providers to recommend).
