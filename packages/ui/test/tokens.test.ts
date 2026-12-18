// @vitest-environment node
// Guards the design tokens: a token change that breaks contrast, the dark palette or the motion range fails CI.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isHexColor, parseHex, relativeLuminance } from "../src/tokens/contrast.js";
import { PALETTES, type TokenSheet, palette, readTokenSheet } from "../src/tokens/css.js";
import { COLOR_TOKENS } from "../src/tokens/names.js";
import { checkDistinct, checkPairs, contrastReport } from "../src/tokens/report.js";

const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
const sheet = readTokenSheet(css);
const THEMES = PALETTES;
/** Overlay colours with alpha; they are never a text or control colour, so they have no contrast pair. */
const TRANSLUCENT = new Set(["scrim", "shadow"]);

function get(map: ReadonlyMap<string, string>, key: string): string {
  const value = map.get(key);
  if (value === undefined) throw new Error(`missing ${key}`);
  return value;
}

const isAlias = (value: string) => value.startsWith("var(");

describe("colour tokens", () => {
  it("declares both dark blocks identically (system setting and data-theme)", () => {
    expect([...sheet.darkSystem]).toEqual([...sheet.darkExplicit]);
  });

  it("gives every colour token a dark value and has no dark-only tokens", () => {
    const light = [...sheet.theme]
      .filter(([k, v]) => k.startsWith("--color-") && !isAlias(v))
      .map(([k]) => k)
      .sort();
    const dark = [...sheet.darkExplicit.keys()].filter((k) => k.startsWith("--color-")).sort();
    expect(dark).toEqual(light);
  });

  for (const theme of THEMES) {
    it(`uses opaque hex colours except for overlays (${theme})`, () => {
      const notHex = [...palette(sheet, theme)]
        .filter(([name, value]) => !TRANSLUCENT.has(name) && !isHexColor(value))
        .map(([name, value]) => `${name}: ${value}`);
      expect(notHex).toEqual([]);
    });

    it(`meets WCAG 2.2 AA for every allowed text and control pair (${theme})`, () => {
      const results = checkPairs(sheet, theme);
      expect(results.length).toBeGreaterThan(50);
      const failures = results
        .filter((r) => !r.pass)
        .map((r) => `${r.fg} (${r.fgValue}) on ${r.bg} (${r.bgValue}): ${r.ratio.toFixed(2)} < ${r.min}`);
      expect(failures).toEqual([]);
    });
  }

  for (const theme of THEMES) {
    it(`keeps section hues apart from feedback, the highlighter and the article colours (${theme})`, () => {
      const results = checkDistinct(sheet, theme);
      expect(results.length).toBeGreaterThan(20);
      const failures = results
        .filter((r) => !r.pass)
        .map((r) => `${r.a} vs ${r.b}: ${r.distance.toFixed(3)} < ${r.min}`);
      expect(failures).toEqual([]);
    });
  }

  it("declares both high-contrast dark blocks identically (system setting and data-theme)", () => {
    expect([...sheet.highDarkSystem]).toEqual([...sheet.highDarkExplicit]);
  });

  it("gives every colour token a value in both high-contrast blocks, so light never leaks into dark", () => {
    const colours = [...sheet.theme]
      .filter(([k, v]) => k.startsWith("--color-") && !isAlias(v))
      .map(([k]) => k)
      .sort();
    expect([...sheet.highLight.keys()].sort()).toEqual(colours);
    expect([...sheet.highDarkExplicit.keys()].sort()).toEqual(colours);
  });

  for (const [high, standard] of [
    ["light-high", "light"],
    ["dark-high", "dark"],
  ] as const) {
    it(`raises contrast in high-contrast mode: 7:1 text, 4.5:1 non-text, never below standard (${high})`, () => {
      const base = checkPairs(sheet, standard);
      const failures = checkPairs(sheet, high).flatMap((r, i) => {
        const strict = r.min === 4.5 ? 7 : 4.5;
        const before = base[i]?.ratio ?? 0;
        const out: string[] = [];
        if (r.ratio < strict) out.push(`${r.fg} on ${r.bg}: ${r.ratio.toFixed(2)} < ${strict}`);
        if (r.ratio + 0.005 < before)
          out.push(`${r.fg} on ${r.bg}: ${r.ratio.toFixed(2)} < standard ${before.toFixed(2)}`);
        return out;
      });
      expect(failures).toEqual([]);
    });
  }

  it("fails the check when a token loses contrast", () => {
    const broken: TokenSheet = readTokenSheet(css.replace(/--color-ink-2: #[0-9a-f]{6};/, "--color-ink-2: #a0a0a0;"));
    const failures = checkPairs(broken, "light").filter((r) => !r.pass);
    expect(failures.map((r) => `${r.fg} on ${r.bg}`)).toContain("ink-2 on surface");
  });

  for (const theme of ["dark", "dark-high"] as const) {
    it(`keeps the dark theme a soft slate, never black (${theme})`, () => {
      const dark = palette(sheet, theme);
      const black = [...dark].filter(([, v]) => isHexColor(v) && parseHex(v).every((c) => c === 0));
      expect(black).toEqual([]);
      const bg = relativeLuminance(parseHex(get(dark, "bg")));
      expect(bg).toBeGreaterThan(0.01);
      expect(bg).toBeLessThan(0.05);
    });
  }

  it("lists every colour token (except deprecated aliases) in COLOR_TOKENS for the gallery", () => {
    const own = [...sheet.theme]
      .filter(([k, v]) => k.startsWith("--color-") && !isAlias(v))
      .map(([k]) => k.slice("--color-".length));
    expect([...COLOR_TOKENS]).toEqual(own);
  });

  it("keeps the light theme on paper, not pure white", () => {
    expect(parseHex(get(palette(sheet, "light"), "bg"))).not.toEqual([255, 255, 255]);
  });

  it("matches the committed contrast report (run `pnpm --filter @dt/ui test -u` after a token change)", async () => {
    await expect(contrastReport(sheet)).toMatchFileSnapshot("../contrast-report.md");
  });
});

describe("motion tokens", () => {
  const durations = [...sheet.theme].filter(([k]) => k.startsWith("--transition-duration-"));

  it("stays between 120 and 280 ms", () => {
    expect(durations.map(([k]) => k)).toEqual([
      "--transition-duration-fast",
      "--transition-duration-base",
      "--transition-duration-slow",
    ]);
    for (const [name, value] of durations) {
      const ms = /^(\d+)ms$/.exec(value)?.[1];
      expect(ms, name).toBeDefined();
      expect(Number(ms), name).toBeGreaterThanOrEqual(120);
      expect(Number(ms), name).toBeLessThanOrEqual(280);
    }
  });

  it("drops every duration to zero for reduced motion, from the system and from data-motion", () => {
    const zeroed = Object.fromEntries(durations.map(([k]) => [k, "0ms"]));
    expect(Object.fromEntries(sheet.motionSystem)).toEqual(zeroed);
    expect(Object.fromEntries(sheet.motionExplicit)).toEqual(zeroed);
  });

  it("builds the default transition and every animation from the duration tokens", () => {
    expect(get(sheet.theme, "--default-transition-duration")).toMatch(/^var\(--transition-duration-/);
    const animations = [...sheet.theme].filter(([k]) => k.startsWith("--animate-"));
    for (const [name, value] of animations) {
      // Endless loaders (spin, pulse) run on their own clock; the safety net in base.css stops them.
      if (value.includes("infinite")) continue;
      expect(value, name).toMatch(/var\(--transition-duration-(fast|base|slow)\)/);
    }
  });
});

describe("type scale", () => {
  const order = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl"];
  const bounds = (value: string): [number, number] => {
    const fixed = /^([\d.]+)rem$/.exec(value);
    if (fixed) return [Number(fixed[1]), Number(fixed[1])];
    const fluid = /^clamp\(([\d.]+)rem, .+, ([\d.]+)rem\)$/.exec(value);
    if (!fluid) throw new Error(`type size must be rem or clamp(rem, …, rem): ${value}`);
    return [Number(fluid[1]), Number(fluid[2])];
  };

  it("grows step by step and is fluid only within rem bounds", () => {
    const sizes = order.map((step) => bounds(get(sheet.theme, `--text-${step}`)));
    sizes.forEach(([min, max], i) => {
      expect(min, order[i]).toBeLessThanOrEqual(max);
      const prev = sizes[i - 1];
      if (prev) {
        expect(min, order[i]).toBeGreaterThan(prev[0]);
        expect(max, order[i]).toBeGreaterThan(prev[1]);
      }
    });
  });

  it("never sets body text below 16 px or any text below 13 px", () => {
    expect(bounds(get(sheet.theme, "--text-base"))[0]).toBeGreaterThanOrEqual(1);
    for (const step of order)
      expect(bounds(get(sheet.theme, `--text-${step}`))[0], step).toBeGreaterThanOrEqual(0.8125);
  });

  it("gives every size a line height", () => {
    for (const step of [...order, "sentence"]) expect(sheet.theme.has(`--text-${step}--line-height`), step).toBe(true);
  });
});
