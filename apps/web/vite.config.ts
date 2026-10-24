import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineBuildTarget } from "./build-target.js";
import { comfortPrepaint } from "./prepaint.js";
import { headTags, manifest, workbox } from "./pwa.config.js";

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
});
