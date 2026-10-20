// pnpm content:check — validates every file under content/ (schemas, cross-file rules) and exits 1 on any problem.
// Options: --content <dir> (default: the repository's content/).

import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { defaultContentDir, runContentCheck } from "./run.ts";

const root = resolve(import.meta.dirname, "../../..");
const { values } = parseArgs({ options: { content: { type: "string", default: defaultContentDir(root) } } });

const result = runContentCheck(resolve(values.content), root);
if (!result.ok) {
  console.error(result.report);
  process.exit(1);
}
console.log(result.report);
