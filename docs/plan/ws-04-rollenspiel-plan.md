# WS-04 Rollenspiel 2.0 (Sprechen) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build Rollenspiel 2.0 (Sprechen): dynamic, natural German conversation practice running on the learner's device with AI streaming and feedback coach, plus offline scripted and guided modes across levels A1–C1.

**Architecture:** 
1. `content/scenarios`: Scenario v2 schema with rich personas, goals, stages, and level constraints, plus A1–C1 scenario coverage.
2. `packages/ai/prompts/roleplay` & `packages/ai/src/tasks/roleplay.ts`: versioned actor & coach prompts, streaming chat turn, JSON coach result with repair, and provider limits management.
3. Scripted dialogue engine & guided mode for deterministic offline practice without AI.
4. `apps/web/src/features/sprechen`: modern interactive chat UI using `@dt/ui` tokens, streaming bubbles, inline corrections, goal checklist, speech TTS audio, suggestion chips, and completion report.

**Tech Stack:** React 19, TypeScript strict, TanStack Router, Tailwind CSS v4 design tokens, React Aria Components, Web Speech API (TTS), Zod schemas (`ScenarioSchema`, `CoachResultSchema`), Vitest, Playwright.

---

### Task 1: Scenario v2 Schema & Content Migration (Lane 4a)

**Files:**
- Modify: `packages/content/src/schemas.ts`
- Modify: `packages/content/src/chunks.ts`
- Modify: `packages/content/src/compiler/check.ts`
- Modify: `packages/content/src/compiler/build.ts`
- Modify: `content/scenarios/general.json`
- Modify: `content/scenarios/chapters/*.json`
- Create: `content/scenarios/beginner.json`
- Test: `packages/content/test/scenarios-v2.test.ts`

**Step 1: Write failing test for Scenario v2 validation**
- Test that all loaded scenarios conform to `ScenarioSchema` from `@dt/core`.
- Test that every scenario has valid persona, ≥ 3 goals, ≥ 2 stages (for dialogs), and valid level tags.

**Step 2: Update compiler and schemas in packages/content**
- Replace `ScenarioV1Schema` with `ScenarioSchema` in `ScenarioFileSchema` and `ScenariosChunkSchema`.
- Update `check.ts` to validate Scenario v2 fields: `persona`, `goals`, `stages`, `learnerRole`.

**Step 3: Migrate and expand scenario content to v2**
- Upgrade existing 30 general scenarios in `general.json` and chapter scenarios to v2 shape:
  - Add `learnerRole`, structured `persona` (`name`, `role`, `register`, `traits`, `speakingStyle`, `hiddenAgenda`, `opening`), `goals` (`id`, `text`), `stages` (`id`, `goalIds`, `complication`).
- Add `content/scenarios/beginner.json` covering A1–B1 everyday scenarios: Bäckerei, Arzttermin, Restaurant, Wegbeschreibung, Supermarkt, Hotel, Bahnhof, Wohnungsbesichtigung, Nachbarschaft.

**Step 4: Run tests & verify**
- Run `pnpm content:check` and vitest in `@dt/content`.
- Expected: PASS with 0 errors.

---

### Task 2: Scripted Dialogues & Offline Guided Engine (Lane 4a)

**Files:**
- Create: `packages/ai/src/tasks/scripted-dialogue.ts`
- Create: `content/scenarios/scripted/*.json`
- Create: `packages/ai/src/tasks/guided-mode.ts`
- Test: `packages/ai/test/scripted-dialogue.test.ts`

**Step 1: Write failing test for scripted dialogue matcher & state transition**
- Test dialogue tree traversal: given learner input matching intent keyword/pattern, transitions to correct next node and awards goal.
- Test "Ich weiß nicht" fallback showing example phrases.

**Step 2: Implement scripted dialogue runner**
- Support branching nodes with:
  - `partnerText`: German response.
  - `intents`: list of matchers (keywords, regex, example answers) pointing to next node id and goals achieved.
  - `defaultNext`: fallback node if learner speaks off-topic.
  - `hints`: 2–3 suggested answers for learner.
- Author scripted dialogues for top everyday scenarios (Arzt, Bäckerei, Vermieter, Bürgeramt, Restaurant, etc.).

**Step 3: Implement guided mode runner**
- For scenarios without explicit scripted trees, step through goals sequentially with Redemittel hints and model answer comparison.

**Step 4: Run tests & verify**
- Run `pnpm --filter=@dt/ai test`.
- Expected: PASS.

---

### Task 3: Prompts & Conversation Engine (Lane 4b)

