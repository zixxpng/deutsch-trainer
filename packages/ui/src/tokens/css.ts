// Minimal reader for the custom properties in tokens.css, used by the token tests and the contrast report.
// Not a general CSS parser: it knows comments, nested blocks and declarations, which is all tokens.css uses
// (no braces or semicolons inside strings).

export interface CssBlock {
  prelude: string;
  body: string;
}

const normalise = (s: string) => s.replace(/\s+/g, " ").trim();

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** The blocks directly inside `css` (not nested ones), with their prelude ("@media (…)", ":root", …). */
export function topLevelBlocks(css: string): CssBlock[] {
  const src = stripComments(css);
  const out: CssBlock[] = [];
  let depth = 0;
  let preludeStart = 0;
  let bodyStart = 0;
  let prelude = "";
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") {
      if (depth === 0) {
        prelude = normalise(src.slice(preludeStart, i));
        bodyStart = i + 1;
      }
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        out.push({ prelude, body: src.slice(bodyStart, i) });
        preludeStart = i + 1;
      }
    } else if (ch === ";" && depth === 0) {
      preludeStart = i + 1;
    }
  }
  return out;
}

/** Finds a nested block by its chain of preludes, e.g. ["@layer theme", "@media (…)", ":root"]. */
export function findBlock(css: string, path: readonly string[]): CssBlock | undefined {
  const [head, ...rest] = path;
  if (head === undefined) return undefined;
  for (const block of topLevelBlocks(css)) {
    if (block.prelude !== normalise(head)) continue;
    if (rest.length === 0) return block;
    const inner = findBlock(block.body, rest);
    if (inner) return inner;
  }
  return undefined;
}

/** Declarations directly in a block body (nested blocks such as @keyframes are skipped), in source order. */
export function declarations(body: string): Map<string, string> {
  const out = new Map<string, string>();
  const add = (decl: string) => {
    const colon = decl.indexOf(":");
    if (colon < 0) return;
    out.set(decl.slice(0, colon).trim(), normalise(decl.slice(colon + 1)));
  };
  let depth = 0;
  let buf = "";
  for (const ch of stripComments(body)) {
    if (ch === "{" || ch === "}") {
      depth += ch === "{" ? 1 : -1;
      buf = "";
    } else if (depth === 0) {
      if (ch === ";") {
        add(buf);
        buf = "";
      } else {
        buf += ch;
      }
    }
  }
  add(buf);
  return out;
}

/** Follows `var(--other)` aliases inside one token map. */
export function resolveToken(tokens: ReadonlyMap<string, string>, name: string, seen: string[] = []): string {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`Unknown token ${name}`);
  const alias = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  if (!alias) return value;
  if (seen.includes(alias)) throw new Error(`Token alias cycle: ${[...seen, name, alias].join(" -> ")}`);
  return resolveToken(tokens, alias, [...seen, name]);
}

export interface TokenSheet {
  /** Everything declared in `@theme static` (the light defaults and all non-colour tokens). */
  theme: Map<string, string>;
  /** Dark overrides that follow the system setting. */
  darkSystem: Map<string, string>;
  /** Dark overrides for <html data-theme="dark">. */
  darkExplicit: Map<string, string>;
  /** Reduced-motion overrides from the system setting and from <html data-motion="reduce">. */
  motionSystem: Map<string, string>;
  motionExplicit: Map<string, string>;
  /** High-contrast palettes (comfort setting, <html data-contrast="high">): light, dark by system, dark by choice. */
  highLight: Map<string, string>;
  highDarkSystem: Map<string, string>;
  highDarkExplicit: Map<string, string>;
}

/** The four palettes: light and dark, each in standard and high contrast. */
export type PaletteName = "light" | "dark" | "light-high" | "dark-high";
export const PALETTES: readonly PaletteName[] = ["light", "dark", "light-high", "dark-high"];

export function readTokenSheet(css: string): TokenSheet {
  const block = (path: string[]) => {
    const found = findBlock(css, path);
    if (!found) throw new Error(`tokens.css has no block ${path.join(" > ")}`);
    return declarations(found.body);
  };
  return {
    theme: block(["@layer theme", "@theme static"]),
    darkSystem: block(["@layer theme", "@media (prefers-color-scheme: dark)", ':root:not([data-theme="light"])']),
    darkExplicit: block(["@layer theme", ':root[data-theme="dark"]']),
    motionSystem: block(["@layer theme", "@media (prefers-reduced-motion: reduce)", ":root"]),
    motionExplicit: block(["@layer theme", ':root[data-motion="reduce"]']),
    highLight: block(["@layer theme", ':root[data-contrast="high"]']),
    highDarkSystem: block([
      "@layer theme",
      "@media (prefers-color-scheme: dark)",
      ':root[data-contrast="high"]:not([data-theme="light"])',
    ]),
    highDarkExplicit: block(["@layer theme", ':root[data-contrast="high"][data-theme="dark"]']),
  };
}

/**
 * Colour tokens (without the `--color-` prefix) for one palette, aliases resolved. The layers stack as the cascade
 * does: defaults, then dark, then high contrast (light), then high contrast (dark), each more specific.
 */
export function palette(sheet: TokenSheet, theme: PaletteName): Map<string, string> {
  const dark = theme === "dark" || theme === "dark-high";
  const high = theme === "light-high" || theme === "dark-high";
  const merged = new Map(sheet.theme);
  const layers = [dark && sheet.darkExplicit, high && sheet.highLight, dark && high && sheet.highDarkExplicit];
  for (const layer of layers) if (layer) for (const [k, v] of layer) merged.set(k, v);
  const out = new Map<string, string>();
  for (const name of merged.keys()) {
    if (name.startsWith("--color-")) out.set(name.slice("--color-".length), resolveToken(merged, name));
  }
  return out;
}
