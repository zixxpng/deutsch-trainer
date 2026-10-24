// Lesen (WS-05 task 5.8) with mocked sources: the hub fills from the daily sources, the reader shows the text with
// marked glossary words, source and licence, a word can be saved as a flashcard, and the exercises run on the Üben
// players and record `lesen` events. Plus axe in light and dark and 360 px without horizontal scrolling.

import { type Page, expect, test } from "@playwright/test";
import { isDailySource, mockDailySources } from "./fixtures/daily-sources.js";
import {
  emulateScheme,
  expectNoHorizontalScroll,
  expectNoSeriousA11yViolations,
  recordExternalRequests,
} from "./helpers.js";

async function lesenEvents(page: Page): Promise<{ itemKey?: string; meta?: Record<string, unknown> }[]> {
  return page.evaluate(
    () =>
      new Promise((ok, fail) => {
        const req = indexedDB.open("deutsch-trainer");
        req.onerror = () => fail(req.error);
        req.onsuccess = () => {
          const all = req.result.transaction("events").objectStore("events").getAll();
          all.onsuccess = () => {
            ok(
              (all.result as { feature: string; itemKey?: string; meta?: Record<string, unknown> }[]).filter(
                (e) => e.feature === "lesen",
              ),
            );
            req.result.close();
          };
        };
      }),
  );
}

test.beforeEach(async ({ page }) => {
  await mockDailySources(page);
});

for (const scheme of ["light", "dark"] as const) {
  test(`Lesen hub, reader and exercises pass axe and fit 360 px (${scheme})`, async ({ page, baseURL }) => {
    await emulateScheme(page, scheme);
    const origin = new URL(baseURL ?? "").origin;
    const external = recordExternalRequests(page, (url) => url.origin === origin || isDailySource(url));
    for (const [href, title] of [
      ["/lesen", "Lesen"],
      ["/lesen/klexikon-bahnhof", "Bahnhof"],
      ["/lesen/klexikon-bahnhof/ueben", "Übungen: Bahnhof"],
    ] as const) {
      await test.step(href, async () => {
        await page.goto(href);
        await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
        await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
        await expectNoSeriousA11yViolations(page);
        await expectNoHorizontalScroll(page);
      });
    }
    expect(external).toEqual([]);
  });
}

test("the hub lists the day's texts and filters them by level and topic", async ({ page }) => {
  await page.goto("/lesen");
  const list = page.getByRole("list", { name: /Texte$/ });
  await expect(list.getByRole("link")).toHaveCount(5);
  await expect(page.getByText("Leg dein Niveau im Profil fest")).toBeVisible();
  const levels = page.getByRole("radiogroup", { name: "Niveau filtern" });
  await levels.getByRole("radio", { name: "C1" }).click();
  await expect(page.getByRole("list", { name: "1 Text" }).getByRole("link", { name: /Stadtbibliothek/ })).toBeVisible();
  await levels.getByRole("radio", { name: "Alle" }).click();
  await page.getByRole("radiogroup", { name: "Thema filtern" }).getByRole("radio", { name: "Stadt" }).click();
  await expect(page.getByRole("list", { name: "2 Texte" })).toBeVisible();
});

test("the reader marks glossary words, saves one as a flashcard and names source and licence", async ({ page }) => {
  await page.goto("/lesen/klexikon-bahnhof");
  await expect(page.getByRole("heading", { level: 1, name: "Bahnhof" })).toBeVisible();
  await expect(page.getByText(/aus dem Klexikon/)).toBeVisible();
  await expect(page.getByRole("link", { name: "CC BY-SA 4.0" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Im Original auf Klexikon weiterlesen/ })).toHaveAttribute(
    "href",
    "https://klexikon.zum.de/wiki/Bahnhof",
  );
  const glossary = page.getByRole("complementary", { name: "Wörter aus dem Text" });
  await expect(glossary.getByText("die", { exact: true }).first()).toBeVisible();
  // Tap a marked word in the text: its article and the sentence from the text.
  const text = page.locator("[data-reader-text]");
  await text.getByRole("button", { name: "Buchhandlung" }).click();
  const popover = page.getByRole("dialog", { name: "Buchhandlung" });
  await expect(popover.getByText("die", { exact: true })).toBeVisible();
  await popover.getByRole("button", { name: "Wort speichern" }).click();
  await expect(page.getByText("„Buchhandlung“ ist bei deinen Karteikarten.").first()).toBeVisible();
});

test("the exercises run one at a time and record lesen events that survive a reload", async ({ page }) => {
  await page.goto("/lesen/klexikon-bahnhof");
  await page.getByRole("link", { name: "Übungen starten" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Übungen: Bahnhof" })).toBeVisible();
  // Answer the first item (an article choice) with the keyboard: pick option 1, check, go on.
  await expect(page.getByRole("heading", { level: 2, name: "Welcher Artikel passt?" })).toBeVisible();
  await page.locator("body").press("1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Weiter" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await lesenEvents(page)).filter((e) => e.meta?.article).length).toBe(1);
  await page.reload();
  await expect.poll(async () => (await lesenEvents(page)).length).toBeGreaterThanOrEqual(2);
});

test("suggests unread texts around the learner's level", async ({ page }) => {
  await page.goto("/lesen");
  await expect(page.getByRole("heading", { level: 1, name: "Lesen" })).toBeVisible();
  // The profile setting as Profil writes it.
  await page.evaluate(
    () =>
      new Promise<void>((ok, fail) => {
        const req = indexedDB.open("deutsch-trainer");
        req.onerror = () => fail(req.error);
        req.onsuccess = () => {
          const tx = req.result.transaction("settings", "readwrite");
          tx.objectStore("settings").put({
            key: "learner.profile",
            value: { version: 1, level: "A2", goals: [], interests: [], helperLang: "en", dailyMinutes: 15 },
          });
          tx.oncomplete = () => {
            req.result.close();
            ok();
          };
        };
      }),
  );
  await page.reload();
  const forYou = page.getByRole("region", { name: "Heute für dich" });
  await expect(forYou.getByText("Ungelesene Texte um dein Niveau A2.")).toBeVisible();
  await expect(forYou.getByRole("link")).toHaveCount(3);
  await expect(forYou.getByRole("link", { name: /Stadtbibliothek/ })).toHaveCount(0);
});
