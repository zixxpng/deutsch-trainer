// node src/cli/coverage.ts --data <lexicon dir> (--titles eval/coverage-titles.json | --texts <dir of .txt>)
//   [--report <file>] [--enforce]
// Token coverage on Klexikon and Wikipedia articles (12.2: ≥ 95 %). With --titles the articles are fetched from
// the MediaWiki APIs (needs network, used in GitHub Actions); texts stay in memory and are not written anywhere.
// Tokens are resolved by the real lookup client (@dt/lexicon), sentence by sentence, as the reader will.

import "../node/resolve-ts.ts";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { PIPELINE_DIR } from "../build.ts";
import { type TextResolver, coverage, htmlToText, stripBackMatter } from "../coverage.ts";

// Loaded after the resolve hook above is registered (the client uses bundler-style ".js" imports).
const { createLexicon, tokenize, LexiconIndexSchema, shardPath } = await import("@dt/lexicon");

const TARGET = 0.95;
const USER_AGENT = "deutsch-trainer-lexicon-coverage/1.0 (CI check; https://github.com/zixxpng/deutsch-trainer)";

const TitlesSchema = z.object({
  description: z.string(),
  sources: z.array(z.object({ id: z.string(), api: z.string().url(), titles: z.array(z.string()) })),
});

const { values } = parseArgs({
  options: {
    data: { type: "string", default: join(PIPELINE_DIR, "dist/lexicon") },
    titles: { type: "string" },
    texts: { type: "string" },
    report: { type: "string" },
    enforce: { type: "boolean", default: false },
  },
});

const MediaWikiSchema = z.object({
  query: z
    .object({
      pages: z.array(z.object({ title: z.string(), extract: z.string().optional(), missing: z.boolean().optional() })),
    })
    .optional(),
  parse: z.object({ title: z.string(), text: z.string() }).optional(),
});

async function fetchArticle(api: string, title: string): Promise<string | null> {
  const get = async (params: Record<string, string>) => {
    const url = `${api}?${new URLSearchParams({ format: "json", formatversion: "2", redirects: "1", ...params })}`;
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!res.ok) return null;
    return MediaWikiSchema.parse(await res.json());
  };
  const extract = await get({ action: "query", prop: "extracts", explaintext: "1", titles: title }).catch(() => null);
  const text = extract?.query?.pages[0]?.extract;
  if (text && text.trim().length > 200) return stripBackMatter(text);
  const parsed = await get({ action: "parse", page: title, prop: "text" }).catch(() => null);
  return parsed?.parse ? htmlToText(parsed.parse.text) : null;
}

const texts: { id: string; text: string }[] = [];
const missing: string[] = [];
if (values.titles) {
  const list = TitlesSchema.parse(JSON.parse(readFileSync(values.titles, "utf8")));
  for (const source of list.sources) {
    for (const title of source.titles) {
      const text = await fetchArticle(source.api, title);
      if (text) texts.push({ id: `${source.id}:${title}`, text });
      else missing.push(`${source.id}:${title}`);
    }
  }
} else if (values.texts) {
  for (const f of readdirSync(values.texts)
    .filter((x) => x.endsWith(".txt"))
    .sort()) {
    texts.push({ id: f, text: readFileSync(join(values.texts, f), "utf8") });
  }
} else {
  console.error("coverage.ts needs --titles <file> or --texts <dir>");
  process.exit(2);
}

const dataDir = resolve(values.data);
const readJson = (path: string): unknown => JSON.parse(readFileSync(join(dataDir, path), "utf8"));
const index = LexiconIndexSchema.parse(readJson("index.json"));
const lexicon = createLexicon({
  source: { index: async () => index, shard: async (key) => readJson(shardPath(key)) },
  memoryShards: index.shards.length,
});
const WORD = /^\p{L}/u;
const resolveText: TextResolver = async (text) => {
  const tokens = tokenize(text);
  const out: { token: string; via: string; detail?: string }[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (!WORD.test(token)) continue;
    const analysis = await lexicon.analyse(token, { tokens, index: i });
    let via: string = analysis.via;
    if (analysis.parts) {
      out.push({ token, via, detail: analysis.parts.map((p) => p.lemma).join(" + ") });
      continue;
    }
    if (via === "none" && token.includes("-")) {
      const last = token.split("-").pop() ?? "";
      if ((await lexicon.analyse(last)).via !== "none") via = "hyphen-part";
    }
    out.push({ token, via });
  }
  return out;
};
const result = await coverage(texts, resolveText, 150);
const bySource: Record<string, { texts: number; tokens: number; resolved: number; coverage: number }> = {};
for (const t of result.perText) {
  const src = values.titles ? (t.id.split(":")[0] ?? "local") : "local";
  const s = bySource[src] ?? { texts: 0, tokens: 0, resolved: 0, coverage: 0 };
  bySource[src] = s;
  s.texts++;
  s.tokens += t.tokens;
  s.resolved += Math.round(t.coverage * t.tokens);
  s.coverage = s.tokens === 0 ? 0 : s.resolved / s.tokens;
}
const report = {
  dataVersion: index.dataVersion,
  target: TARGET,
  met: result.coverage >= TARGET,
  missing,
  bySource,
  ...result,
};
const reportPath = resolve(values.report ?? join(values.data, "../report/coverage-report.json"));
mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

console.log(
  `coverage: ${(result.coverage * 100).toFixed(1)} % of ${result.tokens} tokens in ${result.texts} texts ` +
    `(target ${TARGET * 100} %: ${report.met ? "met" : "NOT met"})`,
);
for (const [src, s] of Object.entries(bySource)) {
  console.log(`  ${src}: ${(s.coverage * 100).toFixed(1)} % of ${s.tokens} tokens in ${s.texts} texts`);
}
console.log(
  `  mean per text: ${(result.meanPerText * 100).toFixed(1)} %; resolved by: ${JSON.stringify(result.byResolution)}`,
);
if (missing.length > 0) console.log(`  not fetched: ${missing.join(", ")}`);
const top = result.topUnresolved.map(([w, n]) => `${w} (${n})`).join(", ");
console.log(`  most frequent unresolved tokens: ${top}`);
console.log(`  most frequent compound splits: ${result.topCompounds.map(([w, n]) => `${w} (${n})`).join("; ")}`);
if (values.enforce && !report.met) process.exit(1);
