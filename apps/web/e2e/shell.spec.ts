// WS-01 shell (task 1.3): reach every feature in at most two taps, drive the whole shell with the keyboard,
// back and scroll restoration, session mode, global search, the Profil menu and the insets the tab bar reserves.

import { type Locator, type Page, expect, test } from "@playwright/test";
import {
  FEATURE_PATHS,
  emulateScheme,
  expectNoHorizontalScroll,
  expectNoSeriousA11yViolations,
  mainNav,
} from "./helpers.js";

const isPhone = (name: string) => name === "phone";
const press = (locator: Locator, phone: boolean) => (phone ? locator.tap() : locator.click());
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const profileButton = (page: Page) => page.getByRole("button", { name: "Profil" });

async function cssVar(page: Page, name: string): Promise<string> {
  return page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
}

test("every feature is reachable in at most two taps from Heute", async ({ page }, testInfo) => {
  const phone = isPhone(testInfo.project.name);
  for (const target of FEATURE_PATHS) {
    await test.step(target, async () => {
      await page.goto("/");
      await h1(page).waitFor();
      let taps = 0;
      const direct = mainNav(page).locator(`a[href="${target}"]`).first();
      if (await direct.isVisible()) {
        await press(direct, phone);
        taps = 1;
      }
      if (taps === 0) {
        // Second level: a section's sub-navigation (phones) …
        const tabs = await mainNav(page).getByRole("link").all();
        for (const tab of tabs) {
          if (taps > 0) break;
          await page.goto("/");
          await h1(page).waitFor();
          await press(mainNav(page).getByRole("link", { name: (await tab.textContent()) ?? "" }), phone);
          const sub = page.locator(`nav[data-app-subnav] a[href="${target}"]`);
          if (await sub.isVisible()) {
            await press(sub, phone);
            taps = 2;
          }
        }
      }
      if (taps === 0) {
        // … or the Profil menu.
        await page.goto("/");
        await press(profileButton(page), phone);
        await press(page.getByRole("navigation", { name: "Profil" }).locator(`a[href="${target}"]`), phone);
        taps = 2;
      }
      await expect(page).toHaveURL(new RegExp(`${target === "/" ? "/" : target}$`));
      await expect(h1(page)).toBeVisible();
      expect(taps).toBeGreaterThan(0);
      expect(taps).toBeLessThanOrEqual(2);
    });
  }
});

test("keyboard only: skip link, rail, focus on the new heading, search and the Profil menu", async ({
  page,
}, testInfo) => {
  test.skip(isPhone(testInfo.project.name), "the desktop rail; the phone keyboard path is the next test");
  await page.goto("/");
  await h1(page).waitFor();

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Zum Inhalt springen" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  // Tab from the top of the page through the rail to Karteikarten.
  await page.reload();
  await h1(page).waitFor();
  const target = mainNav(page).getByRole("link", { name: "Karteikarten" });
  for (let i = 0; i < 20 && !(await target.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/karteikarten$/);
  await expect(h1(page)).toHaveText("Karteikarten");
  await expect(h1(page)).toBeFocused();
  await expect(page).toHaveTitle("Karteikarten – Deutsch-Trainer");

  // Global search with the shortcut.
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Suche" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("searchbox", { name: "Suchbegriff" })).toBeFocused();
  await page.keyboard.type("hoeren");
  await expect(dialog.getByRole("option", { name: /Hören/ })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/hoeren$/);
  await expect(dialog).toBeHidden();
  await expect(h1(page)).toBeFocused();

  // The Profil menu sits just before the page content: Shift+Tab from the heading.
  await page.keyboard.press("Shift+Tab");
  await expect(profileButton(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(profileButton(page)).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Feedback" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/feedback$/);
  await expect(h1(page)).toBeFocused();
  await expect(profileButton(page)).toHaveAttribute("aria-expanded", "false");
  await expect(profileButton(page)).toHaveAttribute("aria-current", "true");
});

test("keyboard only on a phone: tab bar and section sub-navigation", async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo.project.name), "phone layout");
  await page.goto("/");
  await h1(page).waitFor();
  const medien = mainNav(page).getByRole("link", { name: "Medien" });
  for (let i = 0; i < 20 && !(await medien.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/lesen$/);
  await expect(h1(page)).toBeFocused();
  // The sub-navigation comes before the content: Shift+Tab reaches "Hören".
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("navigation", { name: "Medien" }).getByRole("link", { name: "Hören" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/hoeren$/);
  await expect(h1(page)).toHaveText("Hören");
  await expect(h1(page)).toBeFocused();
});

test("the platform back button returns to the previous page and its scroll position", async ({ page }) => {
  await page.goto("/dev/ui");
  await h1(page).waitFor();
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1400);
  await mainNav(page).getByRole("link", { name: "Kurs" }).click();
  await expect(h1(page)).toHaveText("Kurs");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.goBack();
  await expect(h1(page)).toHaveText("Komponenten");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1400);
  await page.goForward();
  await expect(h1(page)).toHaveText("Kurs");
});

