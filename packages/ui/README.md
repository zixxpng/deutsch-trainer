# @dt/ui

Design system of Deutsch-Trainer 2.0: tokens, fonts and the shared components. See them all at `/dev/ui` in a
web build (`pnpm dev`, then open http://localhost:5173/dev/ui).

**Owning workstream:** [WS-01 (Design system, shell, navigation)](../../docs/plan/workstreams/ws-01-design-system.md)

The identity is the legacy "workbook" (design v3): paper surfaces and ink text, the royal-blue ink of a school fountain pen as the brand hue for actions, links, focus and selection, one highlighter for what matters (endings, the answer, the current step, the wordmark), and a hue per section on its icon and data marks. Structure comes from tone steps, not lines. Light is the default for everyone (owner decision 10); dark is a soft slate, never black. Section hues: `toneClasses(tone)` and `sectionScope(tone)` in `src/lib/section.ts`; the shell sets `data-section` on `<main>`, so `bg-data`, meters, the week strip and step progress take the section's hue.

## Using it

The web app's entry stylesheet (`apps/web/src/styles/index.css`) loads Tailwind's preflight and utilities **without
Tailwind's default theme**, then the tokens:

```css
@layer theme, base, components, utilities;
@import "tailwindcss/preflight.css" layer(base);
@import "tailwindcss/utilities.css" layer(utilities);
@import "@dt/ui/styles.css"; /* tokens.css + base.css, and @source for this package's components */
```

```ts
import "@dt/ui/fonts.css"; // in main.tsx, so Vite resolves the font files from this package
```

Only the tokens below exist as utilities. `bg-red-500`, `text-gray-600` or `shadow-lg` generate nothing, which keeps
features on the design system. Standard Tailwind scale names (`text-sm` … `text-4xl`, `rounded-sm` … `rounded-xl`,
`max-w-3xl`, `md:`) are kept but carry our values. Components never use raw hex values or `dark:`; the tokens switch
by themselves.

| Export | File | Content |
| --- | --- | --- |
| `@dt/ui/styles.css` | `src/styles/index.css` | tokens + element defaults + `@source` for this package |
| `@dt/ui/tokens.css` | `src/styles/tokens.css` | the token source of truth (`@theme static`, dark, high-contrast and motion overrides, variants, text styles) |
| `@dt/ui/fonts.css` | `src/styles/fonts.css` | self-hosted fonts, latin + latin-ext, Literata italic |
| `@dt/ui/fonts-latin.css` | `src/styles/fonts-latin.css` | latin upright faces only, for the single-file build |

## Comfort settings: theme, size, contrast, motion, spacing (task 1.6)

Every comfort setting is one attribute on `<html>`; tokens.css and base.css do the rest, so components need nothing.
Definitions in `src/comfort/comfort.ts` (`COMFORT_ATTRIBUTES`, `applyComfort`, `parseComfort`).

| Setting (German label) | Choices | Attribute on `<html>` | Effect |
| --- | --- | --- | --- |
| Farbschema | System, Hell, Dunkel | none / `data-theme="light"` / `data-theme="dark"` | palette and `color-scheme`; System follows `prefers-color-scheme` |
| Schriftgröße | S, M, L, XL | `data-font-size="s"` / none / `"l"` / `"xl"` | root font size 93.75 / 100 / 112.5 / 125 % of the browser's; type, spacing and touch targets are `rem` and scale; breakpoints stay |
| Bewegung | System, Aus | none / `data-motion="reduce"` | Aus zeroes every duration token like `prefers-reduced-motion` |
| Hoher Kontrast | off, on | `data-contrast="high"` | high-contrast palettes in light and dark (below), 3 px focus ring, `hc:` variant for extra edges |
| Mehr Abstand zwischen Buchstaben | off, on | `data-spacing="wide"` | letter spacing 0.05em, word spacing 0.16em on all text (within WCAG 1.4.12) |

`dark:`, `motion-reduce:`, `motion-safe:` and `hc:` honour the attributes. With reduced motion (system or attribute)
every duration token is `0ms`, and a safety net in `base.css` stops animations that bypass the tokens.

**Components.** `ComfortSettingsForm` (here) is the controlled form (`value`, `onChange`, `systemReducesMotion`).
The app wraps it as `ComfortSettings` in `apps/web/src/app/ComfortSettings.tsx`, which applies and stores every
change; WS-09 places that one in Profil → Einstellungen. Both are in the gallery and at `/dev/comfort`.

**Storage and no flash.** The platform settings table (IndexedDB, key `comfort`) is the source of truth, so backups
carry the settings. IndexedDB is asynchronous, so the app mirrors the values to `localStorage["dt-comfort"]` (wrapped
in try/catch; a per-device convenience). `prepaintScript()` generates a tiny classic script that the
`comfortPrepaint` Vite plugin (`apps/web/prepaint.ts`) puts at the top of `<head>` in both builds: it reads the mirror
synchronously and sets the attributes before the first paint. After start the store loads the table; a different
stored value wins and refreshes the mirror, a missing one is written back from the mirror, and a choice made while
loading is never overwritten. Without storage (private windows) the settings still apply for the visit.

**High contrast.** Same hues, stronger steps: secondary text near ink, darker lines and control borders, deeper
feedback and article inks; dark stays a soft slate. The token test requires every allowed pair to reach 7:1 for
text and 4.5:1 for focus, borders and fills in both high-contrast palettes, and never fall below the standard
palette. `contrast-report.md` lists all four palettes.

## Colour

Utilities: `bg-*`, `text-*`, `border-*`, `outline-*`, `fill-*`, `stroke-*` with the names below, e.g. `bg-surface-2`,
`text-ink-2`, `border-line-strong`. CSS: `var(--color-surface-2)`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` | `#f6f6f3` | `#1d2027` | page (paper) |
| `surface` | `#ffffff` | `#262a33` | cards, sheets, bars: one step up |
| `surface-2` | `#efefea` | `#30353f` | controls, insets inside a surface; hover on surface |
| `surface-3` | `#e3e3dc` | `#3a404c` | pressed, hover on surface-2, progress tracks |
| `ink` | `#16181d` | `#f0f1f4` | text, inverted chips and tooltips |
| `ink-2` | `#4c515c` | `#bcc2cd` | secondary text, inactive nav |
| `ink-3` | `#62676f` | `#a3aab6` | hints, placeholders (not on surface-3) |
| `on-ink` | `#ffffff` | `#1d2027` | text on ink (tooltip, toast action) |
| `line` | `#d8d8d0` | `#434a57` | decorative dividers only |
| `line-strong` | `#7a7f88` | `#7d8594` | boundaries of inputs and controls (3:1) |
| `hl` | `#ffd84a` | `#f0cf55` | the highlighter: endings, the answer, the current step |
| `hl-ink` | `#14161b` | `#1d2027` | text on `hl` (the only text colour allowed on it) |
| `hl-soft` | `#fff4c2` | `#453b1c` | a softer highlight: tips, the learner's own chat bubble |
| `brand` / `brand-soft` / `on-brand` | `#2b50d8` / `#e6ebfb` / `#ffffff` | `#8ea6ff` / `#2b3560` / `#1d2027` | primary buttons, links, focus, selection; soft: selected rows |
| `heute` / `heute-soft` | = `brand` / `brand-soft` | = `brand` / `brand-soft` | section hue of Heute |
| `kurs` / `kurs-soft` | `#c95a0a` / `#fbeadb` | `#f5a33a` / `#45301f` | section hue of Kurs (marks 3:1, never text) |
| `ueben` / `ueben-soft` | `#0a7fa3` / `#dcf0f6` | `#4fbfdc` / `#1b3a45` | section hue of Üben |
| `medien` / `medien-soft` | `#c43b72` / `#fae4ec` | `#f07fc0` / `#48253a` | section hue of Medien |
| `sprechen` / `sprechen-soft` | `#5c55a8` / `#ebe9f6` | `#b4aed8` / `#35334e` | section hue of Sprechen |
| `data` | = `brand`; the section hue under `data-section` | same | meters, week strip, current step, rings, charts |
| `ok` / `ok-soft` / `on-ok` | `#11703d` / `#e0f1e6` / `#ffffff` | `#6fd99d` / `#1d3a2a` / `#1d2027` | correct answers only |
| `bad` / `bad-soft` / `on-bad` | `#b3261e` / `#fbe6e3` / `#ffffff` | `#ff9a8f` / `#47221e` / `#1d2027` | wrong answers and errors only |
| `der` / `der-ink` | `#dfe9fb` / `#1f4e96` | `#22324e` / `#a9c8ff` | masculine (blue) |
| `die` / `die-ink` | `#f6e3f0` / `#8a2b6c` | `#43243b` / `#f4b2de` | feminine (plum) |
| `das` / `das-ink` | `#dcf0ec` / `#0f6158` | `#183b37` / `#8fdccf` | neuter (teal) |
| `focus` | = `brand` | = `brand` | focus ring (2 px, 2 px offset) |
| `scrim` | `rgb(16 18 22 / 0.42)` | `rgb(8 9 12 / 0.6)` | behind dialogs and sheets |
| `shadow` | `rgb(20 22 27 / 0.12)` | `rgb(0 0 0 / 0.36)` | colour of the overlay shadow |
| `ink-muted` | = `ink-2` | = `ink-2` | deprecated alias from the WS-00 placeholder; removed at Gate 1 |

Rules:

- **Allowed pairs only.** [`contrast-report.md`](contrast-report.md) lists every text/background and control pair with
  its ratio in both themes. A pair that is not listed is not allowed (e.g. `ink-3` on `surface-3`, `ink-2` on `hl`).
- **One accent.** `hl` marks what matters; never as decoration, and never as the only signal on a light surface (it is
  1.3:1 against white): pair it with text or an icon in `hl-ink`.
- **Green and red only for feedback.** That is why the gender colours are blue, plum and teal rather than the
  classic blue, red, green.
- **Gender colours are soft tints behind the article text**, never colour alone: `bg-der text-der-ink` with "der"
  written out.

## Type

Families: `font-sans` (Atkinson Hyperlegible Next, UI) and `font-serif` (Literata, German texts and examples).

The scale is fluid: the size grows linearly from a 360 px to a 1280 px viewport, inside `rem` bounds.

| Token | 360 px | 1280 px | Line height | Tracking |
| --- | --- | --- | --- | --- |
| `text-xs` | 13 px | 13 px | 1.4 | +0.01em |
| `text-sm` | 14 px | 15 px | 1.45 | +0.005em |
| `text-base` | 16 px | 17 px | 1.55 | 0 |
| `text-lg` | 18 px | 19 px | 1.45 | -0.005em |
| `text-xl` | 20 px | 22 px | 1.3 | -0.01em |
| `text-2xl` | 22 px | 26 px | 1.2 | -0.015em |
| `text-3xl` | 26 px | 32 px | 1.1 | -0.02em |
| `text-4xl` | 30 px | 40 px | 1.05 | -0.025em |
| `text-sentence` | 21 px | 24 px | 1.45 | -0.005em |

Design v2: every step carries its own leading and tracking (`--text-*--letter-spacing`), so `text-2xl` alone sets
size, leading and tracking. Small text opens up slightly, large text tightens and closes its leading. The comfort
setting "Mehr Abstand zwischen Buchstaben" still overrides all of it.

Weights `font-normal` 400, `font-medium` 500, `font-semibold` 600, `font-bold` 700. Tracking `tracking-tighter`
(-0.02em), `tracking-tight` (-0.01em). Leading `leading-none`, `-tight` 1.15, `-snug` 1.3, `-normal` 1.55, `-relaxed` 1.7.

Text styles set size, weight, leading and tracking together; prefer them over loose combinations:

| Utility | Use |
| --- | --- |
| `type-display` | hero number or greeting |
| `type-title` | page heading (h1) |
| `type-heading` | section heading (h2) |
| `type-subheading` | card or group heading (h3) |
| `type-body`, `type-small` | running text, secondary text |
| `type-label` | form labels, compact buttons, row titles |
| `type-meta` | small context under a figure or a row (13 px, never uppercase) |
| `type-figure` | the screen's answer figure (due reviews): 30-40 px, medium weight, tabular digits |
| `type-figure-sm` | sibling figures beside it (accuracy, streak): 22-26 px, same weight and digits |
| `type-sentence` | a German sentence in an exercise (serif) |
| `type-reading` | German reading text (serif, 1.7 leading); combine with `max-w-reader` |

No all-caps eyebrows, no monospace micro-labels.

## Spacing, layout, radii

- Spacing: 4 px steps (`p-1` = 4 px, `gap-4` = 16 px). Named: `touch` = 44 px (`min-h-touch`, `size-touch`) for every
  touch target; `gutter` = 16 → 32 px fluid page padding (`px-gutter`).
- Breakpoints: `sm` 640, `md` 768 (tablet), `lg` 1024 (desktop rail), `xl` 1280, `2xl` 1536 px. Mobile first; 360 px
  must work without horizontal scrolling.
- Widths: `max-w-reader` (68 characters), `max-w-page` (780 px, a single column), `max-w-wide` (1000 px), plus the
  standard `max-w-xs` … `max-w-6xl`.
- Radii: `rounded-xs` 4 px (tags), `-sm` 6 px (chips, small controls), `-md` 10 px (buttons, inputs, options),
  `-lg` 14 px (cards), `-xl` 18 px (sheets, dialogs), `rounded-full` (pills).

## Elevation

Elevation is tone, not shadow: `bg` (page) → `surface` (card) → `surface-2` (control inside a card) → `surface-3`
(pressed). Only floating layers get a shadow: `shadow-overlay` for popovers, dialogs, sheets and toasts,
`shadow-xs` for a raised segment thumb. Dialog backdrops use `bg-scrim`. `backdrop-blur-sm`/`-md` are available for a
translucent sticky header.

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `duration-fast` | 120 ms | hover, press, colour changes |
| `duration-base` | 180 ms | default for `transition`; small enter animations |
| `duration-slow` | 280 ms | sheets, dialogs, page transitions |
| `ease-out` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | things entering (default) |
| `ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | things leaving |
| `ease-in-out` | `cubic-bezier(0.45, 0, 0.25, 1)` | things moving on screen |
| `animate-fade-in`, `-fade-out`, `-rise-in`, `-scale-in` | built from the tokens above | enter and exit (feedback, popovers, dialogs) |
| `animate-slide-up`, `-slide-down`, `-slide-in-end`, `-slide-out-end` | built from the tokens above | sheets: bottom drawer on phones, side panel from 768 px |
| `animate-spin`, `-pulse`, `-indeterminate` | loaders | stopped by the reduced-motion safety net |
| `animate-pop`, `animate-nudge` | 280 ms | feedback: the check pops for a correct answer, the panel nudges sideways for a wrong one |
| `stagger` (utility) | 30 ms steps, capped at the 8th child | children rise in one after another; set by `List stagger` on first load only |

Motion is subtle and purposeful; with reduced motion all durations are 0 (see above). Use `transition` with the
default duration rather than raw `duration-150`.

### Where things move (task 1.4)

| Motion | Where | Notes |
| --- | --- | --- |
| Page transition | `apps/web/src/app/transitions.ts`, `shell.css` | View Transitions API through the router (`defaultViewTransition`); only `<main>` (`view-transition-name: page`) fades out (120 ms) and rises in (180 ms), the chrome stays. Without the API: a 180 ms fade on `<main>` |
| List stagger | `List stagger` (`true` or a key) | first mount only; with a key only the first time in a visit, so returning to a page shows it at once; rows added later never animate |
| Feedback | `FeedbackPanel` (`animate`, default on) | correct/acceptable: check pops; wrong: panel nudges; partial: rises. Plays on mount; key the panel by attempt to replay it after a new check. `feedbackMotion(verdict)` says which |
| Flashcard flip | `Flashcard` | 3D turn over `duration-slow` (280 ms), transform only |
| Sheet drag-to-dismiss | `Sheet` on phones (handle strip, `touch-action: none`) | follows the finger via an inline transform (no React render per frame); closes past 30 % of its height or on a flick (≥ 0.5 px/ms over ≥ 24 px), otherwise springs back. Keyboard and screen readers: Escape or the close button |

**Reduced motion** (system or comfort setting "Bewegung: Aus") zeroes the duration tokens, and the safety net in
`base.css` also zeroes animation and transition delays (a stagger never holds content back) and removes the
view-transition animations. The sheet does not follow the finger then, but a long pull still closes it.
`apps/web/e2e/motion.spec.ts` checks with `document.getAnimations()` that nothing runs longer than 0.01 ms or with a
delay on load, after a wrong answer, a flip, opening and closing the sheet and a page change, for both sources.

**Performance note.** Everything animates `transform` and `opacity` only. Lab numbers from the e2e note (headless
Chrome, 4× CPU throttling, software rendering, phone viewport): sheet open 25 frames in 400 ms, average 16.1 ms,
p95 16.7 ms; flashcard flip average 22.6 ms with one long first frame (the click and React commit, about 100 ms),
then on frame. The 60 fps target on a mid-range Android phone (Chrome DevTools performance trace on the device)
is a manual check still to do.

## Focus

`:focus-visible` gets a 2 px `focus` outline with a 2 px offset everywhere (`base.css`). Custom controls built on
React Aria use `data-focus-visible:focus-ring`.

## Fonts

Atkinson Hyperlegible Next (200–800) and Literata (200–900) as variable woff2 files from the
`@fontsource-variable/*` npm packages, bundled with the app, `font-display: swap`. No request goes to Google Fonts or
any CDN; the e2e tests fail if one does.

| Build | Faces | Size |
| --- | --- | --- |
| web, native apps | latin + latin-ext of both families, Literata italic; each file loads only when a page uses its characters (`unicode-range`) | 34 KB (Atkinson) and 52 KB (Literata) for the latin uprights; 245 KB for all six files |
| single file | latin uprights of both families, inlined as `data:` URIs (via an alias in `apps/web/vite.singlefile.config.ts`) | about +120 KB in the HTML file (471 KB in total); latin-ext characters fall back to system fonts, italic is synthesised |

German text, „“ quotes, – and € are in the latin subset. Licences: SIL Open Font License 1.1, texts in
[`fonts/`](fonts/); the shipped CSS keeps the copyright notice. The "Über und Lizenzen" page (WS-09) should list both.

## Components

All exported from `@dt/ui`, built on React Aria Components (keyboard, focus management, screen reader semantics)
and styled only with the tokens. Features compose these; when two features need the same pattern, it moves here
(WS-01 reviews UI pull requests for that).

| Group | Components | Notes |
| --- | --- | --- |
| Actions | `Button` (primary, secondary, raised, ghost, danger; md 44 px, lg 50 px; `isPending`), `ButtonLink` (a link styled as a Button, for "Wiederholung starten"), `IconButton`, `Link`, `SegmentedControl`, `Toggle`, `Chip`, `ChipGroup` | `IconButton` needs `label` (name + tooltip). `raised` is the secondary action on tinted panels. `Toggle` is a switch. `SegmentedControl` is a radio group. |
| Layout | `Card` (surface, inset, highlight), `List` + `ListItem` (static, `href`, `onPress`), `Section` | `Section` is a region named by its h2/h3. |
| Overlays | `Dialog`, `Sheet`, `DialogTrigger`, `Popover`, `Tooltip` + `TooltipTrigger`, `ToastRegion` + `showToast` | `Sheet` is a bottom drawer below 768 px and a side panel above. Toasts: the shell mounts one `ToastRegion` (task 1.3); `showToast({ title, description, tone })` from anywhere. |
| Data | `Tabs`/`TabList`/`Tab`/`TabPanel`, `ProgressBar`, `ProgressRing`, `StepProgress`, `LevelBadge`, `ArticleTag`, `StatTile`, `Bars`, `Sparkline`, `Figure`, `Meter`, `WeekStrip`, `EmptyState`, `InProgressState`, `Skeleton`, `SkeletonText`, `Loading` | Charts: one series, thin marks, hover and keyboard tooltip, a hidden table with every value. Design v2 data marks (`DataMarks.tsx`): `Figure` (value, grey unit, label; `missing` for a small grey dash), `Meter` (thin ink bar at the true ratio, no stub at zero), `WeekStrip` (days as columns, today in ink under the highlighter, values written above). `StepProgress`: one segment per step of a round, right filled, wrong hollow, current under the highlighter (`SessionLayout` uses it when `progress.steps` is set). `InProgressState`: the one honest state of a feature still being built (dashed slot, one sentence, the nearest thing that works); `PlaceholderPage` uses it. |
| Input | `TextField` (`variant="answer"` for German answers), `TextArea` (word counter, `minWords`/`maxWords`), `UmlautBar`, `SearchField` | `UmlautBar` inserts at the caret of `targetRef` and fires the field's `onChange`; shift is one-shot. |
| Learning | `ExerciseFrame`, `ExerciseSentence`, `Gap`, `ChoiceGroup` + `ChoiceOption`, `Tile` + `TileGroup`, `ChatLog` + `ChatBubble`, `Flashcard`, `AudioPlayerBar`, `WordPopover`, `FeedbackPanel` | Shells for later lanes: `AudioPlayerBar` (the caller owns playback), `WordPopover` (content from WS-12), `FeedbackPanel` (error list from WS-03). |

Conventions:

- **German strings** built into components (Schließen, Lücke, Wörter …) live in `src/strings.ts` and can be overridden
  per prop, so i18n (task 1.7) can take them over.
- **The app provides** React Aria's `I18nProvider locale="de-DE"` and `RouterProvider` (in
  `apps/web/src/routes/__root.tsx`), so number formats are German ("60 %") and `href` navigates client-side.
- **Status is never colour alone**: correct/wrong options and tiles carry an icon and a hidden "richtig"/"falsch",
  feedback says the verdict in words, the article is always written next to its tint.
- **Live regions**: `ExerciseFrame` announces its feedback slot, `ChatLog` is a log, `Flashcard` announces the back on
  the first flip, `Loading` says "Wird geladen …" once.
- **Choices made**: Sheet uses React Aria's stable `Modal` with our own drag-to-dismiss on the handle (task 1.4;
  React Aria's newer `Sheet` with snap points was not needed); Toast wraps React Aria's `UNSTABLE_Toast*` API in one file; the audio
  position is a native range input because React Aria's slider cannot say "1:23 von 4:56".

## App shell (task 1.3)

The shell itself lives in `apps/web/src/app/Shell.tsx`; its presentational parts are here (`src/shell/`), so they are
tested with the components and can be reused by another app target.

| Part | Where | Notes |
| --- | --- | --- |
| `TabBar` | phones and tablets (< 1024 px) | fixed bottom bar, 64 px + bottom safe area; sets `[data-app-tabbar]`, so the app's CSS gives `--app-bottom-inset: 4rem` |
| `NavRail` | desktops (≥ 1024 px) | sticky left rail: brand, search, sections with their secondary items indented, daily status and Profil at the bottom |
| `AppHeader` | phones and tablets | sticky, translucent, below the status bar; sets `[data-app-header]` → `--app-top-inset` |
| `SubNav` | phones and tablets | the pages of the current section as pills (Üben: Training, Karteikarten, Prüfung, Grammatik; Medien: Lesen, Hören) |
| `ProfileMenu` | header (icon) and rail (row) | a disclosure navigation (button with `aria-expanded` + a `nav` of links), not `role="menu"`: these are places to go |
| `SearchDialog` | ⌘K / Ctrl+K and the search buttons | React Aria `Autocomplete`: the field keeps focus, arrows move through results, Enter opens one; German idle, loading, empty and failure states |
| `BrandLink`, `BrandMark` | header and rail | the legacy "de" mark; the letters are CSS so the link's name is "Deutsch-Trainer, zu Heute" |
| `DailyStatus` | header and rail | goal ring and streak (placeholder numbers until WS-10) |
| `SkipLink` | first Tab stop | moves focus to `#main` by script, so it also works with the hash routes of the single file |
| `AppChromeContext` / `useAppChrome()` | provided by the shell | `enterSession()` hides the chrome, `goBack(fallbackHref)` goes back like the platform does |

`aria-current`: exactly one link on screen carries `"page"` (the most specific one: a sub-nav pill, a rail child or
a Profil link). A tab or rail section that only *contains* the page carries `"true"`, and so does the Profil
button while one of its pages is open. Colour is never the only signal: the current tab is also bold.

Insets for fixed chrome (CSS variables on `:root`, from `apps/web/src/styles/shell.css`): `--app-top-inset` (sticky
header including the top safe area) and `--app-bottom-inset` (tab bar, *without* the bottom safe area, which
consumers add with `env(safe-area-inset-bottom)` as `ExerciseFrame` and `ToastRegion` do). Both are 0 with the rail
and on session screens. `scroll-padding` uses them, so focused elements never hide under the chrome (WCAG 2.4.11).

## Page templates (task 1.5)

Features compose these instead of laying out pages themselves (`src/layouts/Layouts.tsx`, all in the gallery under
"Seitenvorlagen" and at `/dev/session`):

| Template | Use | Layout |
| --- | --- | --- |
| `PageHeader` | top of every page | optional `back` ("Zurück", via `useAppChrome().goBack`), meta line, h1 (`type-title`), lead, actions; `level` 2/3 inside panes |
| `ListPage` | chapter list, deck list, archive, settings | `PageHeader` + toolbar + body; 780 px column (`width="wide"`: 1000 px) |
| `MasterDetail` | chapter list + chapter, article list + reader, deck list + review | side by side from 768 px with a sticky list; on phones the list, then the detail (selection belongs in the URL so the back button returns to the list) |
| `ReaderLayout` | articles, reading texts | Literata (`type-reading`), at most 68 characters per line (`max-w-reader`), `lang="de"`, source and licence under the text, glossary beside it from 1280 px |
| `SessionLayout` | an exercise round, a role-play, a review | hides tab bar, header and rail while mounted; slim header with "Beenden", title (h1) and progress; actions stuck to the bottom within thumb reach |
| `DashboardGrid` + `DashboardCell` | Heute, Fortschritt | 1 column, 2 from 768 px, 3 from 1280 px; cells span 2 or the full row |

The shell focuses the page's h1 after every change of path and sets the document title from it ("Kurs –
Deutsch-Trainer"), so every page needs exactly one h1, which the templates provide.

## Installable web app and offline (task 1.8)

| Piece | Where | Notes |
| --- | --- | --- |
| Manifest | `apps/web/pwa.config.ts` | name, `lang: "de"`, standalone, relative `start_url`/`scope` (works under a GitHub Pages base path), theme and background colour = the `bg` token |
| Icons | `apps/web/public/icons/` | the legacy "de" mark (ink tile, highlighter stroke, Literata Bold): 192 and 512 px, a maskable 512 px, the 180 px Apple touch icon and `favicon.svg`; regenerate with `pnpm --filter @dt/web icons` after a token or mark change (colours are read from `tokens.css`) |
| Head tags | `headTags()` in `pwa.config.ts` | `theme-color` per colour scheme from the tokens, icons, iOS title; the single file gets the favicon inline |
| Service worker | vite-plugin-pwa (Workbox `generateSW`) | precaches JS, CSS, HTML, the woff2 fonts, icons and the course content chunks in `public/content/**/*.json` (WS-02's compiler output); `navigateFallback` serves deep links offline; daily articles, videos and AI stay online-only |
| Updates | `apps/web/src/app/PwaPrompts.tsx`, `update.ts` | prompt-based: "Neue Version verfügbar" with "Neu laden" (a toast `action`), never a silent reload; held back while a session screen is open. "Offline bereit" after the first install |
| `OfflineBadge` | header and rail | "Offline" status while there is no network |
| `InstallCard` + `useInstallPrompt()` | for Profil (WS-09, 9.5) | `apps/web/src/app/install.ts` keeps Chromium's `beforeinstallprompt` from boot on; on iOS the card explains "Teilen → Zum Home-Bildschirm" |

Budgets: `apps/web/e2e/budgets.spec.ts` fails a PR when the initial JS (entry chunk and its static imports) passes
180 KB gzip or any lazy chunk passes 100 KB gzip. Search, the update prompts and the gallery load lazily. Lighthouse
(mobile performance ≥ 90, LCP ≤ 2.5 s, CLS < 0.1, total blocking time as the lab stand-in for INP) is an on-demand
workflow (`.github/workflows/lighthouse.yml`, config `apps/web/lighthouserc.json`): three runs per page take minutes
and simulated throttling varies between runners, so it is not a gate on every PR.

Feature routes: lanes should load their page components lazily
(`component: lazyRouteComponent(() => import("./Page.js"), "Page")`, as `src/dev-ui/routes.ts` does), so a feature's
code is a route chunk instead of growing the initial bundle.

## Gallery

`/dev/ui` (`apps/web/src/dev-ui`) shows every component and state, colour swatches with their current values, the
text styles, and the real comfort settings at the top (they persist on the device; `/dev/comfort` shows them above
a smaller sample of actions and learning components). It is part of the web build so the Playwright tests (which run against the production
build) reach it, but it is never linked, sets `noindex`, and its code is a separate chunk (about 81 KB gzip) loaded
only when the URL is opened. `flags.devGallery` leaves it out of the single-file build.

## Tests

`pnpm --filter @dt/ui test` runs the component tests (Testing Library, jsdom, German locale: roles, names, keyboard,
states, callbacks) and `test/tokens.test.ts`, which parses `tokens.css` and fails when:

- a pair in `src/tokens/pairs.ts` falls below WCAG 2.2 AA in light or dark (4.5:1 text, 3:1 focus/controls/fills),
  or below 7:1 / 4.5:1 (or the standard ratio) in the high-contrast palettes;
- the high-contrast blocks miss a colour token or the two dark high-contrast blocks differ;
- the two dark blocks (system and `data-theme`) differ, or a colour token has no dark value;
- a colour other than the overlays is not opaque hex, or the dark palette contains black;
- a duration leaves 120–280 ms, reduced motion does not zero it, or an animation ignores the duration tokens;
- the type scale is out of order, not `rem`-bounded, or body text drops below 16 px;
- `contrast-report.md` is out of date. After an intended token change run `pnpm --filter @dt/ui test -u`.

The Playwright spec `apps/web/e2e/design-tokens.spec.ts` checks the same rules in the built app: theme switching,
reduced motion, fonts from the app's own origin and from the offline single-file build. `apps/web/e2e/dev-ui.spec.ts`
runs axe (no serious or critical violations) on the gallery in light and dark, also with a dialog and a sheet open,
checks 360 px for horizontal scrolling, and drives a choice exercise and the umlaut bar by keyboard.
`apps/web/e2e/comfort.spec.ts` tries every comfort option in light and dark with axe, the whole gallery in high
contrast, persistence across reloads (also with every script file blocked, so only the pre-paint script runs), the
settings table as source of truth, sync between tabs, the single file from `file://`, and XL text with wide spacing
at 360 px on every page.

## From the legacy app

| Legacy (`legacy/src/styles.css`) | Token |
| --- | --- |
| `--bg`, `--surface`, `--surface-2`, `--surface-3` | same names |
| `--ink`, `--ink-2`, `--ink-3`, `--on-ink`, `--line` | same names; `ink-3` slightly darker for 4.5:1 on `surface-2` |
| `--hl`, `--hl-ink`, `--hl-soft`, `--ok`, `--ok-soft`, `--bad`, `--bad-soft` | same names |
| `color: #fff` on `.chip.right/.wrong` | `on-ok`, `on-bad` |
| `--r-s`, `--r-m`, `--r-l`, sheet 18 px | `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl` |
| `--ease` | `ease-out` |
| `--sans`, `--serif` | `font-sans`, `font-serif` |
| new | `line-strong`, `focus`, `der`/`die`/`das`, `scrim`, `shadow`, fluid type, motion durations |
