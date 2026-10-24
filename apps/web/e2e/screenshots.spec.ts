// Review screenshots for pull requests (CLAUDE.md section 10): every feature route, the gallery and a session screen
// at 390 and 1280 px, light and dark; plus the shell itself (tab bar, sub-navigation, rail, search, Profil menu) at
// 360, 390, 768, 1024 and 1440 px in the light theme (WS-01 task 1.5).
// CI uploads apps/web/screenshots as the "screenshots" artifact.

import { resolve } from "node:path";
import { type Page, test } from "@playwright/test";
import { mockDailySources } from "./fixtures/daily-sources.js";
import { FEATURE_PATHS, emulateScheme } from "./helpers.js";

const outDir = resolve(import.meta.dirname, "../screenshots");
const sizes = [
  { name: "390", width: 390, height: 844 },
  { name: "1280", width: 1280, height: 800 },
];
const shellSizes = [
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

const fileName = (href: string) => (href === "/" ? "heute" : href.slice(1).replaceAll("/", "-"));

async function fullPage(page: Page, path: string, width: number, height: number) {
  // Full-page captures keep the original viewport, which pins bottom-sticky bars (the exercise
  // action bar, the tab bar) over content further down; grow the viewport to the page so they sit in place.
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width, height: Math.max(height, pageHeight) });
  await page.screenshot({ path, fullPage: true, animations: "disabled" });
  await page.setViewportSize({ width, height });
}

test("capture review screenshots", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "captured once; sizes are set per shot");
  // Dozens of full-page captures; slow when the whole suite runs in parallel.
  test.setTimeout(120_000);
  // The WS-01 gallery and session screen are not in the nav but are part of every UI review.
  const hrefs = [...FEATURE_PATHS, "/lesen/klexikon-bahnhof", "/dev/ui", "/dev/session"];
  await mockDailySources(page);

  for (const size of sizes) {
    await page.setViewportSize({ width: size.width, height: size.height });
    for (const scheme of ["light", "dark"] as const) {
      await emulateScheme(page, scheme);
      for (const href of hrefs) {
        await page.goto(href);
        await page.getByRole("heading", { level: 1 }).waitFor();
        await fullPage(page, `${outDir}/${fileName(href)}-${size.name}-${scheme}.png`, size.width, size.height);
      }
    }
  }
});

test("capture shell screenshots at five widths", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "captured once; sizes are set per shot");
  await page.emulateMedia({ colorScheme: "light" });
  for (const { width, height } of shellSizes) {
    await page.setViewportSize({ width, height });
    for (const href of ["/", "/ueben", "/hoeren"]) {
      await page.goto(href);
      await page.getByRole("heading", { level: 1 }).waitFor();
      await page.screenshot({ path: `${outDir}/shell-${fileName(href)}-${width}.png`, animations: "disabled" });
    }

    await page.goto("/kurs");
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.getByRole("button", { name: "Suchen" }).click();
    await page.getByRole("searchbox", { name: "Suchbegriff" }).fill("kart");
    await page.getByRole("option").first().waitFor();
    await page.screenshot({ path: `${outDir}/shell-search-${width}.png`, animations: "disabled" });
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Profil" }).click();
    await page.getByRole("navigation", { name: "Profil" }).waitFor();
    await page.screenshot({ path: `${outDir}/shell-profil-${width}.png`, animations: "disabled" });
  }
});

test("capture comfort settings screenshots", async ({ browser, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "captured once; sizes are set per shot");
  test.setTimeout(120_000);
  const variants: { name: string; prefs: Record<string, string> }[] = [
    { name: "standard", prefs: {} },
    { name: "high-contrast", prefs: { contrast: "high" } },
    { name: "xl-wide", prefs: { fontSize: "xl", spacing: "wide" } },
  ];
  for (const size of [{ name: "360", width: 360, height: 780 }, ...sizes]) {
    for (const scheme of ["light", "dark"] as const) {
      for (const v of variants) {
        // A fresh context per variant: the device settings table would otherwise carry the previous variant.
        const context = await browser.newContext({
          ...(baseURL ? { baseURL } : {}),
          serviceWorkers: "block",
          viewport: { width: size.width, height: size.height },
        });
        await context.addInitScript((prefs) => localStorage.setItem("dt-comfort", prefs), JSON.stringify(v.prefs));
        const page = await context.newPage();
        await emulateScheme(page, scheme);
        await page.goto("/dev/comfort");
        await page.getByRole("heading", { level: 1 }).waitFor();
        await fullPage(page, `${outDir}/comfort-${v.name}-${size.name}-${scheme}.png`, size.width, size.height);
        await context.close();
      }
    }
  }
});
