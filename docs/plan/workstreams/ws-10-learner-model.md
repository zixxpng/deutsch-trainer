# WS-10 Learner model, Heute, onboarding, placement and exam centre

**Wave** 3 (10.1 can start in Wave 2) · **Size** L · **Lanes** 3 (10a learner model and plan, 10b onboarding and placement, 10c exam centre and progress pages)
**Owns** `packages/learner-model`, `apps/web/src/features/{heute,onboarding,pruefung}`, `content/exams`, progress and Fehlerheft pages
**Depends on** events from all features (WS-02 to WS-07), WS-03 taxonomy, WS-08 placement pool, WS-09 local storage and settings · **Unblocks** Gate 3

## Goal

One picture of the learner across all six skills, turned into a daily plan that adapts, an onboarding that starts at the
right level, mock exams for real goals, and progress pages that motivate without gimmicks.

## Tasks

**10.1 Learner model** (10a)
- From `LearningEvent`s compute: Elo per topic (from WS-02's engine), per-skill rating and CEFR estimate with confidence
  (item difficulty mapped to levels; confidence grows with evidence and decays with time), error profile (counts per `ErrorTag` with
  exponential decay, half-life ~14 days), streaks (with freeze days), minutes per skill, weekly summaries.
- Incremental: process new events only; derived-state cache in local storage for fast load (WS-09).
- Acceptance: unit tests with synthetic learner histories (a learner who improves, one who forgets, one who only reads); recompute from scratch equals incremental result.

**10.2 Daily plan** (10a)
- Collect `PlanProvider` items from all features; choose a plan for the learner's daily minutes: due reviews first (practice + flashcards),
  then course progress, the weakest skill, one reading, one listening, one speaking or writing task, the daily question; respect interests and goals;
  never more than the time budget; mark items done from events.
- Heute screen: greeting, plan with progress, streak, "weiter, wo du warst", weekly goal, short encouragement (honest, specific).
- Acceptance: plan generator unit tests for different profiles; Playwright shows a mixed plan of ≥ 5 items for a new and a returning learner.

**10.3 Fehlerheft** (10a)
- Page listing the learner's most frequent error types with examples from their own answers, explanation, grammar link, and a "Gezielt üben"
  button that starts a round of matching exercises and creates flashcards.
- Acceptance: a learner with repeated Dativ errors gets Dativ drills recommended within a day.

**10.4 Onboarding** (10b)
- Steps: welcome; goal (Alltag, Beruf, Studium, Prüfung + exam and date); level (self-assessment with can-do statements or placement test);
  daily minutes; helper language; interests; optional "KI einrichten" (WS-09 screen, skippable); a note that all data stays on this device
  and how backups work. No account, no sign-up. Skippable; editable later in Profil.
- Acceptance: completes in under 2 minutes without the test; screen reader friendly.

**10.5 Placement test A1–C1** (10b)
- Computer-adaptive: item pool from WS-02 (B2–C1), WS-08 (A1–B1), reading items (WS-05 style) and optional listening items (WS-06);
  1-parameter difficulty estimates; start at the self-assessed level; stop at 25 items or when the standard error is small enough.
- Output: overall level, per-skill levels, recommended start chapter, initial ratings for the learner model.
- Acceptance: simulated learners at each level are placed within ±1 level in ≥ 90 % of runs.

**10.6 Exam centre** (10c)
- Mock exams per level and provider (start with Goethe A1, A2, B1, B2, C1 and telc B1, B2; DTZ later): reading, listening (own audio exercises from WS-06 6.7),
  writing (WS-03: AI rubric scoring if configured, otherwise guided self-assessment with the rubric and a model answer), speaking (WS-04 exam mode
  with AI, otherwise timed prompts with self-assessment), timers, the official structure and point weighting described in public specifications,
  score estimate per part, history and readiness indicator; exam-date countdown plan feeding the daily plan.
- All tasks original; formats follow public descriptions, no copied test material.
- Acceptance: one complete mock exam per level runs end to end; results saved.

**10.7 Progress pages** (10c)
- Skills overview (bars per skill with CEFR estimate and an explanation of what it means), topic mastery, history charts, weekly review,
  exam readiness, achievements kept tasteful (milestones such as "100 Karteikarten sicher").

## Tests

Learner-model and plan unit tests, placement simulation, Playwright for onboarding, Heute and one mock exam.

## Definition of done (Gate 3)

Heute plans across all skills, onboarding and placement live, exam centre with at least five mock exams, progress pages and Fehlerheft working.

## Kickoff prompt

```
You are implementing WS-10 (Learner model, Heute, onboarding, placement and exam centre), lane <10a|10b|10c>,
of the Deutsch-Trainer 2.0 plan. Read docs/plan/README.md, conventions.md, contracts.md (sections 5, 8) and
workstreams/ws-10-learner-model.md. The learner model is the only place where skill levels are computed;
features only emit events and plan items. Lane 10a: 10.1–10.3. Lane 10b: 10.4–10.5. Lane 10c: 10.6–10.7.
Exam tasks must be original and only follow the publicly described formats.
```
