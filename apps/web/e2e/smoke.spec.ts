// Smoke test for every feature route: the shell links it, it renders with an h1, exactly one navigation link marks
// it as the current page, it passes axe in light and dark, fits 360 px and makes no request beyond the app's own
// origin (and the daily reading sources, mocked). New feature routes are covered once they are in the nav (see FEATURE_PATHS).

import { expect, test } from "@playwright/test";
import { isDailySource, mockDailySources } from "./fixtures/daily-sources.js";
import {
  FEATURE_PATHS,
  PROFILE_PATHS,
  emulateScheme,
  expectNoHorizontalScroll,
  expectNoSeriousA11yViolations,
  mainNav,
  navLinkHrefs,
  recordExternalRequests,
} from "./helpers.js";

test("the shell links every placeholder route", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.locator("main h1")).toBeVisible();
  const fromStart = new Set(await navLinkHrefs(page));
  if (testInfo.project.name === "desktop") {
    // The rail lists every section page; the Profil menu the rest.
    expect([...fromStart].sort()).toEqual([...FEATURE_PATHS].sort());
  }
  // On phones a section's pages appear in its sub-navigation once the tab is open.
  const all = new Set(fromStart);
  for (const href of await mainNav(page)
    .getByRole("link")
    .evaluateAll((l) => l.map((a) => a.getAttribute("href")))) {
    await page.goto(href ?? "/");
    // Lazy routes render after the load event; read the sub-navigation once the page is there.
    await expect(page.locator("main h1")).toBeVisible();
    for (const h of await navLinkHrefs(page)) all.add(h);
  }
  expect([...all].sort()).toEqual([...FEATURE_PATHS].sort());
});

for (const scheme of ["light", "dark"] as const) {
  test(`every feature route renders and passes axe (${scheme})`, async ({ page, baseURL }) => {
    await emulateScheme(page, scheme);
    const origin = new URL(baseURL ?? "").origin;
    // Lesen fetches the day's texts from its sources (allowed, CLAUDE.md §2), mocked here.
    await mockDailySources(page);
    const external = recordExternalRequests(page, (url) => url.origin === origin || isDailySource(url));

    for (const href of FEATURE_PATHS) {
      await test.step(href, async () => {
        await page.goto(href);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        // Exactly one link in all navigation landmarks names the current page (strict locator).
        await expect(page.locator('nav a[aria-current="page"]')).toHaveAttribute("href", href);
        if ((PROFILE_PATHS as readonly string[]).includes(href)) {
          await expect(page.getByRole("button", { name: "Profil" })).toHaveAttribute("aria-current", "true");
        }
        await expectNoSeriousA11yViolations(page);
        await expectNoHorizontalScroll(page);
      });
    }
    expect(external).toEqual([]);
  });
}

test("navigating through the nav changes the route without a reload", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    (window as unknown as { __noReload: boolean }).__noReload = true;
  });
  await mainNav(page).getByRole("link", { name: "Kurs" }).click();
  await expect(page).toHaveURL(/\/kurs$/);
  await expect(page.getByRole("heading", { level: 1, name: "Kurs" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
});

test("unknown paths show a German not-found page", async ({ page }) => {
  await page.goto("/gibt-es-nicht");
  await expect(page.getByRole("heading", { level: 1, name: "Seite nicht gefunden" })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
});
