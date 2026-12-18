// Kurs, Grammatik and the interim Heute (WS-02 task 2.6): smoke + axe (light and dark) for every new route, 360 px
// without horizontal scrolling, the reading quiz records a `lesen` event that survives a reload, chapter practice
// returns to the chapter, and global search finds grammar pages.

import { type Page, expect, test } from "@playwright/test";
import { emulateScheme, expectNoHorizontalScroll, expectNoSeriousA11yViolations } from "./helpers.js";

async function readingEvents(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((ok, fail) => {
        const req = indexedDB.open("deutsch-trainer");
        req.onerror = () => fail(req.error);
        req.onsuccess = () => {
          const all = req.result.transaction("events").objectStore("events").getAll();
          all.onsuccess = () => {
            ok((all.result as { meta?: { engine?: string } }[]).filter((e) => e.meta?.engine === "reading").length);
            req.result.close();
          };
        };
      }),
  );
}

for (const scheme of ["light", "dark"] as const) {
  test(`Kurs, Grammatik and Heute pass axe and fit 360 px (${scheme})`, async ({ page }) => {
    await emulateScheme(page, scheme);
    const pages: [string, RegExp | string][] = [
      ["/", "Heute"],
      ["/kurs", "Kurs"],
      ["/kurs/B2-1", "Heimat ist …"],
      ["/grammatik", "Grammatik"],
      ["/grammatik/r_signal", "Artikel: die Signale"],
    ];
    for (const [href, title] of pages) {
      await test.step(href, async () => {
        await page.goto(href);
        await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
        await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
        await expectNoSeriousA11yViolations(page);
        await expectNoHorizontalScroll(page);
      });
    }
  });
}

test("Kurs: levels, chapter list and an honest empty state for A1–B1", async ({ page }) => {
  await page.goto("/kurs");
  const list = page.getByRole("list", { name: "Kapitel" });
  await expect(list.getByRole("link")).toHaveCount(10);
  await page.getByRole("radiogroup", { name: "Niveau" }).getByRole("radio", { name: "C1" }).click();
  await expect(list.getByRole("link").first()).toContainText("Kapitel 1");
  await page.getByRole("radiogroup", { name: "Niveau" }).getByRole("radio", { name: "A1" }).click();
  await expect(page.getByRole("heading", { name: "A1 kommt bald" })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
});

test("Kurs: the reading quiz records a lesen event that survives a reload", async ({ page }) => {
  await page.goto("/kurs/B2-1");
  const quiz = page.locator("details", { hasText: "Mein erstes Jahr in Leipzig" });
  await quiz.locator("summary").click();
  const questions = quiz.getByRole("list", { name: "Fragen zum Text" }).locator("> li");
  const n = await questions.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) await questions.nth(i).getByRole("button").first().click();
  await expect(quiz.locator("output")).toContainText(`von ${n} richtig`);
  await expect(quiz.getByRole("heading", { name: "In eigenen Worten" })).toBeVisible();
  await expect.poll(() => readingEvents(page)).toBe(1);
  await page.reload();
  await expect(page.locator("details", { hasText: "Mein erstes Jahr in Leipzig" }).locator("summary")).toContainText(
    "richtig",
  );
  await expect(page.getByText(/1\/4\s*Texte gelesen/)).toBeVisible();
});

test("Kurs: practice opens the Üben round and Beenden returns to the chapter", async ({ page }) => {
  await page.goto("/kurs/B2-1");
  await page.getByRole("main").getByRole("link", { name: "Üben", exact: true }).click();
  await expect(page).toHaveURL(/\/ueben\/neg\?von=B2-1/);
  await expect(page.locator("section[aria-labelledby] h2").first()).toBeVisible();
  await page.getByRole("button", { name: "Beenden" }).click();
  await expect(page).toHaveURL(/\/kurs\/B2-1$/);
  await expect(page.getByRole("heading", { level: 1, name: "Heimat ist …" })).toBeVisible();
});

