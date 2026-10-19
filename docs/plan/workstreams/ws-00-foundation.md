# WS-00 Foundation and contracts

**Wave** 0 · **Size** M · **Lanes** 1 (must finish before anything else)
**Owns** repository root configs, `packages/core`, interface files and stubs in `packages/platform` and `packages/ai`, empty skeletons of all other packages, `apps/web` scaffold and `features/registry.ts`, `apps/native` placeholder, `legacy/`, `.github/`, root `CLAUDE.md`
**Depends on** nothing · **Unblocks** every other workstream

## Goal

A monorepo that builds and tests on every pull request, with the shared contracts implemented and frozen, and the
current app moved to `legacy/` without changing its output. No paid services, no backend.

## Inputs

- Current repository (vanilla app in `src/`, `build.mjs`, `dist/`)
- `docs/plan/contracts.md`, `docs/plan/conventions.md`

## Tasks

**0.1 Move the legacy app**
- Move `src/`, `build.mjs`, `dist/` into `legacy/`; add `legacy/package.json` with a `build` script; update paths and the root README
  (download link becomes `legacy/dist/Deutsch-Trainer.html` until the new app ships).
- Acceptance: `pnpm --filter legacy build` produces files byte-identical to the current `dist/` (checksums compared in CI).

**0.2 Workspace and tooling**
- `pnpm-workspace.yaml` (`apps/*`, `packages/*`, `pipelines/*`, `legacy`), `turbo.json`, root scripts: `dev`, `build`, `build:web`,
  `build:single`, `test`, `lint`, `typecheck`, `e2e`, `content:check`.
- `.nvmrc` (Node 24), `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), `biome.json`.
- `.gitignore` additions: `books/`, `.env*`, `node_modules`, `.turbo`, build outputs except `legacy/dist`, `*.apkg`, `*.colpkg`.
- Acceptance: `pnpm i && pnpm build && pnpm test && pnpm lint` pass on a clean clone.

**0.3 `packages/core`**
- Every type in `contracts.md` sections 1–6, 8 and 9 (formats) as TypeScript plus Zod schemas: `ExerciseSchema`, `ChapterSchema`,
  `ScenarioSchema`, `ArticleSchema`, `YouTubeChannelSchema`, `VideoItemSchema`, `ListeningItemSchema`, `NoteSchema`, `LearningEventSchema`,
  `GradeResultSchema`, `CoachResultSchema`, `DailyFeedSchema`, `BackupFileSchema`, Anki import types.
- `taxonomy.ts` (every `ErrorTag` with German label, explanation, `refId`), `rng.ts` (`createRng`), `levels.ts`, `uuid.ts` (UUID v7).
- Acceptance: unit tests for rng determinism and schema round-trips (valid and invalid fixtures); version 1.0.0.

**0.4 Interfaces and stubs**
- `packages/platform`: `NativeBridge` with a web implementation skeleton (plain `fetch`, file input, download link) and a test stub;
  `MemoryProgressStore`; `BackupService` interface.
- `packages/ai`: `AIClient` and `AIProviderConfig`; `NoAIClient` (`configured() = false`); a `MockAIClient` for tests that replays fixtures.
- Acceptance: features can run against stubs in tests; contract test suite that real implementations must pass later.

**0.5 Package skeletons**
- `packages/ui`, `content`, `engine`, `srs`, `anki`, `grader`, `daily`, `lexicon`, `learner-model`: `package.json`, `src/index.ts`,
  README naming the owning workstream.

**0.6 `apps/web` scaffold**
- Vite + React 19 + TypeScript + TanStack Router (file-based) + TanStack Query + Tailwind v4 + vite-plugin-pwa (placeholder manifest).
- `src/features/<id>/index.ts` for every `FeatureId` with a placeholder `FeatureManifest`; `src/features/registry.ts` builds router and nav.
- `src/flags.ts`; `src/target.ts` exposing the `BuildTarget` (web, single-file; apps set it in WS-09).
- `build:single` with vite-plugin-singlefile producing one HTML file.
- Acceptance: `pnpm dev` shows a shell with all placeholder routes; `pnpm build:single` produces a working offline file.

**0.7 `apps/native` placeholder**
- Empty Tauri 2 project skeleton (`src-tauri/`) that loads the web build; not built in CI until WS-09b.

**0.8 Continuous integration**
- `.github/workflows/ci.yml`: pnpm cache, install, typecheck, lint, unit tests, build web and single-file, `content:check`,
  Playwright smoke against `vite preview` (no hosting needed), upload the built site as a workflow artifact for reviewers.
- `.github/pull_request_template.md` with the definition-of-done checklist.
- Acceptance: a test pull request shows green checks and a downloadable build artifact.

**0.9 Agent documentation**
- Root `CLAUDE.md` = `docs/plan/conventions.md` + a short "how to run" section.
- Update `docs/plan/STATUS.md` with the actual state.

## Definition of done (Gate 0)

Clean clone builds and tests green; contracts v1.0.0 merged; legacy output unchanged; single-file build works; STATUS.md updated.

## Kickoff prompt

```
You are implementing WS-00 (Foundation and contracts) of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, docs/plan/conventions.md, docs/plan/contracts.md and
docs/plan/workstreams/ws-00-foundation.md. Do tasks 0.1 to 0.9 in order; each task's acceptance criteria
must pass before the next. No paid services and no backend. Keep the legacy app's output byte-identical.
Implement contracts exactly; if something in contracts.md is inconsistent, fix it in the same PR and list
the change in docs/plan/contract-changes.md. Open one PR per two or three tasks.
```
