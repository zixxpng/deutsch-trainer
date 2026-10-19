import { describe, expect, it } from "vitest";
import { compareLevels, isLevel, levelIndex, nextLevel, prevLevel } from "../src/levels.js";

describe("CEFR level helpers", () => {
  it("validates levels correctly", () => {
    expect(isLevel("A1")).toBe(true);
    expect(isLevel("B2")).toBe(true);
    expect(isLevel("C2")).toBe(true);
    expect(isLevel("D1")).toBe(false);
    expect(isLevel("")).toBe(false);
    expect(isLevel(null)).toBe(false);
  });

  it("determines correct level index", () => {
    expect(levelIndex("A1")).toBe(0);
    expect(levelIndex("C2")).toBe(5);
  });

  it("compares levels correctly", () => {
    expect(compareLevels("A1", "B1")).toBeLessThan(0);
    expect(compareLevels("B2", "B1")).toBeGreaterThan(0);
    expect(compareLevels("C1", "C1")).toBe(0);
  });

  it("advances and steps back through levels", () => {
    expect(nextLevel("A1")).toBe("A2");
    expect(nextLevel("C2")).toBeNull();

    expect(prevLevel("C2")).toBe("C1");
    expect(prevLevel("A1")).toBeNull();
  });
});
