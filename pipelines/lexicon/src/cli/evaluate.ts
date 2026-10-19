// node src/cli/evaluate.ts --data <lexicon dir> [--gold <gold-list.json>] [--report <file>] [--enforce]
// Gold-list accuracy and lemma count against the acceptance thresholds.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { PIPELINE_DIR } from "../build.ts";
import { GoldListSchema, THRESHOLDS, evaluateGold } from "../gold.ts";
import { LexiconStore } from "../store.ts";

const { values } = parseArgs({
  options: {
    data: { type: "string", default: join(PIPELINE_DIR, "dist/lexicon") },
    gold: { type: "string", default: join(PIPELINE_DIR, "test/gold/gold-list.json") },
    report: { type: "string" },
    enforce: { type: "boolean", default: false },
  },
});

const store = new LexiconStore(resolve(values.data));
const gold = GoldListSchema.parse(JSON.parse(readFileSync(values.gold, "utf8")));
const result = evaluateGold(gold, store);
const lemmas = store.index.counts.entries;
const checks = {
  gender: result.rates.gender >= THRESHOLDS.gender,
  plural: result.rates.plural >= THRESHOLDS.plural,
  verbForms: result.rates.verbForms >= THRESHOLDS.verbForms,
  lemmas: lemmas >= THRESHOLDS.lemmas,
};
const report = { dataVersion: store.index.dataVersion, lemmas, thresholds: THRESHOLDS, checks, ...result };

const reportPath = resolve(values.report ?? join(values.data, "../report/gold-report.json"));
mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

const pct = (x: number) => `${(x * 100).toFixed(1)} %`;
console.log(`lemmas: ${lemmas} (≥ ${THRESHOLDS.lemmas}: ${checks.lemmas ? "met" : "NOT met"})`);
console.log(
  `gender: ${pct(result.rates.gender)} of ${result.nouns.total} nouns (${checks.gender ? "met" : "NOT met"})`,
);
console.log(
  `plural: ${pct(result.rates.plural)} of ${result.nouns.total} nouns (${checks.plural ? "met" : "NOT met"})`,
);
console.log(
  `verb forms: ${pct(result.rates.verbForms)} of ${result.verbs.total} verbs (${checks.verbForms ? "met" : "NOT met"})`,
);
console.log(`others: ${result.others.correct}/${result.others.total} (prepositions' case, adjective forms)`);
for (const m of result.misses) {
  console.log(
    `  miss ${m.lemma} (${m.pos}) ${m.field}: expected ${JSON.stringify(m.expected)}, got ${JSON.stringify(m.actual)}`,
  );
}
if (values.enforce && !Object.values(checks).every(Boolean)) process.exit(1);
