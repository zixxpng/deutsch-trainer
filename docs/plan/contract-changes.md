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

## CCR-004: Abort signal, response headers and body stream for `NativeBridge.fetch`
- Requested by: WS-09, 2026-10-19
- Change: `NativeBridge.fetch` init gains `signal?: AbortSignal`; the response gains
  `headers: { get(name: string): string | null }` and `body: ReadableStream<Uint8Array> | null` (null where the platform
  can't stream).
- Why: streamed AI replies (SSE, Ollama's NDJSON) need the body as a stream, rate-limit handling needs `retry-after`,
  and "Stopp" in role-play needs abort. With v1 the adapters can only read the whole reply at once.
- Workaround until decided: `@dt/platform` exports `WebNativeBridge` / `BridgeFetchInit` / `BridgeResponse` with these
  fields (implemented by `createWebNativeBridge`); the `@dt/ai` adapters treat them as optional and fall back to
  `text()` without incremental streaming.
- Affected workstreams: WS-09 (the Tauri bridge in 9b implements the same fields), WS-04 (streaming, stop), WS-05 and
  WS-06 (may read headers such as ETag)
- Additive or breaking: additive
- Decision: pending

## CCR-005: `"gemini"` as an `AIProviderConfig.kind`
- Requested by: WS-09, 2026-10-19
- Change: `AIProviderConfig.kind` gains `"gemini"` (and the id comment lists `"gemini"`).
- Why: owner decision 1 makes Gemini the default provider, and `GeminiClient` uses Gemini's native API (streaming,
  JSON Schema output), but the kind union only knows `"openai-compatible" | "ollama" | "claude-sample" | "chrome-translator"`.
- Workaround until decided: `configFromPreset("gemini")` reports kind `"openai-compatible"` (Gemini also serves that API)
  and `createAIClient` routes the reserved id `"gemini"` to `GeminiClient`. After the change, only the preset and the
  router change in `@dt/ai`.
- Affected workstreams: WS-09 (presets, setup screen), WS-04 and WS-03 only if they switch on `kind` (they shouldn't need to)
- Additive or breaking: additive
- Decision: pending
