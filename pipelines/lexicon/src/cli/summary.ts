// node src/cli/summary.ts --report-dir <dir> [--title <text>]
// Markdown summary of the build, gold-list, shard and coverage reports (for $GITHUB_STEP_SUMMARY and report.md).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { PIPELINE_DIR } from "../build.ts";
import type { BuildReport, CoverageFileReport, GoldFileReport, ShardCheckReport, SourcesFile } from "../reports.ts";

const { values } = parseArgs({
  options: {
    "report-dir": { type: "string", default: join(PIPELINE_DIR, "dist/report") },
    title: { type: "string", default: "Lexicon build" },
  },
});
const dir = resolve(values["report-dir"]);

/** Reports written earlier in the same run by this pipeline's CLIs; a missing step still yields a summary. */
function load<T>(name: string): T | null {
  const p = join(dir, name);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : null;
}
const build = load<BuildReport>("build-report.json");
const gold = load<GoldFileReport>("gold-report.json");
const shards = load<ShardCheckReport>("shard-report.json");
const cov = load<CoverageFileReport>("coverage-report.json");
const sources = load<SourcesFile>("sources.json");

const pct = (x: number) => `${(x * 100).toFixed(1)} %`;
const kb = (b: number) => `${(b / 1024).toFixed(1)} KB`;
const mark = (ok: boolean) => (ok ? "met" : "**not met**");
const list = (r: Record<string, number>) =>
  Object.entries(r)
    .map(([k, v]) => `${k} ${v}`)
    .join(", ") || "none";
const lines: string[] = [`## ${values.title}`, ""];

if (sources) {
  lines.push("**Sources**", "");
  for (const s of sources) {
    const extra = [
      s.license,
      s.retrieved && `retrieved ${s.retrieved}`,
      s.sha256 && `sha256 ${s.sha256.slice(0, 12)}…`,
    ];
    lines.push(`- ${s.name}: ${s.url} (${extra.filter(Boolean).join(", ")})`);
  }
  lines.push("");
}

lines.push("| Check | Target | Result | Status |", "| --- | --- | --- | --- |");
if (gold) {
  const t = gold.thresholds;
  lines.push(
    `| Lemmas | ≥ ${t.lemmas} | ${gold.lemmas} | ${mark(gold.checks.lemmas)} |`,
    `| Gold list: gender | ≥ ${pct(t.gender)} | ${pct(gold.rates.gender)} (${gold.nouns.gender}/${gold.nouns.total}) | ${mark(gold.checks.gender)} |`,
    `| Gold list: plural | ≥ ${pct(t.plural)} | ${pct(gold.rates.plural)} (${gold.nouns.plural}/${gold.nouns.total}) | ${mark(gold.checks.plural)} |`,
    `| Gold list: verb forms | ≥ ${pct(t.verbForms)} | ${pct(gold.rates.verbForms)} (${gold.verbs.allForms}/${gold.verbs.total}) | ${mark(gold.checks.verbForms)} |`,
  );
}
if (shards) {
  lines.push(
    `| Shard size (gzip) | ≤ ${kb(shards.budget)} each | largest ${kb(shards.maxGzipBytes)}, ${shards.shards} shards, ${kb(shards.totalGzipBytes)} total | ${mark(shards.ok)} |`,
  );
}
if (cov) {
  lines.push(
    `| Token coverage (${cov.texts} texts) | ≥ ${pct(cov.target)} | ${pct(cov.coverage)} of ${cov.tokens} tokens | ${mark(cov.met)} |`,
  );
}
lines.push("");

if (build) {
  const a = build.assemble;
  const r = build.read;
  lines.push(
    "**Build**",
    "",
    `- Lines read: ${r.lines} (parsed ${r.parsed}, invalid JSON ${r.invalidJson}, invalid shape ${r.invalidShape}, other parts of speech ${r.skippedByFilter})`,
    `- Lemmas by part of speech: ${list(a.lemmasByPos)}`,
    `- Inflection index: ${a.forms} forms (split-position verb refs ${a.splitRefs}); form-of pages resolved ${a.formOfPages.resolved}, unresolved ${a.formOfPages.unresolved}`,
    `- Proper nouns (no rank or level): ${a.names}`,
    `- With gender ${a.withGender}, with plural info ${a.withPlural}, with verb forms ${a.withVerbForms}; auxiliary defaulted to haben: ${build.auxDefaulted}`,
    `- Ranked lemmas: ${a.ranked}; levels: ${list(a.levels)}; overrides matched ${build.overrides.matched}/${build.overrides.total}`,
    `- Skipped entries: ${list(build.skipped)}`,
    `- Data version \`${build.dataVersion}\`; timings (ms): ${list(build.timingsMs)}`,
    "",
  );
}
if (gold && gold.misses.length > 0) {
  lines.push("**Gold-list misses**", "", "| Lemma | Field | Expected | Built |", "| --- | --- | --- | --- |");
  for (const m of gold.misses) {
    lines.push(`| ${m.lemma} (${m.pos}) | ${m.field} | ${JSON.stringify(m.expected)} | ${JSON.stringify(m.actual)} |`);
  }
  lines.push("");
}
if (cov) {
  lines.push("**Coverage by source**", "");
  for (const [src, s] of Object.entries(cov.bySource)) {
    lines.push(`- ${src}: ${pct(s.coverage)} of ${s.tokens} tokens in ${s.texts} texts`);
  }
  if (cov.missing.length > 0) lines.push(`- Not fetched: ${cov.missing.join(", ")}`);
  const top = cov.topUnresolved
    .slice(0, 40)
    .map(([w, n]) => `${w} (${n})`)
    .join(", ");
  const splits = (cov.topCompounds ?? [])
    .slice(0, 40)
    .map(([w, n]) => `${w} (${n})`)
    .join("; ");
  lines.push("", `Most frequent unresolved tokens: ${top}`, "", `Most frequent compound splits: ${splits}`, "");
}

const md = `${lines.join("\n")}\n`;
writeFileSync(join(dir, "report.md"), md);
process.stdout.write(md);
