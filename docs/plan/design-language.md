# Design language: Klar (design v5)

**Klar (v5, 2026-10-24)** replaces Lavendel (v4–v4.1). The owner found Lavendel dense in Sprechen, Kurs hard to
navigate and the pastel look "AI slop". v5 keeps what the learner relies on (the highlighter for the answer, article
colours, green and red for feedback, the two fonts, the 3D emoji, the accessibility rules) and changes the frame:
a warm off-white page, white cards, one royal-blue action colour, a dark hero on Heute, a collapsible sidebar,
chapter cards with covers in Kurs and a list beside the selected scene in Sprechen.

It follows the floor rules of the Hallmark skill: tokens only, motion on `transform` and `opacity` only, never
`transition: all`, no tracked-caps eyebrows, no blobs, no purple-blue gradients, every animation with a reduced-motion
fallback; accent colour only for action and selection; motion shows a change of state.

Tokens: `packages/ui/src/styles/tokens.css`. Contrast and hue distance: `packages/ui/contrast-report.md`.

## 1. Principles

1. **Calm first.** A warm off-white page, white cards and lots of room. One thing per screen is loud: the next step.
2. **Clear, not cute.** Corners are generous and shadows soft, but contrast, touch targets and focus rings follow
   WCAG 2.2 AA everywhere, in light, dark and high contrast.
3. **Colours that mean something.** Blue says what to do, ink says where you are, a section hue says which section.
   Everything else is warm neutral.
4. **Pills for what you press, cards for what you read.**
5. **Every place has a face.** A section, a chapter, a scene, an empty list and a result each show one 3D emoji.
6. **Navigation you can see.** Lists and their detail sit side by side on desktops (Sprechen), chapters are cards
   you can scan (Kurs), the parts of a chapter are tabs. No long single panels.

## 2. Surfaces

| Layer | Token / utility | Use |
| --- | --- | --- |
| Page | `body` (= `bg-wash`, flat `bg`) | Warm off-white, no glow |
| Card | `bg-surface rounded-lg shadow-card` | Content blocks; add `lift` when the whole card is a link |
| Inset | `bg-surface-2` | Fields of tone inside a card: tracks, quiz area, word panel, wells |
| Hero | `bg-hero rounded-xl` | Dark panel with a warm glow in one corner; the Heute greeting and the Sprechen scene header |
| Feature | `bg-feature rounded-xl` (Card `tone="feature"`) | A soft blue-to-blush panel for the one highlighted block (Frage des Tages, Auftakt) |
| Floating | `shadow-overlay` | Tab dock, dialogs, sheets, popovers, toasts, a lifted card on hover |

At most one hero and one feature panel per screen; never long body text on either.

## 3. Shapes

- Controls: `rounded-full`. Buttons 44 px (`md`) or 52 px (`lg`); icon buttons and wells 44 px circles.
- Cards `rounded-lg` (24 px); hero and feature panels `rounded-xl` (32 px); fields `rounded-md` (16 px).

## 4. Colour roles

| Role | Tokens | Where |
| --- | --- | --- |
| Action | `brand` (royal blue), `on-brand`, `brand-soft` | Primary buttons, links, focus ring, marked words in a text |
| Place | `ink`, `on-ink` | Selected pill: rail item, tabs, segmented control, chips, the current chapter |
| Section | `heute`(=brand) `kurs` `ueben` `medien` `sprechen` + `-soft` | Section emoji wells, chapter cover tints, data marks |
| Hero | `hero`, `hero-glow`, `on-hero`, `on-hero-2` | Dark hero panels only |
| Answer | `hl`, `hl-soft`, `hl-ink` | Endings, the answer, the selected word, the wordmark |
| Feedback | `ok`, `bad` (+ `-soft`, `on-`) | Right and wrong only |
| Articles | `der`, `die`, `das` (+ `-ink`) | Always together with the article text |

## 5. Patterns

- **Sidebar (desktop):** white, full height, collapsible (`dt-rail` in local storage). Each section is a row with
  its emoji in a soft well, its label and a count ("3 fällig", "Kap. 2", 146); the current section is an ink pill and
  its pages open under it. At the bottom: the Tagesziel panel and the "Dein Lernprofil" row. Collapsed, only the
  wells, the goal ring and the avatar remain, each with its name for screen readers.
- **Tab dock (phones):** a white pill floating above the safe area; each item shows its emoji and label.
- **Heute hero:** avatar, a chip with greeting, date and streak, the week as seven day tiles, a serif question
  ("Bereit für deine 10 Minuten Deutsch?") and one line on what comes next.
- **Kurs:** a "continue" card with a banner cover, then a grid of chapter cards (cover, "Kapitel N" chip, title,
  themes, progress). A chapter: header card with banner, a strip of the other chapters, and tabs (Lesetexte,
  Wortschatz, Grammatik, Mehr). The reader marks the module's words in the text; tapping one explains it in the word
  panel beside the text (below it on phones). Read-aloud uses the device's voice.
- **Chapter covers:** a bundled picture under `public/images/kurs/<id>.webp` when listed in `KURS_IMAGES`, otherwise
  the chapter's two emoji on a soft tint.
- **Sprechen (desktop):** the scenario list on the left (emoji avatar, title, partner, level, goal dots; arrow keys
  move), the selected scene on the right (hero header, opening line, goals and phrases, one start button). Phones keep
  the list and the start dialog.
- **Page titles:** `type-display` with an emoji well and one lead line in `ink-2`.

## 6. Life: emoji, avatars, motion

| Piece | Component (`@dt/ui`) | Where |
| --- | --- | --- |
| Emoji | `Emoji name size` | Inline next to a figure, chapter covers, scene avatars |
| Emoji well | `EmojiWell name tone size` | Page titles, entry cards, topic groups, rail rows |
| Avatar | `Avatar name size` | The learner (hero, sidebar), dialogue characters |
| Empty state | `EmptyState emoji` | Large emoji above the title |
| Celebration | `Celebration`, `Confetti` | End of a round or a text; confetti only for a good result |

- **Set:** Microsoft Fluent Emoji 3D (MIT), 128 px WebP in `packages/ui/src/emoji/assets/`, emitted as files and
  precached for offline use (never inlined into the entry chunk). Add a file and a line in `names.ts` for a new one;
  never use system emoji characters.
- **Motion:** pills press to 97 %, linked cards lift 2 px on hover (`lift`), lists rise in (`stagger`), the selected
  word and quiz feedback pop or nudge once, cover emoji tilt on hover. All of it is off with reduced motion.
- **Icons:** lucide line icons for controls; emoji are for identity and mood, never a control's only content.

## 7. Not allowed

- Gradients other than `bg-feature` and the hero glow; decorative blobs; glass behind text; purple-blue gradients.
- System emoji characters in copy, rows of emoji; tracked-caps eyebrows, monospace micro-labels.
- Borders as the main structure inside cards (use tone steps); raw hex values in components.
- Pure black in dark mode; a large saturated field behind body text.
- Colour as the only signal.

## 8. Dark and high contrast

Dark is a warm charcoal (`bg` #1c1b18), cards one step lighter, the hero darker with an ember glow, brand a light
periwinkle. High contrast keeps the hues and deepens every step. The token tests check every pair and keep the
section hues apart from feedback, the highlighter and the article colours.
