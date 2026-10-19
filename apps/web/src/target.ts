import type { BuildTarget } from "@dt/core";

/** Set per build in vite.config.ts and vite.singlefile.config.ts; the Tauri apps set theirs in WS-09. */
declare const __BUILD_TARGET__: BuildTarget | undefined;

export const buildTarget: BuildTarget = typeof __BUILD_TARGET__ !== "undefined" ? __BUILD_TARGET__ : "web";
