# pipelines/content-qa

`pnpm content:check` (runs in CI). WS-00 skeleton: every `.json` file under `content/` must parse. WS-02 adds schema
validation per folder (`ChapterSchema`, `GrammarRef`, …) and the QA rules from its brief (duplicates, missing
explanations, level fit); WS-11 extends it for release.

Runs with Node's built-in type stripping (Node 22.18+ or 24), so keep to erasable TypeScript syntax.

**Owning workstreams:** [WS-02 (Content and engine port)](../../docs/plan/workstreams/ws-02-content-port.md), [WS-11 (Quality, legal and release)](../../docs/plan/workstreams/ws-11-launch.md)
