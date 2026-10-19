import type { BuildTarget } from "@dt/core";

const TARGETS: BuildTarget[] = ["app-desktop", "app-android", "web", "single-file", "claude-artifact"];

/** Vite `define` entry that sets `__BUILD_TARGET__` (read by src/target.ts); fails the build on unknown targets. */
export function defineBuildTarget(target: string): { __BUILD_TARGET__: string } {
  if (!TARGETS.includes(target as BuildTarget)) {
    throw new Error(`Unknown BUILD_TARGET "${target}". Use one of: ${TARGETS.join(", ")}.`);
  }
  return { __BUILD_TARGET__: JSON.stringify(target) };
}
