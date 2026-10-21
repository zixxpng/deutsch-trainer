import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { defineBuildTarget } from "./build-target.js";
import { comfortPrepaint } from "./prepaint.js";
import { headTags } from "./pwa.config.js";

export default defineConfig({
  plugins: [react(), tailwindcss(), comfortPrepaint(), headTags({ icons: "inline" }), viteSingleFile()],
  // Everything the file needs is inlined; a copy of public/ (icons, content chunks) next to it would go unused.
  publicDir: false,
  resolve: {
    alias: [
      // Every font is inlined as a data: URI here, so only the latin upright faces ship (see @dt/ui fonts-latin.css).
      { find: /^@dt\/ui\/fonts\.css$/, replacement: "@dt/ui/fonts-latin.css" },
      // No service worker from file:// (and no PWA plugin here): the registration becomes a no-op.
      {
        find: /^virtual:pwa-register$/,
        replacement: fileURLToPath(new URL("./src/app/pwa-register-stub.ts", import.meta.url)),
      },
    ],
  },
  build: {
    target: "esnext",
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 100000000,
    cssCodeSplit: false,
    outDir: "dist-single",
  },
  define: defineBuildTarget("single-file"),
});
