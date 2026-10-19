// Content check: every JSON file under content/ must parse. WS-02 adds schema validation and QA rules.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../../..");
const contentDir = join(root, "content");

function jsonFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return jsonFiles(path);
    return entry.name.endsWith(".json") ? [path] : [];
  });
}

const files = existsSync(contentDir) ? jsonFiles(contentDir) : [];
const problems: string[] = [];
for (const file of files) {
  try {
    JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    problems.push(`${relative(root, file)}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

if (problems.length > 0) {
  console.error(`content:check found ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(files.length === 0 ? "content:check: no content files yet." : `content:check: ${files.length} file(s) OK.`);
