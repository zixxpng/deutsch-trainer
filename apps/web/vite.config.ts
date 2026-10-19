import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineBuildTarget } from "./build-target.js";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Deutsch-Trainer",
        short_name: "Deutsch-Trainer",
        description: "Adaptiver Deutsch-Trainer für die Niveaus A1–C1",
        theme_color: "#faf9f5",
        background_color: "#faf9f5",
        display: "standalone",
        icons: [],
      },
    }),
  ],
  define: defineBuildTarget(process.env.BUILD_TARGET ?? "web"),
});
