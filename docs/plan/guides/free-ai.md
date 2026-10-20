# Free AI: options, limits, setup

The trainer never ships with an AI key and the project pays for nothing. AI is an optional add-on that each learner
switches on in **Profil → KI einrichten**. Every feature also works without AI.

This guide is the source for WS-09 (adapters and settings screen) and for the in-app setup texts. Limits change often:
WS-09 re-checks them before each release and updates this file and the in-app texts.

## 1. What works where

| Option | Desktop app | Android app | Web app (any browser, iPhone) | Single HTML file | Setup effort |
| --- | --- | --- | --- | --- | --- |
| No AI | yes | yes | yes | yes | none |
| **Google AI Studio (Gemini API) free key — default** | yes | yes | yes (browser calls supported) | yes | Google account, create key in AI Studio |
| Local model: Ollama | yes | — | yes, on the same computer, after allowing the web app's address in Ollama | no (file pages have no origin) | install app + download a model |
| Local model: LM Studio (OpenAI-compatible server) | yes | — | yes, same computer, CORS switch on in LM Studio | no | install app + download a model |
| OpenRouter free models | yes | yes | yes (browser access supported, one-click connect) | yes | create account, connect |
| Groq free key | yes | yes | no (blocked by the browser: no CORS) | no | create account, copy key |
| Cerebras free key | yes | yes | verify (assume no) | no | create account, copy key |
| Mistral free "Experiment" key | yes | yes | no (no CORS) | no | create account, phone verification, copy key |
| Chrome Translator API (translation only) | — | — | desktop Chrome only | desktop Chrome | none (model downloads once) |
| Claude via claude.ai | — | — | only inside the personal claude.ai edition | — | owner only |

The desktop and Android apps send requests through Tauri's native HTTP client, so browser CORS rules don't apply there.

## 2. Limits and privacy (October 2026; verify before release)

| Provider | Free limits | Data use | Notes |
| --- | --- | --- | --- |
| Ollama / LM Studio | your hardware | stays on your computer | Recommended models: open models of 12–24B parameters with good German (WS-04/WS-03 evals pick the list). Needs roughly 16–32 GB RAM; smaller models work but correct less reliably |
| OpenRouter (`:free` models) | about 20 requests/minute; 50 requests/day if the account never bought credits | sent to OpenRouter and the model's host; check each model's data policy shown on OpenRouter | One-click connect with OAuth PKCE gives the app a key that belongs to the learner |
| Groq | about 30 requests/minute; daily caps per model (around 1,000 requests/day for large models, more for small ones) | sent to Groq | Very fast replies; good for role-play |
| Cerebras | about 1 million tokens/day, 30 requests/minute | sent to Cerebras | Context may be limited on the free tier |
| Mistral "Experiment" | about 1 request/second, large monthly token allowance | free tier requires opting in to training on your data | European company; strong in German; phone verification |

| **Google AI Studio (Gemini)** — default | per model and project. **Not verified in October 2026:** the official rate-limit page couldn't be read from the build container, and community reports since December 2025 mention free daily caps as low as 20 requests/day for Flash models (earlier figures: ≈ 10 requests/minute, ≈ 1,500/day). Check the AI Studio quota page before writing setup texts | free-tier content may be used to improve Google's products; human reviewers may read it | Not available for apps serving users in the EU/EEA, Switzerland or UK — the platform targets other regions. Best free German quality, JSON schema output, works from the browser |

Excluded: **GitHub Models** (retired in July 2026), paid keys of any provider.

## 3. How the app uses AI (so free limits last)

- One adapter interface for all providers: Gemini's native API (default), OpenAI-compatible chat completions
  (`/v1/chat/completions`) for OpenRouter, Groq, Cerebras, Mistral and LM Studio, plus Ollama's native API.
  Learners can add any other OpenAI-compatible endpoint by URL, key and model name.
- Requests per feature (approximate):
  - Role-play turn: 1 request (partner reply). Corrections: 1 request per turn in "live" mode, or 1 request at the end in
    the default "Korrekturen am Ende" mode.
  - Writing feedback: 1 request. Typed-answer check: only on appeal. Article questions: 1 request per article, cached.
- JSON answers are validated (Zod); if a model returns broken JSON, the app repairs or asks once more, then falls back to
  the no-AI behaviour.
- On a rate-limit error the app says so in plain German and offers the no-AI path; it never retries in a loop.
- Prompts are short and level-aware; long instructions are reused across turns where the provider supports caching.

## 4. Learner setup texts (German, for the settings screen)

**Google AI Studio (empfohlen)**
1. Öffne aistudio.google.com, melde dich mit deinem Google-Konto an.
2. Erstelle einen API-Schlüssel („Get API key“) und füge ihn hier ein. Er bleibt nur auf diesem Gerät.
3. Hinweis: Im kostenlosen Tarif darf Google deine Texte zur Verbesserung seiner Produkte nutzen.

**Ohne KI** — Alles funktioniert auch ohne KI: Übungen, Karteikarten, Lesen, Hören. Rollenspiele laufen dann als geführte Gespräche.

**Auf deinem Computer (am privatesten)**
1. Installiere Ollama (ollama.com) oder LM Studio (lmstudio.ai).
2. Lade ein empfohlenes Modell (Liste in der App).
3. Desktop-App: fertig, die App findet das Modell automatisch.
   Web-App: Erlaube in Ollama die Adresse dieser Seite (Einstellung „Allowed origins“ bzw. `OLLAMA_ORIGINS`) oder schalte in LM Studio „CORS“ ein.

