# Feedback (`GradeFeedback`)

The feedback component of WS-03 (task 3.11): a `GradeResult` from `@dt/grader` rendered on the `FeedbackPanel` shell
of `@dt/ui`. Every feature that grades typed answers uses it (Üben, Karteikarten, Lesen, Hören, Sprechen, Prüfung).
Demo with live grader output for gold-set answers: `/dev/feedback` (web build only, not linked).

## Switching from `FeedbackPanel` (WS-02)

```tsx
import { GradeFeedback } from "../feedback/GradeFeedback.js";

// before
<FeedbackPanel verdict={result.verdict} yourAnswer={answer} solution={solution} explanation={ex} actions={next} />
// after
<GradeFeedback result={result} answer={answer} task={task} solution={solution} explanation={ex} actions={next} onAppeal={record} />
```

Import from `GradeFeedback.js`, not from the feature's `index.tsx`: the manifest is in the initial bundle, the
component (and the grader) should stay in your route chunk. Put it in `ExerciseFrame`'s `feedback` slot as before;
that slot is the polite live region, so the whole result is announced once when it appears.

## Props

| Prop | Meaning |
| --- | --- |
| `result` | the `GradeResult` (required) |
| `answer` | the learner's answer exactly as typed (required); error spans point into it |
| `task` | the `GradeTask`: decides the appeal, the rubric view (measured vs. self-assessed) and the report |
| `level` | exercise level, for the report |
| `helperLang` | language of `GradeError.helper` (default `"en"`); sets `lang` and `dir` |
| `ruleHref` | `(refId) => href` for "Regel ansehen"; default `/grammatik/<refId>`; `null` hides the links |
| `isAiFinding` | `(error, index) => boolean` for the "Vorschlag der KI" label; default: every finding of a result with `layer: "ai"` |
| `whyExtra` | extension point for "Warum?": e.g. the AI `explain` answer later; shown after the taxonomy explanations |
| `appeal` | `"auto"` (default: offered for closed tasks the grader did not accept) or `"never"` |
| `onAppeal` | `(event: AppealEvent) => void`: the learner said "Meine Antwort stimmt auch" |
| `appealed` | controlled appeal state, e.g. after a remount |
| `reportBaseUrl` | GitHub new-issue URL of "Fehler melden" (default: this repository); `null` hides it |
| `onSelfAssess` | `(items) => void` when the learner ticks a self-assessed rubric criterion |
| `headingLevel` | level of the sub-headings (default 3, below an exercise's h2) |
| `title`, `solution`, `explanation`, `actions`, `children`, `className` | as on `FeedbackPanel`; `solution` shows when the grader has no corrected version; `explanation` (the exercise's own explanation) opens "Warum?" |

## What it shows

- **Answer with highlights**: each finding is a button (Tab, Enter) that opens a popover with label, message,
  suggestion, helper-language line, "Regel ansehen" and the AI label. Major: wavy underline in `bad`; minor: dashed
  underline in `ink-2`; a missing word or comma is a caret button; overlapping findings share one mark. A small number
  links each mark to the numbered list below; the button's name says "Fehler 1: kommt", never colour alone.
- **Korrektur**: word-level diff to `result.corrected`. Deleted words struck through, new words bold and underlined,
  the changed ending on the highlighter; a legend says so in words, and screen readers get "Richtig ist: …" plus the
  removed and new words.
- **Findings list**, the grader's general explanation, **"Warum?"** with the taxonomy explanation per tag
  (+ `explanation`, + `whyExtra`).
- **Checkliste** for open tasks: measured criteria as bars ("1 von 2"), the ones the analysis cannot judge without AI
  as checkboxes for self-assessment. The title says "Dein Text im Überblick." instead of "Fast richtig.", because
  nothing was graded.
- **Appeal without AI** (task 3.9): "Meine Antwort stimmt auch" calls `onAppeal` with an `AppealEvent`. Record it as
  the answer's outcome: `event.outcome` (`acceptable`, score 0.9) fits `LearningEvent.outcome`, `event.meta`
  (`appeal: "self"`, `originalVerdict`, `originalScore`) goes into `LearningEvent.meta`, `event.srsRating` is 3. The
  corrections stay visible (counting it does not mean the grader agrees). Then "Fehler melden" opens a prefilled
  GitHub issue in a new tab (exercise id, solutions, answer, verdict; no personal data, nothing sent by the app).

With AI later (lane 3c): pass the AI result as `result` (its `layer: "ai"` labels the findings and the correction),
the `explain` text as `whyExtra`; the AI appeal can replace `onAppeal`'s self flag by an upgraded `result`.

## Files

| File | Content |
| --- | --- |
| `GradeFeedback.tsx` | the component |
| `strings.ts` | German UI strings (for i18n, task 1.7) |
| `report.ts` | "Fehler melden" URL builder |
| `demo/` | `/dev/feedback` page and its gold-set cases |
| `GradeFeedback.test.tsx` | component tests (jsdom) |

Pure logic (highlight segments, diff, rubric view, appeal event) is in `@dt/grader` (`packages/grader/src/feedback`).