test("training destinations stay visible and Training remains reachable from Grammatik", async ({ page }, testInfo) => {
  const phone = isPhone(testInfo.project.name);
  await page.goto("/grammatik");
  await h1(page).waitFor();
  const nav = phone ? page.getByRole("navigation", { name: "Üben" }) : mainNav(page);
  for (const href of ["/ueben", "/karteikarten", "/pruefung", "/grammatik"]) {
    const link = nav.locator(`a[href="${href}"]`);
    await expect(link).toHaveCount(1);
    if (phone) await expect(link).toBeInViewport({ ratio: 1 });
  }
  const training = nav.getByRole("link", { name: phone ? "Training" : "Üben", exact: true });
  await press(training, phone);
  await expect(page).toHaveURL(/\/ueben$/);
  await expect(training).toHaveAttribute("aria-current", "page");
});

test("tabs keep their place: Medien returns to Hören", async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo.project.name), "phone tab bar");
  await page.goto("/");
  await mainNav(page).getByRole("link", { name: "Medien" }).tap();
  await page.getByRole("navigation", { name: "Medien" }).getByRole("link", { name: "Hören" }).tap();
  await expect(page).toHaveURL(/\/hoeren$/);
  await mainNav(page).getByRole("link", { name: "Kurs" }).tap();
  await mainNav(page).getByRole("link", { name: "Medien" }).tap();
  await expect(page).toHaveURL(/\/hoeren$/);
  await expect(mainNav(page).getByRole("link", { name: "Medien" })).toHaveAttribute("aria-current", "true");
});

test("session screens hide the chrome; Beenden goes back, or to the fallback after a deep link", async ({ page }) => {
  await page.goto("/dev/ui");
  await h1(page).waitFor();
  await page.getByRole("link", { name: "Als ganze Seite öffnen" }).click();
  await expect(page).toHaveURL(/\/dev\/session$/);
  await expect(h1(page)).toHaveText("Konjunktiv II");
  await expect(h1(page)).toBeFocused();
  await expect(mainNav(page)).toHaveCount(0);
  await expect(page.locator("[data-app-tabbar], [data-app-rail], [data-app-header]")).toHaveCount(0);
  expect(await cssVar(page, "--app-bottom-inset")).toBe("0px");
  await expect(page.getByRole("progressbar", { name: "Fortschritt" })).toHaveAttribute("aria-valuetext", "3 von 10");
  await expectNoSeriousA11yViolations(page);
  await expectNoHorizontalScroll(page);

  await page.getByRole("button", { name: "Beenden" }).click();
  await expect(page).toHaveURL(/\/dev\/ui$/);
  await expect(mainNav(page)).toHaveCount(1);

  await page.goto("/dev/session");
  await page.getByRole("button", { name: "Beenden" }).click();
  await expect(page).toHaveURL(/\/ueben$/);
});

test("the tab bar reserves its height; the rail does not need to", async ({ page }, testInfo) => {
  await page.goto("/kurs");
  await h1(page).waitFor();
  if (isPhone(testInfo.project.name)) {
    await expect(page.locator("[data-app-tabbar]")).toBeVisible();
    // The floating dock: 64 px pill plus its 12 px gap above the bottom edge.
    expect(await cssVar(page, "--app-bottom-inset")).toBe("4.75rem");
    const bar = await page.locator("[data-app-tabbar]").boundingBox();
    expect(bar?.height).toBeGreaterThanOrEqual(76);
    const padding = await page
      .getByRole("main")
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).paddingBottom));
    expect(padding).toBeGreaterThanOrEqual(76);
    // Every tab is a 44 px target at least.
    for (const link of await mainNav(page).getByRole("link").all()) {
      const box = await link.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
  } else {
    await expect(page.locator("[data-app-rail]")).toBeVisible();
    await expect(page.locator("[data-app-tabbar]")).toHaveCount(0);
    expect(await cssVar(page, "--app-bottom-inset")).toBe("0px");
  }
});

for (const scheme of ["light", "dark"] as const) {
  test(`search and Profil menu: German empty state, axe clean (${scheme})`, async ({ page }, testInfo) => {
    const phone = isPhone(testInfo.project.name);
    await emulateScheme(page, scheme);
    await page.goto("/");
    await h1(page).waitFor();

    const trigger = page.getByRole("button", { name: "Suchen" });
    await press(trigger, phone);
    const dialog = page.getByRole("dialog", { name: "Suche" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Tippe ein Wort/)).toBeVisible();
    await dialog.getByRole("searchbox").fill("xyzq");
    await expect(dialog.getByText("Keine Treffer für „xyzq“.")).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    await dialog.getByRole("searchbox").fill("karten");
    await expect(dialog.getByRole("option", { name: /Karteikarten/ })).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    await expectNoHorizontalScroll(page);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await press(profileButton(page), phone);
    const menu = page.getByRole("navigation", { name: "Profil" });
    await expect(menu.getByRole("link")).toHaveCount(3);
    await expectNoSeriousA11yViolations(page);
    await expectNoHorizontalScroll(page);
    await press(menu.getByRole("link", { name: "Einstieg" }), phone);
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(menu).toBeHidden();
  });
}

test("a search result opens its page", async ({ page }, testInfo) => {
  const phone = isPhone(testInfo.project.name);
  await page.goto("/kurs");
  await h1(page).waitFor();
  await press(page.getByRole("button", { name: "Suchen" }), phone);
  await page.getByRole("searchbox", { name: "Suchbegriff" }).fill("Prüfung");
  await press(page.getByRole("option", { name: /^Prüfung/ }), phone);
  await expect(page).toHaveURL(/\/pruefung$/);
  await expect(h1(page)).toBeFocused();
});
