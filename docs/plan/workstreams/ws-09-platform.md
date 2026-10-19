# WS-09 Device platform: storage, backup, AI setup, apps and distribution

**Wave** 1 (9a storage, backup, AI adapters, web app deploy) and 3 (9b desktop and Android apps, auto-backup, releases, claude.ai edition) · **Size** L + L · **Lanes** 2–3
**Owns** `packages/platform`, `packages/ai` (adapters, settings, tasks plumbing; not the feature prompts), `apps/native` (Tauri 2), `apps/web/src/features/profil`, `.github/workflows/pages.yml`, `.github/workflows/release.yml`, `docs/plan/guides/free-ai.md` (keeps it current)
**Depends on** WS-00 · **Unblocks** every feature that stores data or uses AI; Gate 1 and Gate 3

## Goal

Everything runs on the learner's device: reliable local storage with backups instead of accounts, a simple AI setup that
connects to a local model or the learner's own free key, and three builds (installable web app, desktop and Android apps,
portable file) produced from one codebase at no cost.

## Tasks — Wave 1 (9a)

**9.1 Local storage**
- `DexieProgressStore` (events, derived state cache, cards, content cache, settings), schema versioning and migrations, `navigator.storage.persist()`
  request with a friendly explanation, quota estimate display, OPFS helper for media (Anki audio, audio packs).
- Acceptance: passes the WS-00 contract tests; 100,000 events load the Heute screen in < 500 ms on a mid-range phone (derived-state cache).

**9.2 Backup and restore** (`BackupService`)
- Create: `backup.json` (BackupFile v2) or a zip with media; options "mit Medien", "mit KI-Schlüsseln" (off by default).
- Restore: replace or merge (events are a set by id; cards merged by id, newer state wins); validation with `BackupFileSchema`; legacy v1 text import via WS-02.
- Web: download / file picker / Web Share API on phones (share to AirDrop, Files, mail). Reminder after 7 days without backup.
- Acceptance: backup on device A, restore on device B gives identical learner state (Playwright with two contexts); a corrupted file is rejected with a clear message.

**9.3 AI adapters** (`packages/ai`)
- `GeminiClient` (default provider: Google AI Studio free key, streaming, JSON schema output, browser-compatible), `OpenAICompatibleClient` (chat completions with streaming via SSE, JSON mode where supported, error mapping to `AIErrorCode`), `OllamaClient`
  (native API, model list), `ChromeTranslatorClient` (feature-detect the Translator API), `ClaudeSampleClient` (personal claude.ai edition only), `NoAIClient`.
- JSON helper: validate with Zod, repair common issues (code fences, trailing commas), one retry with the error message, then `bad_output`.
- Provider presets: Gemini (default), Ollama, LM Studio, OpenRouter, Groq, Cerebras, Mistral, custom (URL, key, model) with `webCompatible` flags and default models
  from the eval results; rate-limit aware (respect `retry-after`, never loop).
- OpenRouter one-click connect with OAuth PKCE (code verifier in session storage, exchange on return, key into secure storage).
- Acceptance: contract tests with recorded responses for each preset; streaming works against a local Ollama in the desktop browser.

**9.4 AI setup screen** (`features/profil`)
- "KI einrichten": choose "Ohne KI", "Auf diesem Computer", "OpenRouter", "Eigener Schlüssel" (provider list depends on the build), test connection,
  pick model, show limits and the privacy note from `guides/free-ai.md`, remove key.
- Detect a running Ollama/LM Studio automatically in the desktop app.
- Acceptance: a learner without technical knowledge connects OpenRouter on a phone in under a minute; all texts German, no jargon.

**9.5 Settings and data screens** (`features/profil`)
- Level, goals, interests, helper language, daily minutes, theme and comfort settings (WS-01), storage usage, backup/restore, import (legacy, Anki via WS-07),
  "Alle Daten löschen", licenses page link.

**9.6 Web app deploy**
- `.github/workflows/pages.yml`: build the PWA and publish to GitHub Pages on merges to `main` (requires the repository to be public on GitHub Free —
  owner decision 3); the daily feed (WS-05) is published into the same site under `data/`.
- Until the repo is public: CI artifacts and the single-file build for testing.
- Acceptance: installable from the Pages URL on Android and iOS; works offline after the first visit; update prompt on new versions.

## Tasks — Wave 3 (9b)

**9.7 Tauri 2 apps** (`apps/native`)
- Desktop (Windows, macOS, Linux) and Android builds loading the same web code with `BuildTarget` set.
- Plugins: http (CORS-free fetch for sources and AI providers, with an allow-list of hosts), fs and dialog (backup folder, imports), opener (YouTube, articles),
  secure storage for keys (OS keychain where available), updater (signed update manifests on GitHub Releases; signing key generated free, private key as a GitHub secret).
- Serve the frontend from a localhost origin so the YouTube player receives a referrer (WS-06 6.5); verify playback on each platform.
- Acceptance: daily articles fetch all sources, AI presets work without CORS issues, YouTube plays or falls back cleanly, app size reasonable (< 30 MB desktop).

**9.8 Automatic backup folder** (apps)
- Learner picks a folder (e.g. one synced by iCloud Drive, Dropbox or Google Drive on that computer); the app writes a rotating backup daily
  (keeps 7). On another device: "Aus Ordner wiederherstellen". This gives practical multi-device use without any account in the app.

**9.9 Releases and install guides**
- `.github/workflows/release.yml`: on a version tag build desktop installers and an Android APK, attach to GitHub Releases with checksums.
- User guide (German, in the app and README): install on Windows/macOS (unsigned app: how to open it the first time), Android (allow installing this APK),
  iPhone (open the web app in Safari → "Zum Home-Bildschirm"), what works offline.

**9.10 Personal claude.ai edition (spike)**
- Build variant for the owner: static build published as a claude.ai artifact with `ClaudeSampleClient` (AI via the owner's Claude plan) and local storage.
  Check what the artifact environment allows (external fetch for articles, YouTube embeds); document and recommend keep, limit or retire.

## Tests

Storage and backup contract tests, AI adapter tests with recorded responses, Playwright backup/restore and AI setup flows (mocked providers), Tauri smoke tests on CI runners
(desktop builds), manual Android check per release.

## Definition of done

9a by Gate 1 (storage, backup, AI adapters and setup screen, web deploy pipeline). 9b by Gate 3 (desktop and Android apps on GitHub Releases, auto-backup, install guides).

## Kickoff prompt

```
You are implementing WS-09 (Device platform), lane <9a|9b>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md, contracts.md (sections 7 and 9), workstreams/ws-09-platform.md and
docs/plan/guides/free-ai.md. No backend, no accounts, no paid services. Keys stay on the device. Network calls go
through NativeBridge so CORS differences stay in one place. Lane 9a: tasks 9.1–9.6. Lane 9b: 9.7–9.10.
Re-check provider limits and terms before writing setup texts and update guides/free-ai.md.
```
