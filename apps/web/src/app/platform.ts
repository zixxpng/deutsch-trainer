// The learner's device storage for this build (@dt/platform's createWebPlatform), opened once and shared.
// Loaded lazily, so Dexie stays out of the initial bundle; resolves to null when IndexedDB is unavailable (private
// windows in some browsers, file:// in some browsers), and callers degrade gracefully.
// WS-09 and later lanes: reuse getPlatform() rather than opening a second connection.

import type { WebPlatform } from "@dt/platform";
import { buildTarget } from "../target.js";

let opening: Promise<WebPlatform | null> | undefined;

export function getPlatform(): Promise<WebPlatform | null> {
  opening ??= import("@dt/platform")
    .then(({ createWebPlatform }) => createWebPlatform({ target: buildTarget }))
    .catch(() => null);
  return opening;
}
