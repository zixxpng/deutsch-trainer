import { ERROR_TAGS } from "@dt/core";
import type { ErrorTag } from "@dt/core";
import { describe, expect, it } from "vitest";
import { MESSAGES_EN } from "../src/i18n/en.js";
import {
  DEFAULT_SEVERITY,
  MESSAGES_DE,
  type MessageParams,
  renderHelper,
  renderMessage,
  tagInfo,
} from "../src/taxonomy.js";

const ALL = ERROR_TAGS.map((t) => t.tag);
const FULL: MessageParams = {
  suggestion: "dem",
  learner: "den",
  case: "Dativ",
  prep: "mit",
  reason: "helfen",
  noun: "Bus",
  gender: "maskulin",
  article: "der",
  prefix: "an",
  word: "weil",
};

describe("error taxonomy wiring", () => {
  it("covers every ErrorTag with a severity, German and English templates", () => {
    for (const tag of ALL) {
      expect(DEFAULT_SEVERITY[tag]).toMatch(/^(minor|major)$/);
      expect(MESSAGES_DE[tag]?.plain).toBeTruthy();
      expect(MESSAGES_EN[tag]?.plain).toBeTruthy();
      expect(Object.keys(MESSAGES_EN[tag]).sort()).toEqual(Object.keys(MESSAGES_DE[tag]).sort());
    }
    expect(Object.keys(MESSAGES_DE).sort()).toEqual([...ALL].sort());
  });

  it("only spelling, capitalisation, punctuation and register are minor", () => {
    const minor = ALL.filter((t) => DEFAULT_SEVERITY[t] === "minor").sort();
    expect(minor).toEqual(["GROSS_KLEIN", "RECHTSCHREIBUNG", "REGISTER", "ZEICHENSETZUNG"]);
  });

  it("renders every template without leftover placeholders and addresses the learner with du", () => {
    for (const tag of ALL) {
      for (const variant of Object.keys(MESSAGES_DE[tag])) {
        const de = renderMessage(tag as ErrorTag, variant, FULL);
        expect(de).not.toMatch(/[{}]/);
        expect(de).not.toMatch(/\bSie\b/);
        const en = renderHelper(tag as ErrorTag, variant, FULL, "en");
        expect(en).not.toMatch(/[{}]/);
      }
    }
  });

  it("falls back to the plain text when parameters are missing", () => {
    expect(renderMessage("PRAEPOSITION", "default", {})).toBe("Hier passt eine andere Präposition.");
    expect(renderMessage("GENUS", "default", { suggestion: "der Bus" })).toBe("Achte auf das Genus (der, die, das).");
    expect(renderMessage("KASUS.AKK_DAT", "unknown-variant", { suggestion: "dem" })).toBe(
      "Hier brauchst du einen anderen Fall: „dem“.",
    );
  });

  it("gives helper texts only for languages with translation files", () => {
    expect(renderHelper("PRAEPOSITION", "default", { suggestion: "mit" }, "en")).toBe(
      "The preposition “mit” fits here.",
    );
    expect(renderHelper("PRAEPOSITION", "default", { suggestion: "mit" }, "tr")).toBeUndefined();
    expect(renderHelper("PRAEPOSITION", "default", { suggestion: "mit" }, undefined)).toBeUndefined();
  });

  it("takes label and grammar reference from @dt/core", () => {
    expect(tagInfo("KASUS.AKK_DAT")).toMatchObject({
      label: "Akkusativ / Dativ",
      refId: "kasus-akk-dat",
      severity: "major",
    });
    expect(tagInfo("RECHTSCHREIBUNG")).toMatchObject({ severity: "minor", refId: undefined });
  });
});
