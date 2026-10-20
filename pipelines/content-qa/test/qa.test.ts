// Content QA (task 2.8): every rule fires on a crafted bad exercise and stays quiet on a good one; the allow-list
// logic; and the committed report is what a run over the repository's content produces.

import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Exercise } from "@dt/core";
import { describe, expect, it } from "vitest";
import { qaJson, qaMarkdown } from "../src/qa/report.ts";
import { type Issue, checkCorpus, checkExercise, normA } from "../src/qa/rules.ts";
import { applyAllowList, parseAllowList, runQa } from "../src/qa/run.ts";

const repo = resolve(import.meta.dirname, "../../..");
const pkg = resolve(import.meta.dirname, "..");

const base = {
  id: "b2.t.k",
  key: "k",
  topicId: "t",
  level: "B2",
  skill: "grammatik",
  prompt: "Ergänze.",
  explanation: "Weil es so ist.",
  source: { kind: "original", license: "proprietary-own" },
} as const;
const gap = (over: Partial<Extract<Exercise, { kind: "gap" }>> = {}): Exercise => ({
  ...base,
  kind: "gap",
  sentence: "Ich ___ müde.",
  answers: [["bin"]],
  options: ["bin", "ist", "sind", "bist"],
  tags: ["mode:choose", "mode:type"],
  ...over,
});
const choice = (over: Partial<Extract<Exercise, { kind: "choice" }>> = {}): Exercise => ({
  ...base,
  kind: "choice",
  sentence: "Ich ___ müde.",
  options: ["bin", "ist", "sind"],
  answer: "bin",
  tags: ["mode:choose"],
  ...over,
});
const rules = (ex: Exercise) => checkExercise(ex).map((i) => `${i.rule}:${i.severity}`);

describe("rules on single exercises", () => {
  it("accepts a good exercise", () => {
    expect(checkExercise(gap())).toEqual([]);
    expect(checkExercise(choice())).toEqual([]);
  });

  it("flags missing texts, placeholders and schema problems", () => {
    expect(rules(gap({ explanation: " " }))).toContain("missing-explanation:severe");
    expect(rules(gap({ prompt: "" }))).toContain("empty-prompt:severe");
    expect(rules(gap({ sentence: "Ich ___ {X} müde." }))).toContain("placeholder:severe");
    expect(rules(choice({ answer: "undefined", options: ["undefined", "ist"] }))).toContain("placeholder:severe");
    expect(rules({ ...gap(), level: "X" } as unknown as Exercise)).toContain("schema:severe");
  });

  it("flags answers missing from the options, duplicate or too few options", () => {
    expect(rules(choice({ answer: "bist" }))).toContain("answer-not-in-options:severe");
    expect(rules(gap({ answers: [["wird"], ["sein"]], sentence: "Er ___ krank ___." }))).toContain(
      "answer-not-in-options:severe",
    );
    expect(rules(choice({ options: ["bin", "ist", "ist"] }))).toContain("duplicate-options:severe");
    expect(rules(choice({ options: ["bin"] }))).toContain("too-few-options:severe");
    expect(rules(gap({ answers: [[""]], options: ["", "ist"] }))).toContain("empty-answer:severe");
  });

  it("flags options a typed answer cannot tell apart, severe only when typeable with the answer involved", () => {
    expect(rules(gap({ options: ["bin", "Bin", "ist", "sind"] }))).toContain("options-indistinguishable:severe");
    expect(rules(choice({ options: ["bin", "Ist", "ist"] }))).toContain("options-indistinguishable:warning");
    expect(normA("„Ja“, sagt er.")).toBe("ja sagt er");
  });

  it("flags gap counts, tiles, Kasus slots, quotes and long sentences", () => {
    expect(rules(gap({ sentence: "Ich bin müde." }))).toContain("gap-count:severe");
    const tiles: Exercise = {
      ...base,
      kind: "tiles",
      pre: "Heute",
      post: ".",
      tiles: ["koche", ""],
      decoys: ["koche"],
    };
    expect(rules(tiles)).toEqual(expect.arrayContaining(["tiles-empty:severe", "decoy-equals-tile:warning"]));
    const kasus: Exercise = {
      ...base,
      kind: "kasus",
      phrase: { solution: "Ich ___ x.", slots: [{ role: "Nomen", ans: ["n"], opts: ["–", "s"] }] },
    };
    expect(rules(kasus)).toEqual(expect.arrayContaining(["kasus-unsolvable-slot:severe", "kasus-solution-gap:severe"]));
    expect(rules(choice({ prompt: "„Ja, sagt er." }))).toContain("quotes-unbalanced:warning");
    const long = `Ich ${"sehr ".repeat(26)}___ müde.`;
    expect(rules(gap({ sentence: long }))).toContain("level-length:warning");
    expect(rules(gap({ sentence: long, level: "C1" }))).not.toContain("level-length:warning");
  });
});

