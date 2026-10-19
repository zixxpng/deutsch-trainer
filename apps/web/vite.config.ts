import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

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
        theme_color: "#18181b",
        background_color: "#18181b",
        display: "standalone",
        icons: [],
      },
    }),
  ],
  define: {
    "process.env.BUILD_TARGET": JSON.stringify(process.env.BUILD_TARGET || "web"),
  },
});
