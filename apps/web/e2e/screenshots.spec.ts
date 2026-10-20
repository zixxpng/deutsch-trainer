// Review screenshots for pull requests (CLAUDE.md section 10): every nav route at 390 and 1280 px, light and dark.
// CI uploads apps/web/screenshots as the "screenshots" artifact.

import { resolve } from "node:path";
import { test } from "@playwright/test";

const outDir = resolve(import.meta.dirname, "../screenshots");
const sizes = [
  { name: "390", width: 390, height: 844 },
  { name: "1280", width: 1280, height: 800 },
];

test("capture review screenshots", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "captured once; sizes are set per shot");
  await page.goto("/");
  const navHrefs = await page
    .getByRole("navigation", { name: "Hauptnavigation" })
    .getByRole("link")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  // The WS-01 component gallery is not in the nav but is part of every UI review.
  const hrefs = [...navHrefs, "/dev/ui"];

  for (const size of sizes) {
    await page.setViewportSize({ width: size.width, height: size.height });
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const href of hrefs) {
        await page.goto(href);
        await page.getByRole("heading", { level: 1 }).waitFor();
        const name = href === "/" ? "heute" : href.slice(1).replaceAll("/", "-");
        // Full-page captures keep the original viewport, which pins bottom-sticky bars (the exercise
        // action bar) over content further down; grow the viewport to the page so they sit in place.
        const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width: size.width, height: Math.max(size.height, pageHeight) });
        await page.screenshot({ path: `${outDir}/${name}-${size.name}-${scheme}.png`, fullPage: true });
        await page.setViewportSize({ width: size.width, height: size.height });
      }
    }
  }
});
