// Generates the app icons in public/icons/ from the "de" mark of the legacy app (WS-01, task 1.8).
// Colours come from the design tokens (packages/ui/src/styles/tokens.css), the letters are Literata Bold from the
// self-hosted font package. Rendered with Playwright's Chromium, offline. Run after a change to the mark or the
// tokens: pnpm --filter @dt/web icons (the PNGs are committed; builds do not run this).

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const here = dirname(fileURLToPath(import.meta.url));
const uiDir = resolve(here, "../../../packages/ui");
const outDir = resolve(here, "../public/icons");

/** Light-theme value of a colour token (the first `--color-<name>: #hex;` in tokens.css). */
export function tokenColor(css, name) {
  const match = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(css);
  if (!match) throw new Error(`token --color-${name} not found`);
  return match[1];
}

const tokens = readFileSync(resolve(uiDir, "src/styles/tokens.css"), "utf8");
const ink = tokenColor(tokens, "ink");
const onInk = tokenColor(tokens, "on-ink");
const hl = tokenColor(tokens, "hl");

const requireUi = createRequire(resolve(uiDir, "package.json"));
const fontFile = requireUi.resolve("@fontsource-variable/literata/files/literata-latin-wght-normal.woff2");
const font = readFileSync(fontFile).toString("base64");

/**
 * The mark on a 64-unit grid, as in the legacy favicon: ink tile, highlighter stroke, white serif "de" whose feet
 * sit in the stroke. `inset` shrinks the drawing for maskable icons (safe zone: the inner 80 %).
 */
function markSvg({ rounded, inset = 0, fontFamily }) {
  const s = 64 - inset * 2;
  const k = s / 64;
  const at = (v) => inset + v * k;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${rounded ? 14 : 0}" fill="${ink}"/>
  <rect x="${at(14)}" y="${at(36)}" width="${36 * k}" height="${10 * k}" fill="${hl}"/>
  <text x="32" y="${at(44)}" font-family="${fontFamily}" font-size="${34 * k}" font-weight="700" text-anchor="middle" fill="${onInk}">de</text>
</svg>`;
}

const icons = [
  { file: "icon-192.png", size: 192, rounded: true },
  { file: "icon-512.png", size: 512, rounded: true },
  // Maskable and Apple icons are full-bleed squares; the platform cuts the shape.
  { file: "icon-maskable-512.png", size: 512, rounded: false, inset: 8 },
  { file: "apple-touch-icon-180.png", size: 180, rounded: false, inset: 4 },
];

mkdirSync(outDir, { recursive: true });
// The favicon is an SVG the browser draws itself (no web fonts there), with a serif fallback like the legacy one.
writeFileSync(
  resolve(outDir, "favicon.svg"),
  `${markSvg({ rounded: true, fontFamily: "Literata, Georgia, 'Times New Roman', serif" })}\n`,
);

const browser = await chromium.launch();
const page = await browser.newPage();
for (const icon of icons) {
  await page.setViewportSize({ width: icon.size, height: icon.size });
  await page.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: "Literata Icon"; font-weight: 200 900; src: url(data:font/woff2;base64,${font}) format("woff2"); }
    html, body { margin: 0; background: transparent; }
    svg { display: block; width: ${icon.size}px; height: ${icon.size}px; }
  </style></head><body>${markSvg({ ...icon, fontFamily: "Literata Icon" })}</body></html>`);
  await page.evaluate(async () => {
    await document.fonts.load('700 34px "Literata Icon"', "de");
    await document.fonts.ready;
  });
  await page.screenshot({ path: resolve(outDir, icon.file), omitBackground: true });
}
await browser.close();
console.log(`icons written to ${outDir}`);
