// The learner's device storage for the comfort settings and other app-level code that must not fail: the same
// WebPlatform as `getPlatform()` in src/platform (one IndexedDB connection for the whole app), but resolving to null
// when IndexedDB is unavailable (private windows in some browsers, file:// in some browsers), so callers degrade
// gracefully instead of handling the error.

import type { WebPlatform } from "@dt/platform";
import { getPlatform as openPlatform } from "../platform/platform.js";

export function getPlatform(): Promise<WebPlatform | null> {
  return openPlatform().catch(() => null);
}
