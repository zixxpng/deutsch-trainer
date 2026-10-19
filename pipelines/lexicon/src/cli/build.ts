// node src/cli/build.ts --kaikki <jsonl[.gz]> [--freq <file> --freq-format counts|leipzig|ranked]
//   [--sources <sources.json>] [--overrides <file>|none] [--out <dir>] [--report <file>]

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { DataSourceSchema } from "@dt/lexicon/format";
import { z } from "zod";
import { PIPELINE_DIR, buildLexicon } from "../build.ts";
import { FREQUENCY_FORMATS, type FrequencyFormat } from "../frequency.ts";

const { values } = parseArgs({
  options: {
    kaikki: { type: "string" },
    freq: { type: "string" },
    "freq-format": { type: "string", default: "counts" },
    sources: { type: "string" },
    overrides: { type: "string" },
    out: { type: "string", default: join(PIPELINE_DIR, "dist/lexicon") },
    report: { type: "string" },
    trace: { type: "string" },
  },
});

if (!values.kaikki) {
  console.error("usage: build.ts --kaikki <kaikki German JSONL or .jsonl.gz> [--freq <list>] [--out <dir>]");
  process.exit(2);
}
const format = values["freq-format"] as FrequencyFormat;
if (!FREQUENCY_FORMATS.includes(format)) {
  console.error(`--freq-format must be one of ${FREQUENCY_FORMATS.join(", ")}`);
  process.exit(2);
}
const outDir = resolve(values.out);
const sources = values.sources ? z.array(DataSourceSchema).parse(JSON.parse(readFileSync(values.sources, "utf8"))) : [];
const freqLines = values.freq ? readFileSync(values.freq, "utf8").split("\n") : null;

const { report } = await buildLexicon({
  kaikki: resolve(values.kaikki),
  ...(freqLines ? { frequency: { lines: freqLines, format, total: freqLines.length } } : {}),
  overridesPath: values.overrides === "none" ? null : values.overrides ? resolve(values.overrides) : undefined,
  outDir,
  sources,
  log: (m) => console.log(m),
  ...(values.trace ? { trace: new Set(values.trace.split(",").map((w) => w.trim())) } : {}),
});

const reportPath = resolve(values.report ?? join(outDir, "../report/build-report.json"));
mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(
  `built ${report.assemble.lemmas} lemmas, ${report.assemble.forms} forms in ${report.shards.count} shards ` +
    `(largest ${report.shards.maxGzipBytes} B gzip) → ${outDir}`,
);
console.log(`report → ${reportPath}`);
console.log(`skipped: ${JSON.stringify(report.skipped)}; read: ${JSON.stringify(report.read)}`);
for (const r of report.rejectedSamples) console.log(`  rejected line ${r.line}: ${r.reason}`);
