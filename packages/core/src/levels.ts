// CEFR Level helpers and comparisons

import type { Level } from "./types.js";
import { LEVELS } from "./types.js";
export { LEVELS };

export function isLevel(val: unknown): val is Level {
  return typeof val === "string" && LEVELS.includes(val as Level);
}

export function levelIndex(level: Level): number {
  return LEVELS.indexOf(level);
}

export function compareLevels(a: Level, b: Level): number {
  return levelIndex(a) - levelIndex(b);
}

export function nextLevel(level: Level): Level | null {
  const idx = levelIndex(level);
  if (idx === -1 || idx === LEVELS.length - 1) return null;
  return LEVELS[idx + 1] ?? null;
}

export function prevLevel(level: Level): Level | null {
  const idx = levelIndex(level);
  if (idx <= 0) return null;
  return LEVELS[idx - 1] ?? null;
}
