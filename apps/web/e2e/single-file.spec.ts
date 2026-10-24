// The single-file build must work opened straight from disk: no server, no network, hash-based routes.

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations, recordExternalRequests } from "./helpers.js";

const file = resolve(import.meta.dirname, "../dist-single/index.html");

test.describe("single-file build", () => {
  test.skip(!existsSync(file), "run pnpm build:single first");

  test("opens from file:// offline and navigates with hash routes", async ({ page, context }, testInfo) => {
    const external = recordExternalRequests(page, (url) => url.protocol === "file:" || url.protocol === "data:");
    await context.setOffline(true);

    await page.goto(pathToFileURL(file).href);
    await expect(page.locator("[data-target]")).toHaveAttribute("data-target", "single-file");
    await expect(page.getByRole("heading", { level: 1, name: "Heute" })).toBeVisible();

    // Grammatik sits under Üben: in the rail on desktops, in its sub-navigation on phones.
    const nav = page.getByRole("navigation", { name: "Hauptnavigation" });
    await nav.getByRole("link", { name: "Üben" }).click();
    if (testInfo.project.name === "phone") {
      await page.getByRole("navigation", { name: "Üben" }).getByRole("link", { name: "Grammatik" }).click();
    } else {
      await nav.getByRole("link", { name: "Grammatik" }).click();
    }
    await expect(page).toHaveURL(/#\/grammatik$/);
    await expect(page.getByRole("heading", { level: 1, name: "Grammatik" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Grammatik" })).toBeFocused();
    await expectNoSeriousA11yViolations(page);

    // The skip link moves focus without touching the hash route.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Grammatik" })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Zum Inhalt springen" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    await expect(page).toHaveURL(/#\/grammatik$/);

    expect(external).toEqual([]);
  });
});
