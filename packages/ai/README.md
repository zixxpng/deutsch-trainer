# @dt/ai

Provider-agnostic AI client (WS-09). Every feature must work without it: `NoAIClient` is the default, and every
error carries an `AIErrorCode` plus a German message the feature can show before offering its no-AI path.

## Getting a client

```ts
import { createActiveClient, parseAISettings, AI_SETTINGS_KEY } from "@dt/ai";

const settings = parseAISettings(await platform.store.settings.get(AI_SETTINGS_KEY)); // invalid → "Ohne KI"
const ai = createActiveClient(settings, { bridge: platform.bridge });                 // NoAIClient when none

for await (const e of ai.stream(messages, { signal })) { /* delta | done | error */ }
const result = await ai.json(messages, CoachResultSchema); // validated; repaired or retried once; else bad_output
```

Requests go through `bridge.fetch` (CORS differences stay in `@dt/platform`); keys are read from
`bridge.secureStore` via the config's `keyRef` at call time and never stored in settings.

## Pieces

- Adapters: `GeminiClient` (default provider), `OpenAICompatibleClient`, `OllamaClient` (`listModels()` on all three),
  `ChromeTranslatorClient` (translation only). The personal claude.ai edition's client comes with 9.10.
- `PROVIDER_PRESETS`, `presetsFor(target)`, `configFromPreset(id)`: default models are provisional until the evals.
- JSON helper (`extractJson`, `repairJson`, `parseJsonOutput`, `jsonWithRetry`, `toJsonSchema`).
- Rate limits: a 429 blocks that client until `retry-after` passed (`RateLimitGate`); nothing loops.
- OpenRouter one-click connect: `beginOpenRouterConnect` / `completeOpenRouterConnect` (OAuth PKCE).
- Tests run against documentation-based fixtures (`test/fixtures/README.md`); live checks are pending (Gate 1).
- Settings editing for the setup screen: `activeProvider`, `upsertProvider`, `removeProvider`, `setActiveProvider`,
  `nextCustomId`.
- AI task `translate` / `translateDetailed` (contracts section 9): cache → Chrome Translator → AI provider; prompt
  `prompts/translate/v1.ts` (`@dt/ai/prompts/translate/v1`), output validated with `TranslateOutputSchema` plus a
  length/untranslated check.
