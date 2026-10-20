import { describe, expect, it } from "vitest";
import { examBand, examPassed } from "../src/exam.js";

const bands = [
  { minScore: 95, minArea: 85, title: "Meisterhaft", text: "" },
  { minScore: 85, minArea: 70, title: "Sicher", text: "" },
  { minScore: 70, title: "Fast da", text: "" },
  { minScore: 0, title: "Aufbauphase", text: "" },
];

describe("examBand", () => {
  it("takes the first band whose score and area thresholds are met", () => {
    expect(examBand(bands, 100, 100).title).toBe("Meisterhaft");
    expect(examBand(bands, 100, 84).title).toBe("Sicher");
    expect(examBand(bands, 90, 60).title).toBe("Fast da");
    expect(examBand(bands, 10, 100).title).toBe("Aufbauphase");
  });
  it("falls back to the last band and needs at least one band", () => {
    expect(examBand([{ minScore: 50, title: "Nur", text: "" }], 10, 10).title).toBe("Nur");
    expect(() => examBand([], 10, 10)).toThrow("no exam bands");
  });
});

describe("examPassed", () => {
  it("needs both the score and the weakest area", () => {
    const pass = { minScore: 80, minArea: 70 };
    expect(examPassed(pass, 80, 70)).toBe(true);
    expect(examPassed(pass, 79, 100)).toBe(false);
    expect(examPassed(pass, 100, 69)).toBe(false);
  });
});
