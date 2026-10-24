import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineBuildTarget } from "./build-target.js";
import { comfortPrepaint } from "./prepaint.js";
import { headTags, manifest, workbox } from "./pwa.config.js";

// Reading sources that send no CORS headers, forwarded by the local server (`pnpm dev` and `vite preview` only; owner
// decision 2026-10-24). A static host has no such path, and Lesen then leaves the source out
// (features/lesen/data/relay.ts). Off in CI, where the e2e tests answer the path themselves (no live network).
const sourceRelay = process.env.CI
  ? {}
  : {
      "/_sources/deutsch-lesen": {
        target: "https://deutsch-lesen.com",
        changeOrigin: true,
        rewrite: (path: string) => path.replace(/^\/_sources\/deutsch-lesen/, ""),
      },
    };

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    comfortPrepaint(),
    headTags({ icons: "files" }),
    VitePWA({
      // Prompt-based: src/app/pwa.ts registers the worker and shows "Neue Version verfügbar" instead of reloading.
      registerType: "prompt",
      injectRegister: false,
      manifest,
      workbox,
    }),
  ],
  define: defineBuildTarget(process.env.BUILD_TARGET ?? "web"),
  build: {
    // The 3D emoji stay separate files (precached for offline use); inlined they would fill the entry chunk.
    assetsInlineLimit: (file) => (file.includes("/emoji/assets/") ? false : undefined),
  },
  server: { proxy: sourceRelay },
  preview: { proxy: sourceRelay },
});
