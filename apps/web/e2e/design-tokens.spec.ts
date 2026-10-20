// WS-01 tokens and fonts in the built app: the dark palette follows the system and the data-theme override,
// reduced motion zeroes the duration tokens, and both font families load from the app itself (never a font CDN),
// also from the offline single-file build.

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { type Page, expect, test } from "@playwright/test";
import { recordExternalRequests } from "./helpers.js";

const root = (page: Page) => ({
  bg: () => page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  scheme: () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme),
  /** A duration token in ms (the minifier writes 180ms as .18s). */
  durationMs: async (name: string) => {
    const value = await page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n), name);
    const match = /^([\d.]+)(ms|s)$/.exec(value.trim());
    if (!match) throw new Error(`${name} is not a duration: "${value}"`);
    return Number(match[1]) * (match[2] === "s" ? 1000 : 1);
  },
  setAttr: (name: string, value: string | null) =>
    page.evaluate(
      ([n, v]) =>
        v === null ? document.documentElement.removeAttribute(n) : document.documentElement.setAttribute(n, v),
      [name, value] as const,
    ),
});

/** Loads the faces a German sentence needs in both families; returns the loaded faces as "family style". */
async function loadFonts(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const sample = "Größe „Übung“ – Straße";
    const faces = [
      ...(await document.fonts.load('400 16px "Atkinson Hyperlegible Next"', sample)),
      ...(await document.fonts.load('400 16px "Literata"', sample)),
    ];
    return faces.filter((f) => f.status === "loaded").map((f) => `${f.family.replaceAll('"', "")} ${f.style}`);
  });
}

test("light is the default; dark follows the system; data-theme overrides both", async ({ page }) => {
  const html = root(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const light = await html.bg();
  expect(await html.scheme()).toBe("light");

  await html.setAttr("data-theme", "dark");
  const dark = await html.bg();
  expect(dark).not.toBe(light);
  expect(await html.scheme()).toBe("dark");

  await page.emulateMedia({ colorScheme: "dark" });
  await html.setAttr("data-theme", null);
  expect(await html.bg()).toBe(dark);

  await html.setAttr("data-theme", "light");
  expect(await html.bg()).toBe(light);
  expect(await html.scheme()).toBe("light");
});

test("reduced motion zeroes the duration tokens, from the system and from data-motion", async ({ page }) => {
  const html = root(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  expect(await html.durationMs("--transition-duration-base")).toBe(180);

  await html.setAttr("data-motion", "reduce");
  expect(await html.durationMs("--transition-duration-base")).toBe(0);

  await html.setAttr("data-motion", null);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await html.durationMs("--transition-duration-fast")).toBe(0);
  expect(await html.durationMs("--transition-duration-slow")).toBe(0);
});

test("both font families load from the app's own origin", async ({ page, baseURL }) => {
  const fontUrls: string[] = [];
  page.on("request", (req) => {
    if (req.resourceType() === "font") fontUrls.push(req.url());
  });
  await page.goto("/");
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(
    /^"Atkinson Hyperlegible Next"/,
  );

  expect(await loadFonts(page)).toEqual(
    expect.arrayContaining(["Atkinson Hyperlegible Next normal", "Literata normal"]),
  );
  expect(fontUrls.length).toBeGreaterThan(0);
  const origin = new URL(baseURL ?? "").origin;
  for (const url of fontUrls) expect(new URL(url).origin).toBe(origin);
});

const singleFile = resolve(import.meta.dirname, "../dist-single/index.html");

test("the single-file build carries its fonts inline and works offline", async ({ page, context }) => {
  test.skip(!existsSync(singleFile), "run pnpm build:single first");
  const external = recordExternalRequests(page, (url) => url.protocol === "file:" || url.protocol === "data:");
  await context.setOffline(true);
  await page.goto(pathToFileURL(singleFile).href);
  await expect(page.getByRole("heading", { level: 1, name: "Heute" })).toBeVisible();

  expect(await loadFonts(page)).toEqual(
    expect.arrayContaining(["Atkinson Hyperlegible Next normal", "Literata normal"]),
  );
  expect(external).toEqual([]);
});
