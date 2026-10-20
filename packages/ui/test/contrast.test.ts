// @vitest-environment node
import { describe, expect, it } from "vitest";
import { contrastRatio, isHexColor, parseHex, relativeLuminance } from "../src/tokens/contrast.js";

describe("contrast math", () => {
  it("parses short and long hex", () => {
    expect(parseHex("#fff")).toEqual([255, 255, 255]);
    expect(parseHex("#16181D")).toEqual([22, 24, 29]);
    expect(isHexColor("#12345")).toBe(false);
    expect(() => parseHex("rgb(0 0 0)")).toThrow(/opaque hex/);
  });

  it("computes WCAG relative luminance", () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0);
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 10);
    expect(relativeLuminance(parseHex("#808080"))).toBeCloseTo(0.2159, 4);
  });

  it("matches known contrast ratios in either order", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 10);
    expect(contrastRatio("#fff", "#000")).toBeCloseTo(21, 10);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(contrastRatio("#595959", "#ffffff")).toBeCloseTo(7.0, 1);
    expect(contrastRatio("#abcdef", "#abcdef")).toBe(1);
  });
});
