import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { defineBuildTarget } from "./build-target.js";

export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    // Every font is inlined as a data: URI here, so only the latin upright faces ship (see @dt/ui fonts-latin.css).
    alias: [{ find: /^@dt\/ui\/fonts\.css$/, replacement: "@dt/ui/fonts-latin.css" }],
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
