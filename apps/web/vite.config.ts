import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineBuildTarget } from "./build-target.js";
import { comfortPrepaint } from "./prepaint.js";
import { headTags, manifest, workbox } from "./pwa.config.js";

function getRootGoogleKey(): string {
  try {
    const rootEnvPath = path.resolve(__dirname, "../../.env");
    if (fs.existsSync(rootEnvPath)) {
      const content = fs.readFileSync(rootEnvPath, "utf-8");
      const match = content.match(/^(?:google_api_key|GOOGLE_API_KEY)\s*=\s*(.+)$/m);
      if (match?.[1]) {
        return match[1].trim().replace(/^['"]|['"]$/g, "");
      }
    }
  } catch {
    // ignore
  }
  return process.env.google_api_key || process.env.GOOGLE_API_KEY || "";
}

const envGoogleKey = getRootGoogleKey();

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
  define: {
    ...defineBuildTarget(process.env.BUILD_TARGET ?? "web"),
    __ENV_GOOGLE_KEY__: JSON.stringify(envGoogleKey),
  },
});
