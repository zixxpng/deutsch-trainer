// @vitest-environment node
import { describe, expect, it } from "vitest";
import { declarations, findBlock, resolveToken, topLevelBlocks } from "../src/tokens/css.js";

const sample = `
/* comment with { braces } */
@import "x.css";
@layer theme {
  @theme static {
    --a: #fff;
    --b: var(--a);
    @keyframes k { from { opacity: 0; } }
    --font: "A B", serif;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) { --a: #000; }
  }
  :root[data-theme="dark"] { --a: #000 }
}
`;

describe("token sheet reader", () => {
  it("lists top-level blocks after statements and comments", () => {
    expect(topLevelBlocks(sample).map((b) => b.prelude)).toEqual(["@layer theme"]);
  });

  it("finds nested blocks by prelude path", () => {
    const dark = findBlock(sample, [
      "@layer theme",
      "@media (prefers-color-scheme: dark)",
      ':root:not([data-theme="light"])',
    ]);
    expect(dark && declarations(dark.body).get("--a")).toBe("#000");
    expect(findBlock(sample, ["@layer theme", ":root"])).toBeUndefined();
  });

  it("reads declarations without nested blocks, last semicolon optional", () => {
    const theme = findBlock(sample, ["@layer theme", "@theme static"]);
    expect([...declarations(theme?.body ?? "")]).toEqual([
      ["--a", "#fff"],
      ["--b", "var(--a)"],
      ["--font", '"A B", serif'],
    ]);
    const explicit = findBlock(sample, ["@layer theme", ':root[data-theme="dark"]']);
    expect(declarations(explicit?.body ?? "").get("--a")).toBe("#000");
  });

  it("resolves aliases and rejects cycles", () => {
    const map = new Map([
      ["--a", "#fff"],
      ["--b", "var(--a)"],
      ["--c", "var(--d)"],
      ["--d", "var(--c)"],
    ]);
    expect(resolveToken(map, "--b")).toBe("#fff");
    expect(() => resolveToken(map, "--c")).toThrow(/cycle/);
    expect(() => resolveToken(map, "--x")).toThrow(/Unknown/);
  });
});
