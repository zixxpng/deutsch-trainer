// Bundle budgets from CLAUDE.md section 9, checked on the production build (WS-01 task 1.8): the JavaScript the
// first page needs (entry script and its static imports) ≤ 180 KB gzip, every lazily loaded chunk ≤ 100 KB gzip.
// Lighthouse (LCP, CLS, INP) runs on demand: .github/workflows/lighthouse.yml with apps/web/lighthouserc.json.

import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";

const dist = resolve(import.meta.dirname, "../dist");
const KB = 1024;
const BUDGETS = { initialJs: 180 * KB, routeChunk: 100 * KB };

const gz = (file: string) => gzipSync(readFileSync(resolve(dist, file)), { level: 9 }).length;

/** The entry chunk plus every chunk it imports statically, following `import … from "./x.js"` in the output. */
function initialChunks(): string[] {
  const html = readFileSync(resolve(dist, "index.html"), "utf8");
  const entry = /<script type="module"[^>]*src="\/?(assets\/[^"]+\.js)"/.exec(html)?.[1];
  if (!entry) throw new Error("entry script not found in dist/index.html");
  const seen = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(resolve(dist, file), "utf8");
    for (const m of code.matchAll(/(?:^|[;\s}])import\s*(?:[\w${},\s*]+from\s*)?["'](\.\/[^"']+\.js)["']/g)) {
      const dep = m[1];
      if (dep) visit(`assets/${dep.slice(2)}`);
    }
  };
  visit(entry);
  return [...seen];
}

test("initial JavaScript and route chunks stay within the budgets", async () => {
  const testInfo = test.info();
  test.skip(testInfo.project.name !== "desktop", "a build check; once is enough");
  const initial = initialChunks();
  const initialBytes = initial.reduce((sum, f) => sum + gz(f), 0);
  const lazy = readdirSync(resolve(dist, "assets"))
    .filter((f) => f.endsWith(".js"))
    .map((f) => `assets/${f}`)
    .filter((f) => !initial.includes(f));

  const report = [`initial ${(initialBytes / KB).toFixed(1)} KB gzip (${initial.length} files)`];
  for (const f of lazy) report.push(`${f} ${(gz(f) / KB).toFixed(1)} KB`);
  testInfo.annotations.push({ type: "bundle", description: report.join("; ") });

  expect(initialBytes, report[0]).toBeLessThanOrEqual(BUDGETS.initialJs);
  for (const f of lazy) expect(gz(f), f).toBeLessThanOrEqual(BUDGETS.routeChunk);
});
