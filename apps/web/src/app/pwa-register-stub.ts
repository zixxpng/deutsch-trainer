// Stands in for virtual:pwa-register in the single-file build (vite.singlefile.config.ts): no service worker from
// file://, so registering does nothing.

import type { RegisterSWOptions } from "vite-plugin-pwa/types";

export function registerSW(_options?: RegisterSWOptions): (reloadPage?: boolean) => Promise<void> {
  return async () => {};
}
