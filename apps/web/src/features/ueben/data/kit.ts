// The heavy part of the practice runtime, loaded on demand: the ported generators with their data and the engine
// factory. Kept in its own chunk so pages that only show progress stay small (see practice.ts).

export { createGenerators } from "@dt/content";
export { createEngine } from "@dt/engine/light";
export { createItemSource } from "@dt/engine/source";
