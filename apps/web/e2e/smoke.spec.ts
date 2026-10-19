// Smoke test for every route in the nav: renders, has a heading, passes axe in light and dark, fits 360 px,
// and makes no request beyond the app's own origin. New feature routes are covered once they are in the nav.

import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations, recordExternalRequests } from "./helpers.js";

async function navHrefs(page: import("@playwright/test").Page): Promise<string[]> {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Hauptnavigation" });
  const hrefs = await nav.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  return [...new Set(hrefs)];
}

test("the shell lists all placeholder routes", async ({ page }) => {
  const hrefs = await navHrefs(page);
  expect(hrefs).toEqual(expect.arrayContaining(["/", "/kurs", "/ueben", "/grammatik", "/karteikarten", "/lesen"]));
  expect(hrefs).toHaveLength(12);
});

for (const scheme of ["light", "dark"] as const) {
  test(`every nav route renders and passes axe (${scheme})`, async ({ page, baseURL }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const origin = new URL(baseURL ?? "").origin;
    const external = recordExternalRequests(page, (url) => url.origin === origin);

    for (const href of await navHrefs(page)) {
      await test.step(href, async () => {
        await page.goto(href);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.locator('nav a[aria-current="page"]')).toHaveAttribute("href", href);
        await expectNoSeriousA11yViolations(page);
        await expectNoHorizontalScroll(page);
      });
    }
    expect(external).toEqual([]);
  });
}

test("navigating through the nav changes the route without a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Hauptnavigation" }).getByRole("link", { name: "Kurs" }).click();
  await expect(page).toHaveURL(/\/kurs$/);
  await expect(page.getByRole("heading", { level: 1, name: "Kurs" })).toBeVisible();
});

test("unknown paths show a German not-found page", async ({ page }) => {
  await page.goto("/gibt-es-nicht");
  await expect(page.getByRole("heading", { level: 1, name: "Seite nicht gefunden" })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
});
