# @dt/engine

The adaptive engine of the B2/C1 practice (port of `legacy/src/js/42-adapt.js` and the session flow around it) and
the import of progress from the legacy app. Pure functions, browser-safe, no `Math.random`.

**Owning workstream:** [WS-02 (Content and engine port)](../../docs/plan/workstreams/ws-02-content-port.md), lane 2c
(tasks 2.4 and 2.7).

```sh
pnpm --filter @dt/engine test        # unit + parity + import tests, with coverage (threshold: 80 % lines)
pnpm --filter @dt/engine typecheck
```

## What it does

| Part | Legacy | Here |
| --- | --- | --- |
| Topic rating (Elo) | `getR`, `startR`, `elo`, `itemD`, `mastery`, `adaptRecord`, `adaptRecordSimple` | `state.ts`, `record.ts` |
| Mode choice and eligibility | `modesFor`, `pickMode`, `kasusAuto` | `modes.ts` (eligibility from lane 2b's `mode:*` tags) |
| Item memory (Leitner) | `kt6-items`, `BOXDAYS`, `saveAdapt` pruning | `review.ts` (`ReviewScheduler`), `record.ts` |
| Rounds, due items, requeue | `startRound`, `newRound`, `genericNext`, `genItem`, `roundCount`, `requeueG`, `reviewNext`, Kasus `nextCur`/`requeue` | `engine.ts` |
| Gemischt | `mixPick`, `visibleTopics` | `engine.ts` (`mixPick`), `topics.ts` |
| Round summary data | `renderRoundSummary` | `RoundSummary` (numbers, heading, message id; texts in `ROUND_MESSAGE_TEXT`) |
| Placement | `startPlacement`, `placementItem`, `placementAnswer`, `placementResult` | `placement.ts`, `engine.ts` (WS-10 extends it) |
| Progress | `levelWord`, `tScore`, `chProgress`, `gramLevels`, weak topics | `progress.ts` |
| Legacy import | backup text, `kt*` keys | `legacy-import/` |

Constants are unchanged: `LVBASE` G 1000 / B2 1120 / C1 1240, `MODEOFF` mc −120 / tl −20 / type +110 / write +170,
`KASUSOFF`, target success 0.72, K 48/32/20 (Kasus 40/24), boxes 0/1/3/7/14/30/60 days, rounds of 10 with up to 4
due items (every third item), 3 in Gemischt, review rounds up to 20, requeue after 4 items (Kasus: 3). A1, A2 and C2
tiers (760, 880, 1360) are an extension for WS-08 content; no legacy topic uses them. Topics map to skills: category
`wo` → `wortschatz`, all others → `grammatik`.

## Using it

```ts
import { createGenerators } from "@dt/content";
import { clockAt, createEngine, createItemSource, emptyEngineState } from "@dt/engine";

const set = createGenerators({ topics, vocabulary });               // lane 2b
const engine = createEngine({ topics, items: createItemSource(set, topics, kasusSettings) });
let state = engine.replay(events);                                  // or emptyEngineState()
let session = engine.openSession({ kind: "topic", topicId: "konj2" }, state, clockAt(Date.now()));

const step = engine.selectNext(session, state, rng, clockAt(Date.now()));   // rng = createRng(seed)
if (step.type === "item") {
  // show step.pick.exercise as step.pick.presentation ("choose" | "type" | "write" | "tiles" | "speak-aloud")
  const a = engine.answer(step.session, step.state, step.pick, { verdict }, clockAt(Date.now()));
  session = a.session; state = a.state; await progressStore.append(a.event);
} else if (step.type === "summary") {
  // step.summary; then engine.nextRound(step.session, step.state, clock) for "Nächste Runde"
}
```

- **Sessions**: `topic` (optional `sub`: generator indexes for chapter practice; `kasusMode` for the Kasus trainer:
  `auto`, `tap`, `type`, `case`, `spot`, `speak`, `mine`; `speak` for Laut-Modus), `mix` (optional `hubTier`),
  `review`, `placement`. `selectNext` returns an item, the round summary, `empty` (nothing due) or the placement
  result (with the event that stores it).
- **`selectNext(session, state, rng, clock)`** is the brief's `selectNext(topic, state, rng)`: the session carries
  the topic plus what legacy kept in globals (round, requeues, placement), the clock makes "today" explicit.
- **Answers**: `ok` defaults to the verdict (anything but `wrong` counts as right, as legacy's "nur vertippt" and
  "auch richtig"). `input.mode: "mc"` records the legacy "Weiß ich nicht, Auswahl zeigen" switch.
- **Deck state** (bank rows, pronoun deck, vocabulary pools) lives in lane 2b's `GeneratorSet` (`set.decks.toJSON()`,
  legacy `kt4-decks`); the app persists it next to the event log.

