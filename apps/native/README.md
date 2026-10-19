# @dt/native

Desktop (macOS, Windows, Linux) and Android builds with Tauri 2. The shell loads the web build from
`apps/web/dist`; `src-tauri/` holds the Rust side (Tauri 2 template layout).

WS-00 skeleton only. It is not built in CI until WS-09b, which adds the plugins (http, fs, dialog, opener, updater),
app icons (`pnpm tauri icon`), a content security policy and the Android project. Building locally needs Rust and the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) (WebKitGTK on Linux).

**Owning workstream:** [WS-09 (Device platform: storage, backup, AI setup, apps)](../../docs/plan/workstreams/ws-09-platform.md)
