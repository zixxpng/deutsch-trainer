# Design language: Lavendel (design v4)

Lavendel replaces the workbook look of design v1–v3 (paper, ink, one highlighter, borders and stripes). It keeps
what the learner relies on (the highlighter for the answer, article colours, green and red for feedback, the two
fonts, the accessibility rules) and changes the feel: soft, airy and friendly, like a calm study app rather than a
printed workbook.

Tokens: `packages/ui/src/styles/tokens.css`. Contrast and hue distance: `packages/ui/contrast-report.md`.

## 1. Principles

1. **Calm first.** A pale lavender page, white cards and lots of room. One thing per screen is loud: the next step.
2. **Soft, not vague.** Corners are generous and shadows are soft, but text contrast, touch targets and focus rings
   follow WCAG 2.2 AA everywhere, in light, dark and high contrast.
3. **Three colours that mean something.** Violet says what to do, ink says where you are, a section hue says which
   section. Everything else is neutral lavender grey.
4. **Pills for what you press, cards for what you read.** If it is a control it is round; if it holds content it is a
   card.

## 2. Surfaces

| Layer | Token / utility | Use |
| --- | --- | --- |
| Page | `body` (= `bg-wash`) | `bg` with a lavender glow on top and a blush glow in the far corner |
| Card | `bg-surface rounded-lg shadow-card` (Card, List, StatTile) | Content blocks on the page |
| Inset | `bg-surface-2` | Fields of tone inside a card: segmented track, search field, secondary buttons, icon wells |
| Feature | `bg-feature rounded-xl` (Card `tone="feature"`) | The one hero block of a screen: the next step |
| Floating | `shadow-overlay` | Tab dock, dialogs, sheets, popovers, toasts |

Never put a feature panel behind long text, and never show more than one per screen.

## 3. Shapes

- Controls: `rounded-full`. Buttons 44 px (`md`) or 52 px (`lg`) high; icon buttons and icon wells 44 px circles.
- Cards: `rounded-lg` (24 px). Feature panel and the desktop rail: `rounded-xl` (32 px). Fields: `rounded-md` (16 px).
- Radii scale: `xs` 6, `sm` 10, `md` 16, `lg` 24, `xl` 32 px.

## 4. Colour roles

| Role | Tokens | Where |
| --- | --- | --- |
| Action | `brand`, `on-brand`, `brand-soft` | Primary buttons, the round arrow of the main action, links, focus ring |
| Place | `ink`, `on-ink` | Selected pill: sub navigation, segmented control, tabs, chips; `ink` button variant |
| Section | `heute`(=brand) `kurs` `ueben` `medien` `sprechen` + `-soft` | Section icon and its well, data marks, current item of the tab dock |
| Wash | `brand-soft` → `blush` | Page wash and feature panel only |
| Answer | `hl`, `hl-soft`, `hl-ink` | Endings, the answer, the current step, the wordmark |
| Feedback | `ok`, `bad` (+ `-soft`, `on-`) | Right and wrong only |
| Articles | `der`, `die`, `das` (+ `-ink`) | Always together with the article text |

Section hues: Heute violet, Kurs orange, Üben teal, Medien rose, Sprechen blue.

## 5. Patterns

- **Hero / next step:** feature panel, section icon in a white well, a medium-weight heading, one violet pill button.
- **Entry card** (as in "Kurs fortsetzen", "Prüfung simulieren"): white card, section icon in its soft well on the
  left, title and one line, a round 44 px arrow on the right (`surface-2`; violet on the main action).
- **Pill rows:** sub navigation and filters scroll sideways; the current pill is ink, the others white with a soft
  shadow.
- **Tab dock (phones):** a white pill floating 12 px above the bottom edge and the safe area; each item has its icon
  and label; the current item's icon sits in a filled pill of its section hue.
- **Rail (desktop):** a floating white panel with rounded corners; the current item is a pill in its section's soft
  tint.
- **Page titles:** `type-display` (up to 40 px, medium weight) with the date or a short lead under it in `ink-2`.

## 6. Not allowed

- Gradients other than the two washes; decorative blobs; glass effects behind text.
- Emoji in the interface, all-caps eyebrows, monospace micro-labels.
- Borders as the main structure (use tone steps); raw hex values in components.
- Pure black in dark mode; a large saturated field behind body text.
- Colour as the only signal (the dock keeps its labels; articles keep their word; feedback keeps its icon and text).

## 7. Dark and high contrast

Dark is a soft plum slate (`bg` #1f1c2a), cards one step lighter, the wash in deep violet and plum. High contrast
keeps the hues and deepens every step (7:1 text). Both are generated from the same tokens; the token tests check
every pair and keep the section hues apart from feedback, the highlighter and the article colours.

## 8. Rollout

1. Tokens, shared components and shell (done in the first Lavendel pull request), with Heute and the Üben hub as the
   reference screens.
2. Each feature lane moves its own screens onto the patterns above: replace hand-made `rounded-lg bg-surface` blocks
   with Card / List, put section icons in wells (`SectionIcon well`), and use one feature panel per screen.
