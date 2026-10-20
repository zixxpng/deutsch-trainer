import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // The legacy parity harness runs the old app in a vm; day boundaries must not depend on the machine's time zone.
    env: { TZ: "Europe/Berlin" },
    testTimeout: 120_000,
    hookTimeout: 120_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      reporter: ["text-summary"],
      thresholds: { lines: 80 },
    },
  },
});
