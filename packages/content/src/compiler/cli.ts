// pnpm --filter @dt/content build: content/ → apps/web/public/content/ (chunks + manifest) and dist/bundle.js.
// Options: --content <dir> --out <dir> --bundle <file> (defaults are the repository paths).

import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { compileContentDir, writeBundleModule, writeChunkDir } from "./node.js";
import { formatProblem } from "./problems.js";

const repo = resolve(import.meta.dirname, "../../../..");
const { values } = parseArgs({
  options: {
    content: { type: "string", default: join(repo, "content") },
    out: { type: "string", default: join(repo, "apps/web/public/content") },
    bundle: { type: "string", default: join(repo, "packages/content/dist/bundle.js") },
  },
});

const contentDir = resolve(values.content);
const { check, compiled } = compileContentDir(contentDir, `${relative(repo, contentDir) || "."}/`);
if (!compiled) {
  console.error(`content build failed, ${check.problems.length} problem(s):`);
  for (const p of check.problems) console.error(`  ${formatProblem(p)}`);
  console.error("Run pnpm content:check for the same report.");
  process.exit(1);
}
writeChunkDir(values.out, compiled);
writeBundleModule(values.bundle, compiled.bundle);
const bytes = compiled.files.reduce((sum, f) => sum + f.text.length, 0);
console.log(
  `content ${compiled.manifest.version}: ${Object.keys(compiled.manifest.chunks).length} chunks, ` +
    `${(bytes / 1024).toFixed(0)} KB → ${relative(repo, resolve(values.out))}, bundle → ${relative(repo, resolve(values.bundle))}`,
);
