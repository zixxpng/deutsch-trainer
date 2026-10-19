import type { BuildTarget } from "@dt/core";

declare const process: { env?: { BUILD_TARGET?: string } };

export const buildTarget: BuildTarget =
  (typeof process !== "undefined" && (process.env?.BUILD_TARGET as BuildTarget)) || "web";
