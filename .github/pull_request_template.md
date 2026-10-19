## Description

<!-- Briefly describe the changes and motivation -->

## Workstream

<!-- Reference the workstream ID and task group, e.g. WS-05: 5.1 source adapters -->
- Workstream: WS-
- Relevant docs/tasks:

## Test results

<!-- Paste or summarise: unit tests, Playwright, evals for AI features -->

## Definition of Done Checklist

- [ ] Acceptance criteria of the task group met
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm content:check` pass locally
- [ ] New routes have a Playwright smoke test with an axe check (`pnpm e2e`)
- [ ] Only paths owned by this workstream changed; shared files only appended to
- [ ] `packages/core` contracts unchanged, or the change is requested in `docs/plan/contract-changes.md`
- [ ] No paid services, backend or login introduced; works offline and without AI
- [ ] No secrets, keys, books, PDFs, imported decks or personal data committed
- [ ] Docs updated and own row in `docs/plan/STATUS.md` updated
- [ ] UI changes: screenshots at 390 px and 1280 px, light and dark (CI uploads them as the `screenshots` artifact)
- [ ] AI features: eval results in `evals/` attached
