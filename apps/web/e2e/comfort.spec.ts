// WS-01 comfort settings (task 1.6): every option applies instantly, passes axe in light and dark, persists across
// reloads (also before the app's code runs: no flash), the settings table stays the source of truth, and XL text
// with wide spacing fits 360 px on every page.

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { type Page, expect, test } from "@playwright/test";
import { mockDailySources } from "./fixtures/daily-sources.js";
import {
  FEATURE_PATHS,
  emulateScheme,
  expectNoHorizontalScroll,
  expectNoSeriousA11yViolations,
  recordExternalRequests,
} from "./helpers.js";

const PATH = "/dev/comfort";
const KEY = "dt-comfort";
const html = (page: Page) => page.locator("html");

async function openComfort(page: Page) {
  await page.goto(PATH);
  await expect(page.getByRole("heading", { level: 1, name: "Darstellung ausprobieren" })).toBeVisible();
}

/** A Toggle row: the switch input is visually hidden, so the learner (and the test) presses the whole row. */
const toggle = (page: Page, name: RegExp) => page.locator("label", { has: page.getByRole("switch", { name }) });
const group = (page: Page, name: string) => page.getByRole("radiogroup", { name });
const cssVar = (page: Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
const rootFontPx = (page: Page) =>
  page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));

/** Stores prefs in the pre-paint mirror before any page script runs. */
async function presetMirror(page: Page, prefs: Record<string, string>) {
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem("preset")) {
        localStorage.setItem(key, value);
        sessionStorage.setItem("preset", "1");
      }
    },
    [KEY, JSON.stringify(prefs)] as const,
  );
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`every option (${scheme})`, () => {
    test.beforeEach(async ({ page }) => {
      await emulateScheme(page, scheme, { reducedMotion: "no-preference" });
      await openComfort(page);
    });

    test("Farbschema: System, Hell, Dunkel", async ({ page }) => {
      const theme = group(page, "Farbschema");
      const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const systemBg = await bg();
      for (const [label, attr] of [
        ["Hell", "light"],
        ["Dunkel", "dark"],
        ["System", null],
      ] as const) {
        await theme.getByRole("radio", { name: label }).click();
        if (attr) await expect(html(page)).toHaveAttribute("data-theme", attr);
        else await expect(html(page)).not.toHaveAttribute("data-theme");
        const expectedScheme = attr ?? scheme;
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(expectedScheme);
        if (expectedScheme === scheme) expect(await bg()).toBe(systemBg);
        else expect(await bg()).not.toBe(systemBg);
        await expectNoSeriousA11yViolations(page);
      }
    });

    test("Schriftgröße: S, M, L, XL", async ({ page }) => {
      const sizes = group(page, "Schriftgröße");
      for (const [name, attr, px] of [
        ["S, klein", "s", 15],
        ["L, groß", "l", 18],
        ["XL, sehr groß", "xl", 20],
        ["M, normal", null, 16],
      ] as const) {
        await sizes.getByRole("radio", { name }).click();
        if (attr) await expect(html(page)).toHaveAttribute("data-font-size", attr);
        else await expect(html(page)).not.toHaveAttribute("data-font-size");
        expect(await rootFontPx(page)).toBe(px);
        await expectNoSeriousA11yViolations(page);
        await expectNoHorizontalScroll(page);
      }
    });

    test("Bewegung: System, Aus", async ({ page }) => {
      const motion = group(page, "Bewegung");
      expect(await cssVar(page, "--transition-duration-base")).not.toMatch(/^0m?s$/);
      await motion.getByRole("radio", { name: "Aus" }).click();
      await expect(html(page)).toHaveAttribute("data-motion", "reduce");
      expect(await cssVar(page, "--transition-duration-base")).toMatch(/^0m?s$/);
      await expectNoSeriousA11yViolations(page);
      await motion.getByRole("radio", { name: "System" }).click();
      await expect(html(page)).not.toHaveAttribute("data-motion");
    });

    test("Hoher Kontrast", async ({ page }) => {
      const before = await cssVar(page, "--color-ink-2");
      await toggle(page, /Hoher Kontrast/).click();
      await expect(html(page)).toHaveAttribute("data-contrast", "high");
      expect(await cssVar(page, "--color-ink-2")).not.toBe(before);
      await expectNoSeriousA11yViolations(page);
      await toggle(page, /Hoher Kontrast/).click();
      await expect(html(page)).not.toHaveAttribute("data-contrast");
      expect(await cssVar(page, "--color-ink-2")).toBe(before);
    });

    test("Mehr Abstand zwischen Buchstaben", async ({ page }) => {
      const heading = page.getByRole("heading", { level: 1 });
      const spacing = () => heading.evaluate((el) => getComputedStyle(el).letterSpacing);
      const before = await spacing();
      await toggle(page, /Mehr Abstand/).click();
      await expect(html(page)).toHaveAttribute("data-spacing", "wide");
      expect(await spacing()).not.toBe(before);
      await expectNoSeriousA11yViolations(page);
      await expectNoHorizontalScroll(page);
    });
  });

  test(`high contrast passes axe on the whole gallery (${scheme})`, async ({ page }) => {
    await emulateScheme(page, scheme);
    await presetMirror(page, { contrast: "high", theme: "system" });
    await page.goto("/dev/ui");
    await expect(page.getByRole("heading", { level: 1, name: "Komponenten" })).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-contrast", "high");
    await expectNoSeriousA11yViolations(page);
  });
}

