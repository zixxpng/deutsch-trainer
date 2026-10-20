import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so unit tests do not load the PWA and Tailwind plugins.
// Component tests live next to their feature (src/features/<id>/*.test.tsx) and opt into jsdom with a
// `// @vitest-environment jsdom` comment, so the plain unit tests stay in Node.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts", "src/**/*.test.{ts,tsx}"],
  },
});
