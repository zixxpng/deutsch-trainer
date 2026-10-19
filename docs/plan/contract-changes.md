# Contract change requests

Contracts in `packages/core` (spec: `contracts.md`) are frozen after Gate 0. Append a request below; the coordinator
decides, applies the change in one pull request, bumps `@dt/core` and notes the affected workstreams.

Template:

```
## CCR-NNN: <short title>
- Requested by: WS-NN, <date>
- Change: <types / fields / endpoints>
- Why: <what breaks or is impossible without it>
- Affected workstreams: <list>
- Additive or breaking: <additive | breaking>
- Decision: <pending | approved in PR … | rejected because …>
```

## Requests

## CCR-001: Rename the rewrite exercise's `source` to `original`
- Requested by: WS-00, 2026-10-19
- Change: `Exercise` kind `"rewrite"`: field `source: string` becomes `original: string`. `GradeTask` kind `"rewrite"` keeps `source`.
- Why: `ExerciseBase` already has `source: SourceRef`. The intersection made the field `SourceRef & string`, so no rewrite
  exercise could be constructed, and the Zod schema silently dropped the `SourceRef`.
- Affected workstreams: WS-02 (legacy port: full-sentence items), WS-03 (maps `original` to `GradeTask.source`), WS-08
- Additive or breaking: breaking, but applied before v1.0.0 merged, so no released data uses the old name
- Decision: applied in WS-00 (kickoff: "if something in contracts.md is inconsistent, fix it in the same PR")

## CCR-002: `KasusPhrase` is an open placeholder until WS-02
- Requested by: WS-00, 2026-10-19
- Change: `KasusPhrase = Record<string, unknown>` in TypeScript and `z.record(z.string(), z.unknown())` in Zod.
- Why: contracts.md referenced `KasusPhrase` ("ported Kasus engine data") without defining it. The first implementation
  invented a different shape in the TypeScript type and in the schema, neither matching the legacy data
  (`legacy/src/data/kasus.js`: `DETS`, nouns as `{ w, g, weak, pl }`), so ported content would have failed validation.
- Affected workstreams: WS-02 (defines the real shape with a follow-up request when porting the Kasus engine)
- Additive or breaking: additive
- Decision: applied in WS-00

## CCR-003: `SourceRefSchema` enforces the content source rules
- Requested by: WS-00, 2026-10-19
- Change: validation only (types unchanged). `kind: "external"` requires `attribution` and `sourceUrl`;
  `kind: "generated"` requires `generatedBy`. New export `LicenseSchema`.
- Why: CLAUDE.md §7 says every external item carries license, attribution and sourceUrl ("schemas enforce it") and
  AI-generated content is marked `generatedBy`; the schema accepted items without them.
- Affected workstreams: WS-05, WS-06 (external items), WS-04, WS-08 (generated content), WS-12
- Additive or breaking: breaking for invalid data only
- Decision: applied in WS-00
