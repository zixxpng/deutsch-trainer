// pnpm content:check — validates every file under content/ (schemas, cross-file rules), then runs the content QA over
// the generated exercises (task 2.8) and writes report/qa-report.{md,json}. Exits 1 on any schema problem or any
// open severe QA finding.
// Options: --content <dir> (default: the repository's content/), --items <n> (QA draws per topic),
// --no-write (do not write the report files).

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { qaJson, qaMarkdown } from "./qa/report.ts";
import { DEFAULT_ITEMS_PER_TOPIC, runQa } from "./qa/run.ts";
import { defaultContentDir, runContentCheck } from "./run.ts";

const root = resolve(import.meta.dirname, "../../..");
const pkg = resolve(import.meta.dirname, "..");
const { values } = parseArgs({
  options: {
    content: { type: "string", default: defaultContentDir(root) },
    items: { type: "string", default: String(DEFAULT_ITEMS_PER_TOPIC) },
    "no-write": { type: "boolean" },
  },
});

const result = runContentCheck(resolve(values.content), root);
if (!result.ok) {
  console.error(result.report);
  process.exit(1);
}
console.log(result.report);

const started = Date.now();
const qa = runQa(resolve(values.content), join(pkg, "allowlist.json"), Number(values.items));
const seconds = ((Date.now() - started) / 1000).toFixed(1);
// Reports describe the repository's own content only (tests run the CLI on temporary copies).
const write = !values["no-write"] && resolve(values.content) === defaultContentDir(root);
if (write) {
  mkdirSync(join(pkg, "report"), { recursive: true });
  writeFileSync(join(pkg, "report/qa-report.md"), qaMarkdown(qa));
  writeFileSync(join(pkg, "report/qa-report.json"), qaJson(qa));
}
const severe = qa.open.filter((i) => i.severity === "severe");
console.log(
  `content QA: ${qa.exercises} exercises, ${qa.issues.length} finding(s): ${qa.allowed.length} reviewed, ${qa.open.length} open (${severe.length} severe) in ${seconds} s${write ? "; report in pipelines/content-qa/report/" : ""}`,
);
if (qa.stale.length) console.log(`  ${qa.stale.length} stale allow-list entr${qa.stale.length === 1 ? "y" : "ies"}`);
if (!qa.ok) {
  for (const i of severe.slice(0, 50)) console.error(`  ${i.rule} ${i.topicId} ${i.key}: ${i.message}`);
  process.exit(1);
}
