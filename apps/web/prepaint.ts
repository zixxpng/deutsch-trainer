// Pre-paint comfort script (WS-01, task 1.6) for the web and single-file builds: replaces the placeholder comment in
// index.html with a tiny classic <script> that applies the stored theme, font size, contrast, motion and spacing to
// <html> before the first paint. The script comes from @dt/ui's prepaintScript(), so it cannot drift from the app.
// Imported by relative path: Vite loads this config through Node, which cannot run the package's TypeScript.

import type { Plugin } from "vite";
import { prepaintScript } from "../../packages/ui/src/comfort/comfort.js";

export const PREPAINT_PLACEHOLDER = "<!-- comfort-prepaint -->";

export function injectPrepaint(html: string): string {
  if (!html.includes(PREPAINT_PLACEHOLDER)) throw new Error(`index.html lacks ${PREPAINT_PLACEHOLDER}`);
  return html.replace(PREPAINT_PLACEHOLDER, `<script>${prepaintScript()}</script>`);
}

export function comfortPrepaint(): Plugin {
  return {
    name: "dt-comfort-prepaint",
    transformIndexHtml: { order: "pre", handler: injectPrepaint },
  };
}
