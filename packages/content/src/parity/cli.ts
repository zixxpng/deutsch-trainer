// pnpm --filter @dt/content parity — runs the parity harness and writes packages/content/parity-report.md.
// Exits 1 if any item, row, phrase or constant differs. Options: --items <n> (per topic, default 500), --check (only
// compare with the committed report, do not write).

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { DEFAULT_ITEMS_PER_TOPIC, runParity } from "./parity.js";
import { renderParityReport } from "./report.js";

const repo = resolve(import.meta.dirname, "../../../..");
const reportPath = resolve(import.meta.dirname, "../../parity-report.md");
const { values } = parseArgs({
  options: { items: { type: "string", default: String(DEFAULT_ITEMS_PER_TOPIC) }, check: { type: "boolean" } },
});

const started = Date.now();
const result = runParity(repo, Number(values.items));
const report = renderParityReport(result);
const seconds = ((Date.now() - started) / 1000).toFixed(1);
if (values.check) {
  const committed = readFileSync(reportPath, "utf8");
  if (committed !== report) {
    console.error("parity-report.md is out of date: run pnpm --filter @dt/content parity");
    process.exit(1);
  }
} else {
  writeFileSync(reportPath, report);
}
const items = result.topics.reduce((n, t) => n + t.items, 0);
console.log(
  `parity: ${result.topics.length} topics, ${items} items, ${result.differences.length} difference(s) in ${seconds} s`,
);
if (result.differences.length > 0) process.exit(1);
