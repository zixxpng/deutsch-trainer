# App-level platform (WS-09)

One `WebPlatform` (`@dt/platform`: IndexedDB store, backup, AI keys, bridge) per app, opened lazily: `@dt/platform`
and Dexie load on the first use, never in the initial bundle. No provider is needed in the tree; the default is the
app-wide instance. Import from `apps/web/src/platform/index.js`.

| Export | Use |
| --- | --- |
| `getPlatform(): Promise<WebPlatform>` | outside React (event recording, loaders): `await (await getPlatform()).store.append(events)` |
| `usePlatform(): PlatformSnapshot` | in components: `{ status: "idle" \| "loading" }`, `{ status: "ready", platform }`, `{ status: "error", error }` (German message: storage blocked, e.g. a private window) |
| `usePlatformReady(): WebPlatform \| null` | the same, null until ready |
| `useSetting(key, schema, fallback)` | `{ value, loaded, set }` for one learner setting, validated, in sync across screens; settings are part of backups |
| `writeSetting(platform, key, value)` / `notifySettingsChanged(key?)` | write outside React; tell readers after bulk changes (restore, delete) |
| `useLearnerState()` | derived `LearnerState`, updated after appends, restores and deletes |
| `PlatformProvider open={…}` | optional override for tests and previews |
| `PROFILE_KEY`, `LearnerProfileSchema`, `DEFAULT_PROFILE`, `GOALS`, `INTERESTS`, `DAILY_MINUTES` | the learner profile (level, goals, interests, helper language, daily minutes) written by Profil and onboarding, read by Heute (`PlanContext`), Lesen and Hören |
| `getAIClient()` | the active AI client from "KI einrichten" (`NoAIClient` for "Ohne KI"; keep the no-AI path) |
| `translateText(text, to)` | the `translate` task: cache, Chrome's on-device Translator, then the AI provider; rejects with `AIError` "not_configured" when neither exists (show German only) |

WS-02 (Üben player): record answers with `(await getPlatform()).store.append(event)`; read state with
`useLearnerState()`.
