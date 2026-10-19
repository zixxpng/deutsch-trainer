// node src/cli/check-shards.ts --data <lexicon dir> [--max-gzip <bytes>] [--report <file>]
// Exits 1 when a shard exceeds the budget or the data is inconsistent.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { MAX_SHARD_GZIP_BYTES } from "@dt/lexicon/format";
import { PIPELINE_DIR } from "../build.ts";
import { checkShards } from "../check.ts";
import { LexiconStore } from "../store.ts";

const { values } = parseArgs({
  options: {
    data: { type: "string", default: join(PIPELINE_DIR, "dist/lexicon") },
    "max-gzip": { type: "string", default: String(MAX_SHARD_GZIP_BYTES) },
    report: { type: "string" },
  },
});

const store = new LexiconStore(resolve(values.data));
const report = checkShards(store, Number(values["max-gzip"]));
const reportPath = resolve(values.report ?? join(values.data, "../report/shard-report.json"));
mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

console.log(
  `${report.shards} shards, largest ${report.maxGzipBytes} B gzip (budget ${report.budget} B), ` +
    `total ${report.totalGzipBytes} B gzip`,
);
if (report.oversized.length > 0) console.log(`oversized: ${report.oversized.map((o) => o.key).join(", ")}`);
if (report.danglingRefs > 0)
  console.log(`dangling refs: ${report.danglingRefs} (${report.danglingSamples.join(", ")})`);
if (report.misplacedEntries > 0) console.log(`misplaced entries: ${report.misplacedEntries}`);
if (report.unlistedFiles.length > 0) console.log(`files not in index: ${report.unlistedFiles.join(", ")}`);
if (report.sizeMismatch.length > 0) console.log(`size mismatch: ${report.sizeMismatch.join(", ")}`);
console.log(report.ok ? "shard check: OK" : "shard check: FAILED");
if (!report.ok) process.exit(1);
