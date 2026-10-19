import { describe, expect, it } from "vitest";
import { checkContent, checkGaps, formatProblem } from "../src/compiler/index.js";
import { editedFixture, fixture, toFiles } from "./fixtures.js";

const report = (files: Parameters<typeof checkContent>[0]): string[] => checkContent(files).problems.map(formatProblem);

describe("checkContent", () => {
  it("accepts the valid fixture", () => {
    const result = checkContent(toFiles(fixture()));
    expect(result.problems).toEqual([]);
    expect(result.model.chapters).toHaveLength(1);
    expect(result.model.scenarios.map((s) => s.file)).toEqual([
      "content/scenarios/general.json",
      "content/scenarios/chapters/b2-01.json",
    ]);
  });

  it("names file, JSON path and the problem for a schema error", () => {
    const files = editedFixture((c) => {
      c["levels/b2/chapters/b2-01.json"].modules[0].skills[1] = "X";
    });
    expect(report(files)).toEqual([
      "content/levels/b2/chapters/b2-01.json: $.modules[0].skills[1]: Invalid enum value. Expected 'L' | 'H' | 'S' | 'W', received 'X'",
    ]);
  });

  it("reports missing fields, wrong types and misspelt keys", () => {
    const files = editedFixture((c) => {
      const chapter = c["levels/b2/chapters/b2-01.json"];
      chapter.titel = chapter.title;
      chapter.title = undefined;
      chapter.number = "1";
    });
    expect(report(files)).toEqual([
      "content/levels/b2/chapters/b2-01.json: $.number: expected number, got string",
      "content/levels/b2/chapters/b2-01.json: $.title: missing required field (expected string)",
      'content/levels/b2/chapters/b2-01.json: $: unknown field "titel" (check the spelling)',
    ]);
  });

  it("reports invalid JSON with line and column", () => {
    const files = toFiles(fixture());
    const topics = files.find((f) => f.path === "topics.json");
    if (!topics) throw new Error("fixture changed");
    topics.text = '{\n  "source": {\n    "kind": "original",,\n  }\n}';
    const lines = report(files);
    expect(lines[0]).toMatch(/^content\/topics\.json: invalid JSON at line 3, column 24: /);
  });

  it("rejects files in compiled folders that match no file kind, ignores other folders", () => {
    const files = [
      ...toFiles(fixture()),
      { path: "levels/b2/chapter/b2-02.json", text: "{}" },
      { path: "listening/channels.json", text: "[]" },
    ];
    const result = checkContent(files);
    expect(result.problems.map(formatProblem)).toEqual([
      "content/levels/b2/chapter/b2-02.json: unexpected file here; expected levels/<level>/level.json, levels/<level>/vocab.json or levels/<level>/chapters/<level>-<NN>.json",
    ]);
    expect(result.unowned).toEqual(["content/listening/channels.json"]);
  });

  it("reports dangling references with the path of the reference", () => {
    const files = editedFixture((c) => {
      c["levels/b2/chapters/b2-01.json"].modules[0].scenarioIds.push("nope");
      c["levels/b2/chapters/b2-01.json"].grammar[0].practice[0].generatorIdx = [2];
      c["topics.json"].topics[0].refId = "r_missing";
      c["redemittel/1-allgemein.json"].items[1].categoryId = "w_missing";
    });
    expect(report(files)).toEqual([
      'content/levels/b2/chapters/b2-01.json: $.modules[0].scenarioIds[1]: unknown scenario "nope"',
      'content/levels/b2/chapters/b2-01.json: $.grammar[0].practice[0].generatorIdx[0]: topic "t1" has only 2 generator(s)',
      'content/topics.json: $.topics[0].refId: unknown grammar page "r_missing"',
      'content/redemittel/1-allgemein.json: $.items[1].categoryId: unknown Redemittel category "w_missing"',
    ]);
  });

  it("reports duplicate ids", () => {
    const files = editedFixture((c) => {
      const s = c["scenarios/general.json"].scenarios[0];
      c["scenarios/general.json"].scenarios.push({ ...s });
    });
    expect(report(files)).toEqual(['content/scenarios/general.json: $.scenarios[1].id: duplicate scenario id "g1"']);
  });

  it("checks chapter ids, folders and file names", () => {
    const files = toFiles(fixture()).map((f) =>
      f.path === "levels/b2/chapters/b2-01.json" ? { ...f, path: "levels/b2/chapters/kapitel-1.json" } : f,
    );
    const misplaced = editedFixture((c) => {
      c["levels/b2/chapters/b2-01.json"].id = "B2-2";
    });
    expect(report(files)).toContain(
      "content/levels/b2/chapters/kapitel-1.json: file name should be b2-01.json for chapter B2 1",
    );
    expect(report(misplaced)).toContain(
      'content/levels/b2/chapters/b2-01.json: $.id: should be "B2-1" (level and number)',
    );
  });

  it("requires sanitised HTML in grammar pages", () => {
    const files = editedFixture((c) => {
      c["grammar/1-kasus.json"].pages[0].bodyHtml = '<p onclick="x()">Hallo</p><script>alert(1)</script>';
    });
    const [line] = report(files);
    expect(line).toMatch(/^content\/grammar\/1-kasus\.json: \$\.pages\[0\]\.bodyHtml: HTML is not sanitised: /);
  });

  it("requires a catch-all exam band and Kasus parts with items", () => {
    const files = editedFixture((c) => {
      c["exams/bands.json"].bands.pop();
    });
    expect(report(files)).toEqual([
      "content/exams/bands.json: $.bands[0]: the last band must catch every result (minScore 0, no minArea)",
    ]);
  });

  it("names the failing branch of the exam union", () => {
    const files = editedFixture((c) => {
      c["exams/b2.json"].kind = "quiz";
    });
    expect(report(files)[0]).toMatch(/^content\/exams\/b2\.json: \$\.kind: Invalid discriminator value/);
  });
});

describe("checkGaps", () => {
  it("accepts gaps with options and text without gaps", () => {
    expect(checkGaps("Ich bin [der|die|das] Meinung.")).toBeNull();
    expect(checkGaps("Das stimmt.")).toBeNull();
  });
  it("rejects broken gaps", () => {
    expect(checkGaps("Ich bin [der Meinung.")).toBe("unbalanced [ ] in gap");
    expect(checkGaps("Ich bin [der] Meinung.")).toMatch(/needs at least two non-empty options/);
    expect(checkGaps("Ich bin [der||das] Meinung.")).toMatch(/needs at least two/);
    expect(checkGaps("a [b|[c|d]] e")).toBe("unbalanced [ ] in gap");
  });
});
