// pnpm --filter @dt/content import:generators — rewrites src/generators/b2c1/data/*.ts from legacy/src (one-off;
// the package script formats the files with Biome afterwards). legacy/ is only read.

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadLegacyRuntime } from "../parity/legacy-runtime.js";
import { GENERATOR_DATA_GROUPS, renderDataModule } from "./generator-data.js";

const repo = resolve(import.meta.dirname, "../../../..");
const out = resolve(import.meta.dirname, "../generators/b2c1/data");
const rt = loadLegacyRuntime(join(repo, "legacy"));
mkdirSync(out, { recursive: true });
for (const group of GENERATOR_DATA_GROUPS) {
  writeFileSync(join(out, group.file), renderDataModule(group, rt));
  console.log(`wrote src/generators/b2c1/data/${group.file}`);
}