### Events (D9: state is derived from the log)

`answer` returns a contract `LearningEvent`; `replay(events)` rebuilds the engine state (tested on a month of use).
Engine fields: `mode` = presentation (`"placement"` for placement items), `difficulty` = difficulty at the time,
`meta.engine` = `"answer"`, `meta.engineMode` = legacy mode (`mc`, `tl`, `type`, `write`, `tap`, `case`, `spot`,
`speak`, `mine`, `pron`; the Kasus modes have no `PresentationMode`), `meta.track` = `item` (rating + item memory) or
`topic` (rating only), `meta.tz` = time-zone offset for the local day, `meta.bank`/`meta.bankIndex`, `meta.snapshot`
(JSON of a generated item answered wrongly, so it can come back), `meta.review`. Placement results:
`meta.engine: "placement"` with `ratingG`/`ratingB2`/`ratingC1`.

### State

`EngineState` = `ratings` (exactly `LearnerState.ratings`), `items` (per-item memory: answers, mistakes, difficulty
adjustment, review state, bank row or snapshot), `seen` (recently drawn keys per topic, not in the log), `placement`
(start ratings per tier). Where the last three live in the contract is CCR-022.

### Replacing Leitner with FSRS (WS-07)

Rounds only need due detection, so scheduling sits behind `ReviewScheduler<R>` (`review.ts`):
`next(prev, {ok, mode, day, now})`, `isDue`, `isSecure` (skip in fresh draws), `compare` (due order), `dropsSnapshot`,
`pruneOrder`, `fromLeitner` (seed from a legacy entry). To switch: implement it with `R = CardState` on WS-07's
`Scheduler` (`next` = `Scheduler.next(prev ?? null, ok ? 3 : 1, now)`, maybe rating 2 for a correct choose answer as
Leitner's "no promotion past box 2 by choosing"; `isDue` = `Scheduler.isDue`; `compare` by retrievability; `isSecure`
= not due and stability ≥ 3 days) and pass it as `createEngine({ …, scheduler })`. A test runs rounds with a different
scheduler. Nothing else changes; `ItemMemory.review` then holds the FSRS state (and can be mirrored into
`LearnerState.srs`).

## Parity (task 2.4 acceptance)

