import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runContentCheck } from "../src/run.ts";

const repo = resolve(import.meta.dirname, "../../..");
const packageDir = resolve(import.meta.dirname, "..");
const temps: string[] = [];
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A copy of the real content/ inside a temporary "repository", so paths in the report read content/…. */
function copyOfContent(): { root: string; content: string } {
  const root = mkdtempSync(join(tmpdir(), "dt-content-check-"));
  temps.push(root);
  const content = join(root, "content");
  cpSync(join(repo, "content"), content, { recursive: true });
  return { root, content };
}

// biome-ignore lint/suspicious/noExplicitAny: tests edit arbitrary content JSON
function editJson(file: string, edit: (data: any) => void): void {
  const data = JSON.parse(readFileSync(file, "utf8"));
  edit(data);
  writeFileSync(file, JSON.stringify(data, null, 2));
}

function cli(contentDir: string) {
  const args = ["--import", "@dt/content/ts-hooks", "src/check.ts", "--content", contentDir, "--no-write"];
  return spawnSync(process.execPath, args, {
    cwd: packageDir,
    encoding: "utf8",
  });
}

describe("content:check", () => {
  it("passes on the repository's content", () => {
    const result = runContentCheck(join(repo, "content"), repo);
    expect(result.report).toMatch(/^content:check: \d+ file\(s\) OK, \d+ chunk\(s\)\./);
    expect(result.ok).toBe(true);
  });

  it("fails a broken chapter with file, JSON path and what is wrong", () => {
    const { root, content } = copyOfContent();
    editJson(join(content, "levels/b2/chapters/b2-03.json"), (chapter) => {
      chapter.modules[1].skills[0] = "X";
      chapter.modules[2].reading.questions[0].answer = 42;
      chapter.themes = undefined;
    });
    const result = runContentCheck(content, root);
    expect(result.ok).toBe(false);
    expect(result.report.split("\n")).toEqual([
      "content:check found 3 problem(s) in 1 file(s):",
      "  content/levels/b2/chapters/b2-03.json: $.themes: missing required field (expected string)",
      "  content/levels/b2/chapters/b2-03.json: $.modules[1].skills[0]: Invalid enum value. Expected 'L' | 'H' | 'S' | 'W', received 'X'",
      "  content/levels/b2/chapters/b2-03.json: $.modules[2].reading.questions[0].answer: expected string, got number",
    ]);
  });

  it("fails a broken reference and invalid JSON in other files", () => {
    const { root, content } = copyOfContent();
    writeFileSync(join(content, "topics.json"), '{ "source": ');
    let result = runContentCheck(content, root);
    expect(result.report).toContain("content/topics.json: invalid JSON at line 1, column 13:");

    cpSync(join(repo, "content/topics.json"), join(content, "topics.json"));
    editJson(join(content, "scenarios/general.json"), (file) => {
      file.scenarios[0].redemittel.push("s_gibtsnicht");
    });
    result = runContentCheck(content, root);
    expect(result.report).toContain(
      'content/scenarios/general.json: $.scenarios[0].redemittel[2]: unknown Redemittel category "s_gibtsnicht"',
    );
  });

  it("exits 1 from the command line and prints the report", () => {
    const { content } = copyOfContent();
    editJson(join(content, "grammar/2-verb.json"), (file) => {
      file.pages[0].level = "B3";
    });
    const run = cli(content);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain(
      "content/grammar/2-verb.json: $.pages[0].level: Invalid enum value. Expected 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2', received 'B3'",
    );
    const ok = cli(join(repo, "content"));
    expect(ok.status, ok.stderr).toBe(0);
    expect(ok.stdout).toMatch(/content QA: \d+ exercises, \d+ finding\(s\): \d+ reviewed, 0 open \(0 severe\)/);
  }, 60_000);
});
