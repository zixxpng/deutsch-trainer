// The content check as a function (the CLI in check.ts prints its report): every file under content/ is parsed,
// validated against its schema and checked across files; then the content is compiled in memory, so a check that
// passes guarantees that the build will pass too.

import { join, relative } from "node:path";
import { buildChunks, checkContent, formatProblem, readContentDir } from "@dt/content/compiler";

export interface ContentCheckResult {
  ok: boolean;
  /** Human-readable report, one problem per line: "<file>: <JSON path>: <what is wrong>". */
  report: string;
  problemCount: number;
}

export function runContentCheck(contentDir: string, repoRoot: string): ContentCheckResult {
  const files = readContentDir(contentDir);
  const prefix = `${relative(repoRoot, contentDir).split("\\").join("/") || "."}/`;
  const { problems, model, unowned } = checkContent(files, { displayPrefix: prefix });
  if (problems.length > 0) {
    const lines = problems.map((p) => `  ${formatProblem(p)}`);
    return {
      ok: false,
      problemCount: problems.length,
      report: `content:check found ${problems.length} problem(s) in ${new Set(problems.map((p) => p.file)).size} file(s):\n${lines.join("\n")}`,
    };
  }
  const chunks = buildChunks(model);
  const notes =
    unowned.length > 0 ? ` ${unowned.length} file(s) outside the compiled folders were only syntax-checked.` : "";
  return {
    ok: true,
    problemCount: 0,
    report: `content:check: ${files.length} file(s) OK, ${chunks.size} chunk(s).${notes}`,
  };
}

export const defaultContentDir = (repoRoot: string): string => join(repoRoot, "content");
