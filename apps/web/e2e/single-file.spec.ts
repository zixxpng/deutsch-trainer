// The single-file build must work opened straight from disk: no server, no network, hash-based routes.

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations, recordExternalRequests } from "./helpers.js";

const file = resolve(import.meta.dirname, "../dist-single/index.html");

test.describe("single-file build", () => {
  test.skip(!existsSync(file), "run pnpm build:single first");

  test("opens from file:// offline and navigates with hash routes", async ({ page, context }) => {
    const external = recordExternalRequests(page, (url) => url.protocol === "file:" || url.protocol === "data:");
    await context.setOffline(true);

    await page.goto(pathToFileURL(file).href);
    await expect(page.locator("[data-target]")).toHaveAttribute("data-target", "single-file");
    await expect(page.getByRole("heading", { level: 1, name: "Heute" })).toBeVisible();

    await page.getByRole("navigation", { name: "Hauptnavigation" }).getByRole("link", { name: "Grammatik" }).click();
    await expect(page).toHaveURL(/#\/grammatik$/);
    await expect(page.getByRole("heading", { level: 1, name: "Grammatik" })).toBeVisible();
    await expectNoSeriousA11yViolations(page);

    expect(external).toEqual([]);
  });
});