test("settings persist across a reload and apply before the app's code runs", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openComfort(page);
  await group(page, "Farbschema").getByRole("radio", { name: "Dunkel" }).click();
  await group(page, "Schriftgröße").getByRole("radio", { name: "XL, sehr groß" }).click();
  await group(page, "Bewegung").getByRole("radio", { name: "Aus" }).click();
  await toggle(page, /Hoher Kontrast/).click();
  await toggle(page, /Mehr Abstand/).click();

  const expected = {
    "data-theme": "dark",
    "data-font-size": "xl",
    "data-motion": "reduce",
    "data-contrast": "high",
    "data-spacing": "wide",
  };
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const [name, value] of Object.entries(expected)) await expect(html(page)).toHaveAttribute(name, value);
  await expect(group(page, "Farbschema").getByRole("radio", { name: "Dunkel" })).toBeChecked();
  await expect(page.getByRole("switch", { name: /Hoher Kontrast/ })).toBeChecked();

  // No flash: with every script file blocked, only the inline pre-paint script runs, and it still applies all.
  await page.route("**/*.js", (route) => route.abort());
  await page.reload();
  for (const [name, value] of Object.entries(expected)) await expect(html(page)).toHaveAttribute(name, value);
  const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bodyBg).not.toBe("rgb(246, 246, 243)");
});

test("the settings table is the source of truth when the mirror is gone", async ({ page }) => {
  await openComfort(page);
  await group(page, "Farbschema").getByRole("radio", { name: "Dunkel" }).click();
  await toggle(page, /Mehr Abstand/).click();
  // Wait until the setting reached IndexedDB.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<unknown>((done) => {
            const open = indexedDB.open("deutsch-trainer");
            open.onsuccess = () => {
              const db = open.result;
              const req = db.transaction("settings").objectStore("settings").get("comfort");
              req.onsuccess = () => done(req.result?.value ?? null);
              req.onerror = () => done(null);
            };
            open.onerror = () => done(null);
          }),
      ),
    )
    .toMatchObject({ theme: "dark", spacing: "wide" });

  await page.evaluate((key) => localStorage.removeItem(key), KEY);
  await page.reload();
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  await expect(html(page)).toHaveAttribute("data-spacing", "wide");
  // The mirror is rebuilt for the next start.
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toContain('"theme":"dark"');
});

test("a change in one tab reaches the other tabs", async ({ page, context }) => {
  await openComfort(page);
  const other = await context.newPage();
  await other.goto("/");
  await group(page, "Farbschema").getByRole("radio", { name: "Dunkel" }).click();
  await expect(other.locator("html")).toHaveAttribute("data-theme", "dark");
  await other.close();
});

test("XL text with wide spacing fits 360 px on every page", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone width only");
  await presetMirror(page, { fontSize: "xl", spacing: "wide" });
  await mockDailySources(page);
  for (const path of [...FEATURE_PATHS, "/dev/ui", "/dev/session", PATH]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-font-size", "xl");
    await expectNoHorizontalScroll(page);
  }
});

test.describe("single-file build", () => {
  const file = resolve(import.meta.dirname, "../dist-single/index.html");
  test.skip(!existsSync(file), "run pnpm build:single first");

  test("applies the stored settings from file:// before first paint", async ({ page }) => {
    const external = recordExternalRequests(page, (url) => url.protocol === "file:" || url.protocol === "data:");
    await page.goto(pathToFileURL(file).href);
    await expect(page.getByRole("heading", { level: 1, name: "Heute" })).toBeVisible();
    await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ theme: "dark", fontSize: "l" })), KEY);
    await page.reload();
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    await expect(html(page)).toHaveAttribute("data-font-size", "l");
    expect(await rootFontPx(page)).toBe(18);
    expect(external).toEqual([]);
  });
});