test("Grammatik: search, level filter and a rule page", async ({ page }) => {
  await page.goto("/grammatik");
  await page.getByRole("searchbox", { name: "Grammatik durchsuchen" }).fill("Relativsatz");
  const links = page.locator("main ul a");
  await expect(links.first()).toBeVisible();
  const count = await links.count();
  expect(count).toBeLessThan(10);
  await page.getByRole("searchbox", { name: "Grammatik durchsuchen" }).fill("gibtsnicht");
  await expect(page.getByText("Nichts gefunden zu „gibtsnicht“.")).toBeVisible();
  await page.getByRole("searchbox", { name: "Grammatik durchsuchen" }).fill("");
  await page.getByRole("radiogroup", { name: "Niveau filtern" }).getByRole("radio", { name: "Basis" }).click();
  await page.locator("main ul a").first().click();
  await expect(page).toHaveURL(/\/grammatik\/r_/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".grammar-html table").first()).toBeVisible();
  await expect(page.locator(".grammar-html script")).toHaveCount(0);
});

test("global search finds grammar pages", async ({ page }) => {
  await page.goto("/kurs");
  await page.getByRole("button", { name: "Suchen" }).first().click();
  await page.getByRole("searchbox", { name: "Suchbegriff" }).fill("Passiv");
  const hit = page.getByRole("option", { name: /Passiv/ }).first();
  await expect(hit).toBeVisible();
  await hit.click();
  await expect(page).toHaveURL(/\/grammatik\/r_/);
  await expect(page.getByRole("heading", { level: 1, name: /Passiv/ })).toBeVisible();
});

test("Heute: due reviews, weiter üben and Kurs fortsetzen", async ({ page }) => {
  await page.goto("/ueben/neg");
  await expect(page.locator("section[aria-labelledby] h2").first()).toBeVisible();
  await page.goto("/kurs/B2-2");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Wiederholen" })).toBeVisible();
  await expect(page.getByText("Heute ist nichts fällig.")).toBeVisible();
  const cont = page.getByRole("region", { name: "Weiter üben" });
  await expect(cont).toContainText("Negation");
  await expect(cont.getByRole("link")).toHaveAttribute("href", "/ueben/neg");
  const course = page.getByRole("region", { name: "Kurs fortsetzen" });
  await expect(course).toContainText("B2 · Kapitel 2");
  await expect(course.getByRole("link")).toHaveAttribute("href", "/kurs/B2-2");
});

// Review screenshots of the new screens (CI uploads apps/web/screenshots).
test("capture Kurs and Grammatik screenshots", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "captured once; sizes are set per shot");
  const out = new URL("../screenshots/", import.meta.url).pathname;
  for (const width of [390, 1280]) {
    for (const scheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      await emulateScheme(page, scheme);
      for (const href of ["/kurs/B2-1", "/grammatik/r_signal", "/grammatik", "/"]) {
        await page.goto(href);
        await page.getByRole("heading", { level: 1 }).waitFor();
        await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
        const name = href === "/" ? "heute" : href.slice(1).replaceAll("/", "-");
        await page.screenshot({
          path: `${out}ws02-${name}-${width}-${scheme}.png`,
          fullPage: true,
          animations: "disabled",
        });
      }
    }
  }
});

test("grammar self-check reveals a worked solution on demand", async ({ page }) => {
  await page.goto("/grammatik/r_signal");
  const solution = page.getByText("Ich zeige dem Gast sein Zimmer.", { exact: true });
  await expect(solution).toBeHidden();
  await page.getByText("Lösung und Erklärung", { exact: true }).click();
  await expect(solution).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectNoSeriousA11yViolations(page);
});

test("Vertiefung offers six independent writing and feedback steps per lesson", async ({ page }) => {
  for (const id of ["B2-1", "B2-2", "C1-1", "C1-2"]) {
    await page.goto(`/kurs/${id}`);
    const summary = page.locator("summary").filter({ hasText: "Vertiefung ·" });
    await summary.click();
    await expect(page.getByText("Lernziel", { exact: true })).toHaveCount(4);
    const notes = page.getByRole("textbox");
    await expect(notes).toHaveCount(6);
    await notes.first().fill("Mein Entwurf");
    const solutions = page
      .locator("details")
      .filter({ has: page.locator(":scope > summary").filter({ hasText: "Lösung und Erklärung zu Aufgabe" }) });
    await expect(solutions).toHaveCount(6);
    await solutions.first().locator("summary").click();
    await expect(solutions.first().locator("p").first()).toBeVisible();
    await expect(solutions.nth(1).locator("p").first()).toBeHidden();
    await expect(notes.first()).toHaveValue("Mein Entwurf");
    await expectNoHorizontalScroll(page);
    if (id === "B2-1") await expectNoSeriousA11yViolations(page);
  }
});
