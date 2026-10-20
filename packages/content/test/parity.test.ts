// Acceptance for task 2.3: the port produces exactly what the legacy generators produce, and the committed parity
// report is the one the harness generates.

import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRng } from "@dt/core";
import { describe, expect, it } from "vitest";
import { createGenerators } from "../src/generators/b2c1/registry.js";
import { loadLegacyRuntime } from "../src/parity/legacy-runtime.js";
import { canonical, loadPortInput, runParity } from "../src/parity/parity.js";
import { renderParityReport } from "../src/parity/report.js";

const repo = resolve(import.meta.dirname, "../../..");
const result = runParity(repo);

describe("parity with the legacy generators", () => {
  it("covers all 77 legacy topics, 500 items each for the topics with generators", () => {
    expect(result.topics).toHaveLength(77);
    const withGenerators = result.topics.filter((t) => !t.special);
    expect(withGenerators).toHaveLength(75);
    for (const t of withGenerators) expect(t.items, t.topicId).toBe(500);
    expect(result.topics.filter((t) => t.special).map((t) => t.topicId)).toEqual(["kasus", "pron"]);
  });

  it("finds no difference in items, modes, banks, decks, Kasus phrases or data", () => {
    expect(result.differences).toEqual([]);
    for (const t of result.topics) {
      expect(t.identical, t.topicId).toBe(t.items);
      expect(t.schemaValid, t.topicId).toBe(t.items);
      expect(t.streamAligned, t.topicId).toBe(true);
      expect(t.idsMatch, t.topicId).toBe(true);
      if (t.modesIdentical !== null) expect(t.modesIdentical, t.topicId).toBe(t.items);
    }
  });

  it("rebuilds every row of all 36 banks identically", () => {
    expect(result.banks).toHaveLength(36);
    for (const b of result.banks) {
      expect(b.rows, b.id).toBe(b.legacyRows);
      expect(b.identical, b.id).toBe(b.rows);
    }
  });

  it("matches the Kasus engine under every settings variant and both decks", () => {
    for (const k of result.kasus) expect([k.name, k.identical, k.schemaValid]).toEqual([k.name, k.items, k.items]);
    for (const d of result.decks) expect([d.name, d.identical]).toEqual([d.name, d.items]);
    expect(result.data.every((d) => d.identical)).toBe(true);
  });

  it("matches the committed parity report", () => {
    const committed = readFileSync(join(repo, "packages/content/parity-report.md"), "utf8");
    expect(renderParityReport(result)).toBe(committed);
  });

  it("detects a port that draws from a different stream (negative control)", () => {
    const rt = loadLegacyRuntime(join(repo, "legacy"));
    const { topics, vocabulary } = loadPortInput(repo);
    const legacyRng = createRng("a");
    rt.setRandom(() => legacyRng.next());
    rt.resetDecks();
    const port = createRng("b");
    const set = createGenerators({ topics, vocabulary });
    let same = 0;
    for (let i = 0; i < 50; i++) {
      const legacy = rt.drawTopic("konj2");
      const raw = set.raw(port.pick(set.drawList("konj2")), port);
      if (canonical(legacy) === canonical(JSON.parse(JSON.stringify(raw)))) same++;
    }
    expect(same).toBeLessThan(10);
  });
});
