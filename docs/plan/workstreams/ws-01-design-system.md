# WS-01 Design system, app shell and navigation

**Wave** 1 (then reviewer role in Waves 2–3) · **Size** L · **Lanes** 1–2 (1a tokens and components, 1b shell, navigation and motion)
**Owns** `packages/ui`, `apps/web/src/app`, `apps/web/src/styles`, `apps/web/src/routes/__root*`, `apps/web/src/dev-ui` (component gallery), PWA manifest and icons, i18n setup
**Depends on** WS-00 · **Unblocks** every feature UI (WS-02 to WS-10)

## Goal

A modern, fluid, responsive interface that is easy to navigate on a phone and a laptop, built from one accessible
component library, keeping the "workbook" identity (paper, ink, one highlighter) the owner liked, but lighter,
roomier and with purposeful motion.

## Information architecture

```
Heute (start)            daily plan, streak, quick resume
Kurs                     Niveau A1 … C1 → Kapitel → Module, Grammatik, Wortschatz, Lesen, Hören, Sprechen
Üben                     Training (Themen, Gemischt, Wiederholen) · Karteikarten · Prüfungen · Grammatik nachschlagen
Medien                   Lesen (Heute, Archiv, Gespeichert) · Hören (Playlists, Hörtexte, Verlauf)
Sprechen                 Rollenspiele · Freies Gespräch · Schreiben · Frage des Tages · Redemittel
Profil (header icon)     Fortschritt, Fehlerheft, Einstellungen, KI einrichten, Sicherung und Import, Über und Lizenzen
Global                   Suche (⌘K / search icon) · Wörterbuch-Popover on any German word
```

- Phone (< 768 px): bottom tab bar with 5 tabs (Heute, Kurs, Üben, Medien, Sprechen); header with goal ring, streak, Profil icon.
- Tablet: bottom bar or rail; two-column where useful.
- Desktop (≥ 1024 px): left rail with labels plus secondary items; master–detail layouts (chapter list + chapter,
  article list + reader, deck list + review).
- Session screens (an exercise round, a role-play, a review) hide the tab bar and show a focused header with progress and exit.

## Tasks

**1.1 Tokens** (lane 1a)
- Carry the current tokens over to Tailwind v4 `@theme` CSS variables: surfaces (`bg`, `surface`, `surface-2`, `surface-3`), ink levels,
  highlighter (`hl`, `hl-soft`), `ok`/`bad`, gender colours (`der`, `die`, `das`: soft tints, always paired with text), focus ring.
- Light default; soft slate dark (no pure black); "system" option. Type scale (fluid `clamp()`), spacing, radii, elevation by tone, motion durations and easings.
- Acceptance: tokens documented in `packages/ui/README.md`; contrast AA checked for all text pairs in both themes.

**1.2 Components** (lane 1a), on React Aria Components, each with keyboard support, screen reader labels, light and dark
- Actions: Button (primary, secondary, ghost, danger), IconButton, SegmentedControl, Toggle, Chip, Link.
- Layout: Card, ListItem, Section, Sheet (bottom drawer on phone, side panel on desktop), Dialog, Popover, Tooltip, Toast, Tabs.
- Data: ProgressBar, ProgressRing, LevelBadge (A1–C2), StatTile, Sparkline/bars (plain SVG), EmptyState, Skeleton.
- Input: TextField, TextArea with word counter, UmlautBar (ä ö ü ß Ä Ö Ü, inserts at cursor), SearchField.
- Learning: ExerciseFrame (prompt, body, answer area, feedback slot, sticky action bar), ChoiceOption, Tile, ChatBubble,
  FlashcardFace (flip), AudioPlayerBar, WordPopover shell (content from WS-12), FeedbackPanel shell (content from WS-03).
- Acceptance: all components in a dev-only gallery route `/dev/ui`; axe reports no serious violations; Biome clean.

**1.3 Shell and navigation** (lane 1b)
- App shell from the feature registry: tab bar (phone), rail (desktop), header, session mode, Profil menu.
- Global search (⌘K and search icon): aggregates `FeatureManifest.search` results.
- Route-change focus management (focus the page heading), skip link, scroll restoration, back behaviour that matches platform expectations.
- Acceptance: every placeholder feature reachable in ≤ 2 taps on phone; keyboard-only navigation works end to end.

**1.4 Motion** (lane 1b)
- Page transitions with the View Transitions API (fallback: Motion fade/slide), shared-element transition from list card to detail,
  list stagger on first load only, feedback micro-interactions (correct: short check pop; wrong: small horizontal nudge),
  flashcard flip and swipe, sheet drag-to-dismiss.
- Durations 120–280 ms; no motion with `prefers-reduced-motion`.
- Acceptance: 60 fps on a mid-range Android in Chrome DevTools performance trace for the flip and sheet.

**1.5 Responsive layouts**
- Page templates: `ListPage`, `MasterDetail`, `ReaderLayout` (max 68 characters per line), `SessionLayout`, `DashboardGrid`.
- Acceptance: no horizontal scroll at 360 px; screenshots at 360, 390, 768, 1024, 1440 px.

**1.6 Accessibility and comfort settings**
- Font size (S, M, L, XL) scaling the type scale; high-contrast mode; reduced motion override; dyslexia-friendly letter spacing option.
- Acceptance: settings persist and apply instantly; manual VoiceOver (iOS) and TalkBack pass on Heute and an exercise.

**1.7 Internationalisation**
- i18next with German UI strings in `apps/web/src/locales/de.json`; helper-language namespaces (`help.<lang>.json`) for explanations;
  RTL support for `ar` and `fa` inside explanation containers (UI stays LTR German).
- Acceptance: switching the helper language changes explanation texts without reload; RTL renders correctly in WordPopover.

**1.8 PWA, fonts and performance**
- Manifest, icons (from the current "de" mark), install prompt in Profil, offline indicator, "new version available" toast.
- Self-host Atkinson Hyperlegible Next and Literata (OFL) as subset woff2 files; no requests to Google Fonts.
- Route-level code splitting; `font-display: swap`; Lighthouse CI config with the budgets from conventions.
- Acceptance: installable on Android and iOS; Lighthouse mobile performance ≥ 90 on Heute shell.

**1.9 Design review package for Gate 1**
- Screens of Heute, Kurs chapter, an exercise, a flashcard, the reader, a role-play chat at phone and desktop width, light and dark.
- If the local taste skill is available (`.claude/skills`, git-ignored), run its review on these screens and fix findings.

## Reviewer role (Waves 2–3)

Review every UI pull request for token use, component reuse, motion, accessibility and consistency. Extend
`packages/ui` when two features need the same pattern (features don't build their own copies).

## Tests

Component tests (Testing Library), axe in Playwright for `/dev/ui` and the shell, visual snapshots of the gallery (optional), Lighthouse CI.

## Definition of done

Gallery complete, shell navigates all features, budgets met, owner approves the design at Gate 1.

## Kickoff prompt

```
You are implementing WS-01 (Design system, app shell and navigation) of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, docs/plan/conventions.md (especially the design rules), docs/plan/contracts.md
and docs/plan/workstreams/ws-01-design-system.md. Work only in packages/ui, apps/web/src/app,
apps/web/src/styles, the root route and the dev gallery. Start with 1.1 and 1.2 (lane 1a) or 1.3 to 1.5
(lane 1b), as assigned. Keep the workbook identity of the current app (look at legacy/src/styles.css),
light theme by default, no emoji, one highlighter accent. Every component needs keyboard and screen reader
support. Attach screenshots at 390 px and 1280 px, light and dark, to each PR.
```
