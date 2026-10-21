// WS-01 component gallery at /dev/ui: renders every component, passes axe in light and dark (also with dialogs
// and sheets open), fits 360 px, stays out of the main navigation and talks to nobody but its own origin.

import { type Page, expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations, recordExternalRequests } from "./helpers.js";

const PATH = "/dev/ui";

async function openGallery(page: Page) {
  await page.goto(PATH);
  await expect(page.getByRole("heading", { level: 1, name: "Komponenten" })).toBeVisible();
}

test("the gallery is not linked from the main navigation", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page
    .getByRole("navigation", { name: "Hauptnavigation" })
    .getByRole("link")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(hrefs).not.toContain(PATH);
});

for (const scheme of ["light", "dark"] as const) {
  test(`renders every group and passes axe (${scheme})`, async ({ page, baseURL }) => {
    const external = recordExternalRequests(page, (url) => url.origin === new URL(baseURL ?? "").origin);
    await page.emulateMedia({ colorScheme: scheme });
    await openGallery(page);
    for (const group of ["Farben", "Schrift", "Aktionen", "Layout", "Überlagerungen", "Daten", "Eingabe", "Lernen"]) {
      await expect(page.getByRole("heading", { level: 2, name: group })).toBeVisible();
    }
    await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", "noindex");
    await expectNoSeriousA11yViolations(page);
    await expectNoHorizontalScroll(page);
    expect(external).toEqual([]);
  });

  test(`dialog and sheet pass axe and return focus (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openGallery(page);

    const trigger = page.getByRole("button", { name: "Fortschritt löschen …" });
    await trigger.click();
    const dialog = page.getByRole("alertdialog", { name: "Fortschritt löschen?" });
    await expect(dialog).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.getByRole("button", { name: "Filter öffnen" }).click();
    const sheet = page.getByRole("dialog", { name: "Filter" });
    await expect(sheet).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    await expectNoHorizontalScroll(page);
    await sheet.getByRole("button", { name: "Anwenden" }).click();
    await expect(sheet).toBeHidden();
  });
}

test("the theme switch sets data-theme and the dark palette applies", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openGallery(page);
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await bg();
  const theme = page.getByRole("radiogroup", { name: "Farbschema" });
  await theme.getByRole("radio", { name: "Dunkel" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await bg()).not.toBe(light);
  await expectNoSeriousA11yViolations(page);
  await theme.getByRole("radio", { name: "System" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme");
});

test("a choice exercise works with the keyboard alone", async ({ page }) => {
  await openGallery(page);
  const exercise = page.getByRole("region", { name: "Ergänze im Konjunktiv II." });
  const group = exercise.getByRole("radiogroup", { name: "Wähle die richtige Form" });
  await group.getByRole("radio", { name: "habe" }).focus();
  await page.keyboard.press("Space");
  await expect(group.getByRole("radio", { name: "habe" })).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(group.getByRole("radio", { name: "hätte", exact: true })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(exercise.getByRole("button", { name: "Prüfen" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(exercise.getByText("Richtig.")).toBeVisible();
  // Chrome joins the flex children with a space: "hätte , richtig".
  await expect(group.getByRole("radio", { name: /^hätte\s*,\s*richtig$/ })).toBeDisabled();
  await expect(exercise.getByRole("button", { name: "Weiter" })).toBeVisible();
});

test("the umlaut bar types into the answer field at the cursor", async ({ page }) => {
  await openGallery(page);
  const field = page.getByRole("textbox", { name: "Ergänze das Wort" });
  await field.fill("Mdchen");
  await field.evaluate((el: HTMLInputElement) => el.setSelectionRange(1, 1));
  await page.getByRole("group", { name: "Sonderzeichen einfügen" }).getByRole("button", { name: "ä" }).click();
  await expect(field).toHaveValue("Mädchen");
  await expect(field).toBeFocused();
});

test("external links keep their absolute URL; app links still go through the router", async ({ page }) => {
  await openGallery(page);
  await expect(page.getByRole("link", { name: /^Klexikon/ })).toHaveAttribute("href", "https://klexikon.zum.de");
  await expect(page.getByRole("link", { name: "Grammatik nachschlagen" })).toHaveAttribute("href", "/grammatik");
});