**Files:**
- Create: `packages/ai/prompts/roleplay/v1/actor.ts`
- Create: `packages/ai/prompts/roleplay/v1/coach.ts`
- Create: `packages/ai/prompts/roleplay/v1/safety.ts`
- Create: `packages/ai/src/tasks/roleplay.ts`
- Modify: `packages/ai/src/index.ts`
- Test: `packages/ai/test/roleplay.test.ts`

**Step 1: Write failing test for roleplayTurn & roleplayCoach**
- Test `roleplayTurn` streaming output with `MockAIClient`.
- Test `roleplayCoach` parsing and repairing JSON into `CoachResult`.
- Test rate limit error handling gracefully returning fallback message.

**Step 2: Implement actor & coach prompts**
- `actor.ts`:
  - Formats persona card, stage complications, level vocabulary restrictions (A1–C1), natural spoken German style guide (particles, contractions, short turns).
  - Safety & topic guard (never breaks character, stays in German, redirects inappropriate topics).
- `coach.ts`:
  - Analyzes learner turn for grammatical errors (`GradeError`), naturalness improvement, goal detection, stage transitions, and 3 level-tailored hints.
  - Validates output with `CoachResultSchema`.

**Step 3: Implement roleplay engine in packages/ai**
- Streaming generator yielding deltas and handling AbortSignal.
- History compaction: keeps last 16 turns and a compact summary string in `CoachState`.
- Export from `packages/ai`.

**Step 4: Run tests & verify**
- Run `pnpm --filter=@dt/ai test`.
- Expected: PASS.

---

### Task 4: Sprechen UI & Flow in apps/web (Lane 4c)

**Files:**
- Create: `apps/web/src/features/sprechen/data/scenarios.ts` (data loader)
- Create: `apps/web/src/features/sprechen/components/SprechenHub.tsx`
- Create: `apps/web/src/features/sprechen/components/ScenarioCard.tsx`
- Create: `apps/web/src/features/sprechen/components/ScenarioStartDialog.tsx`
- Create: `apps/web/src/features/sprechen/components/RoleplayChat.tsx`
- Create: `apps/web/src/features/sprechen/components/ChatMessageBubble.tsx`
- Create: `apps/web/src/features/sprechen/components/RoleplayReport.tsx`
- Create: `apps/web/src/features/sprechen/hooks/useRoleplaySession.ts`
- Modify: `apps/web/src/features/sprechen/index.tsx`
- Test: `apps/web/test/sprechen.test.tsx`

**Step 1: Build Scenario Data Loader & Hub**
- Filter scenarios by level (A1–C1), category (Alltag, Beruf, Studium, Prüfung, Kapitel), and search query.
- Render clean scenario cards with badges, situation preview, and difficulty level.

**Step 2: Build useRoleplaySession hook**
- Manages chat state: messages, streaming state, goals achieved, active stage, hints, coaching feedback, session metrics.
- Seamlessly handles AI mode (if configured) vs Scripted/Guided mode (if no AI or provider offline).
- Persists session completion event to platform `ProgressStore`.

**Step 3: Build Chat Interface**
- Streaming chat bubbles with avatar and TTS speech synthesis play button.
- Inline feedback popover under learner bubbles for corrections.
- Dynamic suggestion chips: "Tipp" (from coach/script), "Wie sagt man...?", "Anders sagen".
- Input bar with auto-resizing textarea, Enter to submit, Shift+Enter for newline, umlaut bar, and character counter.
- Stage indicator & Goal checklist in header.

**Step 4: Build Session Report**
- Summary at end of dialogue: CEFR performance estimate, checklist of goals done, recurring errors with "Als Karteikarte speichern" button, full transcript.

**Step 5: Wire up routes in `features/sprechen/index.tsx`**
- `/sprechen`: Hub with scenario list and tabs.
- `/sprechen/:scenarioId`: Interactive role-play session.

---

### Task 5: End-to-End Verification & Validation

**Files:**
- Create: `apps/web/e2e/sprechen.spec.ts`
- Run: `pnpm content:check`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm e2e`

**Step 1: Write Playwright E2E test**
- Tests navigating to `/sprechen`.
- Tests filtering scenarios by level.
- Tests launching a scenario, typing responses, verifying partner response & goal progression.
- Tests completing session and viewing report.
- Tests accessibility check with axe-core in light and dark themes.

**Step 2: Full monorepo verification**
- Typecheck all 19 packages.
- Run linter across the repository.
- Verify production web build (`pnpm build:web`).

**Step 3: Present finished feature to user for validation.**
