import type { LearningEvent } from "@dt/core";
import { canTelc } from "@dt/daily";
import { describe, expect, it } from "vitest";
import { countMarks, readingStats, withProgress } from "./data/marks.js";
import { bundledTexts, newUserText, titleFor } from "./data/own.js";
import { BUNDLED_TEXTS } from "./meine-texte/catalog.js";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 9, 24, 12).getTime();

function event(ts: number, itemKey: string, kind = "read"): LearningEvent {
  return {
    id: `${itemKey}-${ts}`,
    ts,
    feature: "lesen",
    skill: "lesen",
    itemKey,
    topicId: "lesen",
    level: "B2",
    mode: "choose",
    outcome: { verdict: "correct", score: 1 },
    meta: { kind },
  };
}

describe("readingStats", () => {
  it("counts days in a row ending today or yesterday", () => {
    expect(readingStats([event(NOW, "a"), event(NOW - DAY, "b"), event(NOW - 2 * DAY, "c")], NOW).streak).toBe(3);
    expect(readingStats([event(NOW - DAY, "a"), event(NOW - 2 * DAY, "b")], NOW).streak).toBe(2);
    expect(readingStats([event(NOW - 2 * DAY, "a")], NOW).streak).toBe(0);
    expect(readingStats([], NOW)).toEqual({ streak: 0, week: 0 });
  });

  it("counts each text finished this week once", () => {
    const events = [event(NOW, "a"), event(NOW - DAY, "a"), event(NOW - 2 * DAY, "b"), event(NOW, "c", "practice")];
    expect(readingStats(events, NOW).week).toBe(2);
    expect(readingStats([event(NOW - 8 * DAY, "a")], NOW).week).toBe(0);
  });
});

describe("withProgress", () => {
  it("moves the text to the front and never lowers its progress", () => {
    const list = [
      { id: "a", at: 1, progress: 0.2 },
      { id: "b", at: 2, progress: 0.8 },
    ];
    expect(withProgress(list, "b", 0.5, 10)).toEqual([
      { id: "b", at: 10, progress: 0.8 },
      { id: "a", at: 1, progress: 0.2 },
    ]);
    expect(withProgress([], "c", 1.4, 10)).toEqual([{ id: "c", at: 10, progress: 1 }]);
  });

  it("keeps twelve texts", () => {
    const list = Array.from({ length: 12 }, (_, i) => ({ id: `t${i}`, at: i, progress: 0 }));
    const next = withProgress(list, "new", 0.1, 99);
    expect(next).toHaveLength(12);
    expect(next[0]?.id).toBe("new");
    expect(next.some((r) => r.id === "t11")).toBe(false);
  });
});

describe("countMarks", () => {
  it("counts stored highlights and the file's for own texts not changed yet", () => {
    const m = { from: 0, to: 0, category: "nomen" as const };
    const own = [
      { id: "x", fileMarks: [m, m, m] },
      { id: "y", fileMarks: [m] },
    ];
    expect(countMarks({ x: [m], z: [m, m] }, own)).toBe(4);
    expect(countMarks({}, own)).toBe(4);
    expect(countMarks({ x: [], y: [] }, own)).toBe(0);
  });
});

describe("titleFor", () => {
  it("takes the first heading, else the first words", () => {
    expect(titleFor("Einleitung\n\n# Mein Urlaub\n\nText")).toBe("Mein Urlaub");
    expect(titleFor("**Heute** ist ein schöner Tag am See mit meinen Freunden und viel Sonne")).toBe(
      "Heute ist ein schöner Tag am See mit …",
    );
    expect(titleFor("  ")).toBe("Mein Text");
  });
});

describe("newUserText", () => {
  it("gives every text its own id", () => {
    const input = { title: " Über Ärger ", markdown: "Text", kind: "pasted" as const };
    const first = newUserText(input, new Set(), 5);
    expect(first).toEqual({ id: first.id, title: "Über Ärger", markdown: "Text", kind: "pasted", addedAt: 5 });
    expect(first.id).toMatch(/^text-[a-z0-9-]+$/);
    expect(newUserText(input, new Set([first.id]), 5).id).toBe(`${first.id}-2`);
    expect(newUserText(input, new Set([first.id, `${first.id}-2`]), 5).id).toBe(`${first.id}-3`);
  });
});

describe("bundled texts", () => {
  it("all parse into readable texts with highlights and stable ids", async () => {
    const texts = await bundledTexts();
    expect(texts).toHaveLength(BUNDLED_TEXTS.length);
    expect(new Set(texts.map((t) => t.article.id)).size).toBe(texts.length);
    for (const t of texts) {
      expect(t.article.wordCount, t.article.title).toBeGreaterThan(60);
      expect(t.article.license).toBe("user-owned");
      expect(t.article.text).not.toMatch(/\[cite|!\[\[|<span|<mark|​/);
    }
    expect(texts.filter((t) => t.fileMarks.length > 0).length).toBeGreaterThan(texts.length / 2);
    expect(texts.some((t) => canTelc(t.article.text ?? ""))).toBe(true);
  });
});