**OpenRouter (auch auf dem Handy)**
1. Tippe auf „Mit OpenRouter verbinden“, melde dich dort an und bestätige.
2. Die App wählt ein kostenloses Modell. Kostenlos sind etwa 50 Anfragen am Tag.

**Groq, Cerebras, Mistral (in der Desktop- und Android-App)**
1. Erstelle ein kostenloses Konto beim Anbieter und lege einen API-Schlüssel an.
2. Füge ihn hier ein. Er bleibt nur auf diesem Gerät.
3. Hinweis Mistral: Im kostenlosen Tarif darf Mistral deine Texte zum Training nutzen.

**Datenschutz-Hinweis (always shown):** Wenn du einen Online-Anbieter nutzt, gehen deine Texte an diesen Anbieter.
Schreib keine persönlichen Daten in Übungen oder Rollenspiele. Für volle Privatsphäre nutze ein Modell auf deinem Computer.

## 5. Key handling

- Keys are stored only on the device: in the apps via the operating system's secure storage where Tauri supports it,
  in the web app in IndexedDB (with a note that anyone using this browser profile can read it).
- Keys are never logged, never included in backups unless the learner ticks "Schlüssel mitsichern", never sent anywhere
  except to the chosen provider.
- "Schlüssel entfernen" deletes it immediately.

## 6. Evaluations

`evals/` runs the grading, role-play and reading evals against each recommended provider/model using the owner's own free
keys or a local model. Results decide the "empfohlen" badges in settings and are committed as `evals/results/<date>.md`.

## 7. Implementation status (WS-09, `packages/ai`, October 2026)

Adapters: `GeminiClient` (REST v1beta, SSE streaming, `responseJsonSchema`), `OpenAICompatibleClient` (SSE, JSON mode
per provider), `OllamaClient` (`/api/chat` NDJSON, `/api/tags`, `format` schema), `ChromeTranslatorClient`
(feature-detected, translation only), `NoAIClient`. `ClaudeSampleClient` is left for the personal claude.ai edition (9.10).
All requests go through `NativeBridge.fetch`; keys are read from the secure store at call time, sent in headers (never in
URLs) and redacted from kept error details.

Presets and **provisional** default models (from the providers' documentation in October 2026; the evals replace them):

| Preset | Base URL | Default model | Web build | JSON |
| --- | --- | --- | --- | --- |
| Gemini (default) | `https://generativelanguage.googleapis.com/v1beta` | `gemini-3.8-flash` (newest stable Flash; `gemini-3.7-flash` was deprecated on 2026-10-08) | yes | JSON Schema |
| Ollama | `http://localhost:11434` | none: the learner picks an installed model | after allowing the origin | JSON Schema (`format`) |
| LM Studio | `http://localhost:1234/v1` | none: a loaded model | after switching on CORS | JSON Schema |
| OpenRouter | `https://openrouter.ai/api/v1` | `openrouter/free` (free-models router; picks a free model per request) | yes | JSON Schema |
| Groq | `https://api.groq.com/openai/v1` | `openai/gpt-oss-120b` | no | JSON mode |
| Cerebras | `https://api.cerebras.ai/v1` | `gpt-oss-120b` | no (unverified) | JSON mode |
| Mistral | `https://api.mistral.ai/v1` | `mistral-small-latest` | no | JSON mode |
| Eigener Anbieter | entered by the learner | entered by the learner | the connection test decides | instruction only |

Behaviour: JSON replies are repaired (code fences, prose around the JSON, trailing commas, comments) and validated with
Zod; one retry shows the model its error; then `bad_output`. A 429 blocks further calls to that provider until the
`retry-after` / Gemini `RetryInfo` / OpenRouter reset time has passed; nothing retries automatically. OpenRouter
one-click connect uses OAuth PKCE (verifier in session storage, exchange on return, key into the secure store).

Verification: contract and response tests use **documentation-based fixtures** (`packages/ai/test/fixtures/README.md`);
nothing has been checked against a live provider yet. Gate 1 needs one local (Ollama or LM Studio) and one free cloud
provider (Gemini) tested live with the owner's key.

## 8. Setup screen and translate task (WS-09 tasks 9.4, October 2026)

- **Profil → KI einrichten** (`apps/web/src/features/profil/AISetupPage.tsx`, copy in `texts.ts`): "Ohne KI",
  "Auf diesem Computer" (Ollama or LM Studio; shows `OLLAMA_ORIGINS=<this origin> ollama serve`), "OpenRouter"
  (one-click PKCE connect; in the single file, where no redirect can come back, a pasted key instead), "Eigener
  Schlüssel" (`presetsFor(target)` without local and OpenRouter: Gemini and custom in the web build; Groq, Cerebras,
  Mistral only in the apps). "Verbindung testen" lists the provider's models (no generation quota used); saving tests
  first, so a rejected key is never stored. Limits are shown as "laut Anbieter, Stand Oktober 2026" from section 2;
  the Gemini text says the figures are unconfirmed. The privacy note from section 4 is always shown.
- Keys go only through `KeyVault` (IndexedDB `secrets`), never into settings, logs or backups unless "Mit
  KI-Schlüsseln" is ticked; "Schlüssel entfernen" deletes the key at once. After a restore without keys the screen
  says the key is missing on this device.
- `translate` task (`packages/ai/src/tasks/translate.ts`, prompt `packages/ai/prompts/translate/v1.ts`): cache,
  Chrome's on-device Translator, then the active provider with a validated JSON answer; no translator → AIError
  `not_configured` and the feature shows German only. App wiring: `translateText()` in `apps/web/src/platform/ai.ts`.
- All of it is tested with mocked providers (Playwright `e2e/profil.spec.ts`); nothing was checked against a live
  provider.