`test/parity.test.ts`, method in `test/legacy/harness.ts`: the technique of lane 2b's generator parity. The legacy
files run in a Node `vm` (lane 2b's file list up to `42-adapt.js`, plus `45-ui.js`), and the session functions the
engine ports are cut verbatim out of the view files (`mixPick`, `sessionNext`, `tScore`, `chProgress`, `gramLevels`,
`backupOut`, …). Only rendering is stubbed; the stubs keep exactly the lines that draw random numbers (`pickMode` in
`renderAdaptive`, `nextCur` and the spot choice in the Kasus modes, the deck draw in `pronNew`/`mineNew`). `Math.random`
in the sandbox reads `createRng(seed)`, the port reads a second `createRng(seed)`; `Date` in the sandbox follows the
test clock. A simulated learner (its own seeded stream, success rate by mode, sometimes "Auswahl zeigen") answers both.

Every selection compares item key, topic, mode, the option order of reviews, the Kasus phrase and spot choice, the
round summary; after every answer the ratings, the item memory (field by field and in key order), recently seen keys,
the round, both requeues and the placement state. Runs end with both streams aligned. Scenarios: every topic with
generators (75, two rounds a day apart, some in Laut-Modus), four weeks on eight topics, all 8 chapter-practice
subsets of the course over several days, Gemischt with each tier filter followed by reviews over 12 days, all seven
Kasus modes and the pronoun drill, three placement profiles followed by rounds, the 2,500-entry pruning, and four
30-day random curricula. Mastery, ratings, chapter progress, grammar levels and due items are then compared for all
77 topics and 20 chapters. Result: **about 9,400 selections and 8,600 answers, 0 differences** (two negative controls:
a different stream is caught; so is the listed difference below).

**One listed difference.** Legacy `snapItem` drops `noType`, `voc` and `h` when it stores a wrongly answered generated
item, so its review may offer typing the original forbade (`gModZu`) or lose the vocabulary rules (article optional).
The port keeps the item as it was. The harness gives legacy the three fields (one documented source patch, applied only
in the test sandbox) so everything else compares exactly; a test shows the run diverges without it.

## Legacy import (task 2.7)

Lives here (`src/legacy-import/`), not in `packages/content/src/legacy-import`: it needs the engine's ratings,
mastery and item memory, and `@dt/content` cannot depend on `@dt/engine` (the engine depends on the generators).
Lane 2a's data converter stays in `@dt/content`.

```ts
import { importLegacyProgress, LegacyImportError } from "@dt/engine";
try {
  const r = importLegacyProgress(text, { topics, clock: clockAt(Date.now()), scenarios });
  // r.events → ProgressStore.append; r.engine (= replay(r.events) + seen); r.learner (ratings, errorProfile, streak,
  // placement); r.srsSeeds → WS-07; r.decks, r.settings, r.favourites, r.scenarios, r.reading, r.exams, r.stats
} catch (e) {
  if (e instanceof LegacyImportError) show(e.message); // German, e.g. "Das ist kein gültiger Sicherungstext. …"
}
```

- **Inputs**: the backup text (`{app, v: 1, d, keys}`), a raw dump of the `kt*` keys (values as stored or parsed),
  the claude.ai artifact's sync document. Every value is checked with Zod (`schemas.ts`); malformed input is rejected
  with a German message naming the entry; `null` values count as absent; sync bookkeeping and the day plan are ignored.
- **Mapping**: `kt6-rating` → rating events (exact); topics with statistics but no rating (backups before v6) → a
  rating whose mastery equals the legacy accuracy (clamped to 1.5–98.5 %), so the course progress matches what
  legacy showed; `kt3-stats` → per-topic summary events (`meta.engine: "summary"`, never counted as answers), streak,
  error profile (Artikel/Adjektiv/Nomen → `ENDUNG.*`, Kasus → `REKTION`, Pronomen → `PRONOMEN`); `kt6-items` → item
  events and SRS seeds (snapshots become exercises with lane 2b's mapping); `kt6-place`/`-res` → placement event and
  `LearnerState.placement`; `kt6-read` → reading events; `kt6-sz` → scenario events, drafts, "Frage des Tages", level
  history; exam histories → exam events; `kt4-stars` → favourite Redemittel positions; `kt4-decks`, `kt4-seen`,
  `kt3-settings` (Kasus filters and mode, goal, theme, Laut-Modus, course level) → typed pieces. All events carry
  `meta.source: "legacy-import"`.
- **SRS hand-off for WS-07** (`LegacySrsSeed`): `key`, `topicId`, `box`, `intervalDays`, `dueDay`, `due`, `lastDay`,
  `reviews`, `lapses`, `adj`, `bank`, `snapshot`. `seedToCardState(seed)` is a suggested first FSRS state.
- **Acceptance** (`test/legacy-import.test.ts`): a simulated learner uses the legacy app in the vm for a month
  (placement, topics, Gemischt, reviews, reading, scenarios, favourites, Redemittel, exams); the legacy code writes the
  backup text (`backupOut`) and localStorage. Importing either reproduces mastery for every topic exactly (acceptance:
  ±2 percentage points) against the legacy app reopened on that data, plus chapter progress, topic scores, due items
  and the state the port computed live; a pre-v6 backup reproduces the legacy topic scores within ±2 points.
  **Pending: the owner's real backup.** The owner exports it in the old app (Statistik und Einstellungen → Sicherung
  erstellen → Kopieren), saves the text as a file outside the repository, and runs
  `LEGACY_BACKUP=/path/to/backup.txt pnpm --filter @dt/engine exec vitest run test/legacy-import.test.ts`: the
  opt-in test reopens the legacy app on that data in the vm and checks every topic against the import (±2 points).
  It is personal data: never commit it or paste it into an issue.
