// WS-01 task 1.8: the web build is installable (manifest, icons, service worker) and works offline after the first
// visit. Service workers are blocked in playwright.config.ts for every other spec; this file allows them.

import { type Page, expect, test } from "@playwright/test";
import { manifest, themeColors, tokenColor, workbox } from "../pwa.config.js";

test.use({ serviceWorkers: "allow" });

/** Width and height from a PNG's IHDR chunk. */
function pngSize(bytes: Buffer): { width: number; height: number } {
  expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function rgbToHex(rgb: string): string {
  const [r, g, b] = (rgb.match(/\d+/g) ?? []).map(Number);
  return `#${[r, g, b].map((v) => (v ?? 0).toString(16).padStart(2, "0")).join("")}`;
}

async function waitForServiceWorker(page: Page) {
  await page.waitForFunction(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return Boolean(reg?.active) && navigator.serviceWorker.controller !== null;
  });
}

test("the manifest makes the app installable, with icons from the de mark and token colours", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBeTruthy();
  const res = await request.get(href ?? "");
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest).toMatchObject({
    name: "Deutsch-Trainer",
    lang: "de",
    display: "standalone",
    start_url: "./",
    scope: "./",
  });
  // Theme colour = the page background token.
  const bg = rgbToHex(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
  expect(manifest.theme_color).toBe(bg);
  await expect(page.locator('meta[name="theme-color"][media="(prefers-color-scheme: light)"]')).toHaveAttribute(
    "content",
    bg,
  );

  const icons = manifest.icons as { src: string; sizes: string; type: string; purpose: string }[];
  expect(icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
  for (const icon of icons) {
    const file = await request.get(new URL(icon.src, new URL(href ?? "", page.url())).href);
    expect(file.headers()["content-type"]).toBe("image/png");
    const [w, h] = icon.sizes.split("x").map(Number);
    expect(pngSize(await file.body())).toEqual({ width: w, height: h });
  }
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  expect(pngSize(await (await request.get(apple ?? "")).body())).toEqual({ width: 180, height: 180 });
  expect((await request.get("/icons/favicon.svg")).ok()).toBe(true);
});

test("after the first visit the app reloads and navigates offline", async ({ page, context }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Heute" })).toBeVisible();
  await waitForServiceWorker(page);
  // First install: the learner hears that the app now works offline.
  await expect(page.getByText("Offline bereit")).toBeVisible();

  // The precache holds the app shell and the self-hosted fonts.
  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      for (const req of await (await caches.open(name)).keys()) urls.push(new URL(req.url).pathname);
    }
    return urls;
  });
  expect(cached).toEqual(expect.arrayContaining(["/index.html", "/manifest.webmanifest"]));
  expect(cached.some((u) => u.endsWith(".woff2"))).toBe(true);
  expect(cached.some((u) => /\/assets\/index-.*\.js$/.test(u))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Heute" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Offline" }).first()).toBeVisible();

  // A deep link that was never opened online comes from the navigation fallback.
  await page.goto("/hoeren");
  await expect(page.getByRole("heading", { level: 1, name: "Hören" })).toBeVisible();
  // Client-side navigation and the lazily loaded search work too.
  const nav = page.getByRole("navigation", { name: "Hauptnavigation" });
  await nav.getByRole("link", { name: "Kurs" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Kurs" })).toBeVisible();
  await page.getByRole("button", { name: "Suchen" }).click();
  await page.getByRole("searchbox", { name: "Suchbegriff" }).fill("Sprechen");
  await expect(page.getByRole("option", { name: /^Sprechen/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");

  // Fonts come from the cache.
  const fonts = await page.evaluate(async () => {
    const faces = await document.fonts.load('400 16px "Literata"', "Übung");
    return faces.filter((f) => f.status === "loaded").length;
  });
  expect(fonts).toBeGreaterThan(0);

  await context.setOffline(false);
  await expect(page.getByRole("status").filter({ hasText: "Offline" })).toHaveCount(0);
  testInfo.annotations.push({ type: "precache", description: `${cached.length} entries` });
});

test("the PWA config reads the tokens, precaches content and waits for the learner to update", async () => {
  const testInfo = test.info();
  test.skip(testInfo.project.name !== "desktop", "a config check; once is enough");
  expect(themeColors).toEqual({ light: tokenColor("bg", "light"), dark: tokenColor("bg", "dark") });
  expect(themeColors.dark).not.toBe(themeColors.light);
  expect(manifest?.theme_color).toBe(themeColors.light);
  expect(tokenColor("ink", "light", ":root{--color-ink: #112233;}")).toBe("#112233");
  expect(() => tokenColor("nope")).toThrow(/not found/);
  expect(workbox?.globPatterns).toEqual(
    expect.arrayContaining([expect.stringContaining("woff2"), "content/**/*.json"]),
  );
  expect(workbox?.skipWaiting).toBe(false);
  // Files (content chunks, icons) never fall back to the app's HTML; app routes do.
  const deny = workbox?.navigateFallbackDenylist ?? [];
  expect(deny.some((r) => r.test("/content/b2/kapitel-1.json"))).toBe(true);
  expect(deny.some((r) => r.test("/kurs/b2-3"))).toBe(false);
});
