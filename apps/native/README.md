# @dt/native

Desktop (macOS, Windows, Linux) and Android builds with Tauri 2. The shell loads the web build from
`apps/web/dist`; `src-tauri/` holds the Rust side (Tauri 2 template layout).

WS-00 skeleton only: it builds and opens the web app (checked with `cargo build` on Linux), but is not built in CI
until WS-09b, which adds the plugins (http, fs, dialog, opener, updater), real app icons (`pnpm tauri icon`; the
current `icons/icon.png` is a placeholder), a content security policy and the Android project. Building locally needs
Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) (WebKitGTK on Linux). Debug builds load
`devUrl`, so start `pnpm dev` first.

**Owning workstream:** [WS-09 (Device platform: storage, backup, AI setup, apps)](../../docs/plan/workstreams/ws-09-platform.md)