describe("rules across exercises", () => {
  it("flags key conflicts (severe for banks), duplicates and ambiguous typed gaps", () => {
    const a = gap({ key: "x#1", tags: ["mode:choose", "mode:type", "bank:x"] });
    const b = gap({
      key: "x#1",
      tags: ["mode:choose", "mode:type", "bank:x"],
      answers: [["ist"]],
      sentence: "Er ___ müde.",
    });
    const c = gap({ key: "y" });
    const d = gap({ key: "z", answers: [["war"]], options: ["war", "bin", "ist", "sind"] });
    const found = checkCorpus([a, b, c, d]).map((i) => `${i.rule}:${i.severity}:${i.key}`);
    expect(found).toContain("key-conflict:severe:x#1");
    expect(found).toContain("duplicate-item:warning:x#1 + y");
    expect(found.some((f) => f.startsWith("ambiguous-typed-answer:warning:"))).toBe(true);
    // a different hint disambiguates the gap
    expect(
      checkCorpus([
        c,
        gap({ key: "z", answers: [["war"]], lemmaHint: "sein (Präteritum)", options: ["war", "bin"] }),
      ]).map((i) => i.rule),
    ).not.toContain("ambiguous-typed-answer");
  });
});

describe("allow-list", () => {
  const issue: Issue = {
    rule: "key-conflict",
    severity: "severe",
    topicId: "t",
    key: "x#1",
    message: "m",
    example: "e",
  };

  it("validates entries", () => {
    expect(() => parseAllowList('{"entries":[{"rule":"nope","reason":"r","action":"accept"}]}')).toThrow(
      /unknown rule/,
    );
    expect(() => parseAllowList('{"entries":[{"rule":"schema","reason":"","action":"accept"}]}')).toThrow(/reason/);
    expect(() => parseAllowList('{"entries":[{"rule":"schema","reason":"r","action":"later"}]}')).toThrow(/action/);
  });

  it("fails on open severe findings only, and reports stale entries", () => {
    expect(applyAllowList([issue], []).ok).toBe(false);
    expect(applyAllowList([{ ...issue, severity: "warning" }], []).ok).toBe(true);
    const entries = parseAllowList(
      JSON.stringify({
        entries: [
          { rule: "key-conflict", keyPattern: "^x#", reason: "known", action: "fix-in-content" },
          { rule: "schema", topic: "t", reason: "old", action: "accept" },
        ],
      }),
    );
    const r = applyAllowList([issue], entries);
    expect(r.ok).toBe(true);
    expect(r.allowed[0]?.action).toBe("fix-in-content");
    expect(r.stale.map((e) => e.rule)).toEqual(["schema"]);
  });
});

describe("QA over the repository's content", () => {
  const result = runQa(join(repo, "content"), join(pkg, "allowlist.json"));

  it("passes, with every finding reviewed and no stale allow-list entry", () => {
    expect(result.ok).toBe(true);
    expect(result.open).toEqual([]);
    expect(result.stale).toEqual([]);
    expect(result.topics).toBe(77);
  });

  it("matches the committed reports", () => {
    expect(qaMarkdown(result)).toBe(readFileSync(join(pkg, "report/qa-report.md"), "utf8"));
    expect(qaJson(result)).toBe(readFileSync(join(pkg, "report/qa-report.json"), "utf8"));
  });
});
