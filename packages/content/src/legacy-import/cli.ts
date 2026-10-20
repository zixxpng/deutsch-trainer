// One-off, reproducible import of the legacy data: pnpm --filter @dt/content import:legacy
// Runs legacy/src/data in a vm, converts it and writes content/**. The package script then formats the files with
// Biome, so re-running it on unchanged legacy data produces no diff.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { convertLegacy } from "./convert.js";
import { loadLegacy } from "./legacy-vm.js";

const repo = resolve(import.meta.dirname, "../../../..");
const contentDir = join(repo, "content");
const files = convertLegacy(loadLegacy(join(repo, "legacy")));
for (const [path, data] of files) {
  const target = join(contentDir, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
}
console.log(`legacy import: wrote ${files.size} files to content/`);
