// Üben (WS-02 task 2.5): a full round in each presentation with the keyboard shortcuts, the round summary, axe in
// light and dark, 360 px without horizontal scrolling, and answers kept in IndexedDB across a reload.
//
// The adaptive engine chooses the presentation from the learner's rating, so the type and write rounds start from
// imported progress: rating events (as the legacy import writes them) go straight into the app's event log.

import { type Page, expect, test } from "@playwright/test";
import { emulateScheme, expectNoHorizontalScroll, expectNoSeriousA11yViolations } from "./helpers.js";

/** Adds rating snapshots to the event log (IndexedDB "deutsch-trainer", table "events") and reloads. */
async function seedRatings(page: Page, ratings: Record<string, number>) {
  await page.goto("/ueben");
  await expect(page.getByRole("link", { name: /Gemischt üben/ })).toBeVisible();
  await page.evaluate(async (r) => {
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const req = indexedDB.open("deutsch-trainer");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
    const tx = db.transaction("events", "readwrite");
    let i = 0;
    for (const [topicId, rating] of Object.entries(r)) {
      tx.objectStore("events").put({
        id: `00000000-0000-7000-8000-00000000000${i++}`,
        ts: Date.now() - 60_000,
        feature: "ueben",
        skill: "grammatik",
        topicId,
        outcome: { verdict: "correct", score: 1 },
        meta: { engine: "rating", r: rating, n: 60, source: "legacy-import" },
      });
    }
    await new Promise((ok) => {
      tx.oncomplete = ok;
    });
    db.close();
  }, ratings);
  await page.reload();
}

async function eventCount(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((ok, fail) => {
        const req = indexedDB.open("deutsch-trainer");
        req.onerror = () => fail(req.error);
        req.onsuccess = () => {
          const c = req.result.transaction("events").objectStore("events").count();
          c.onsuccess = () => {
            ok(c.result);
            req.result.close();
          };
        };
      }),
  );
}

type Seen = { choose: number; type: number; write: number; tiles: number };

/** Answers the item on screen with the keyboard where the legacy app had shortcuts; returns its presentation. */
async function answerOne(page: Page): Promise<keyof Seen> {
  const frame = page.locator("section[aria-labelledby]").first();
  await expect(frame.getByRole("heading", { level: 2 })).toBeVisible();
  const radios = frame.getByRole("radio");
  const area = frame.getByRole("textbox", { name: "Dein Satz" });
  const field = frame.getByRole("textbox", { name: "Deine Antwort" });
  const pool = frame.getByRole("group", { name: "Wörter", exact: true });
  let kind: keyof Seen;
  if (await radios.count()) {
    kind = "choose";
    await page.locator("body").press("1");
    await expect(radios.first()).toBeChecked();
    await expect(radios.first()).toBeFocused();
    await page.keyboard.press("Enter");
  } else if (await area.count()) {
    kind = "write";
    await area.fill("Das ist mein Satz.");
    await area.press("Control+Enter");
  } else if (await field.count()) {
    kind = "type";
    await field.fill("xyz");
    await field.press("Enter");
  } else {
    kind = "tiles";
    await pool.getByRole("button").first().click();
    await page.getByRole("button", { name: "Prüfen" }).click();
  }
  // Feedback is shown; go on with Enter (focus is on the next action) or the honest choice.
  await expect(frame.locator("[aria-live=polite]")).not.toBeEmpty();
  const honest = page.getByRole("button", { name: /Nein, war falsch|Meiner hatte Fehler/ });
  if (await honest.count()) await honest.click();
  else {
    await expect(page.getByRole("button", { name: "Weiter" })).toBeFocused();
    await page.keyboard.press("Enter");
  }
  return kind;
}

async function playRound(page: Page): Promise<Seen> {
  const seen: Seen = { choose: 0, type: 0, write: 0, tiles: 0 };
  for (let i = 0; i < 10; i++) seen[await answerOne(page)]++;
  await expect(page.getByRole("heading", { level: 2, name: /Sehr gut|Gut gemacht|Weiter so/ })).toBeVisible();
  await expect(page.getByText("Runde geschafft")).toBeVisible();
  return seen;
}

test.describe("Üben", () => {
  test("choose: a full round with 1–4 and Enter, then the summary; answers survive a reload", async ({ page }) => {
    await page.goto("/ueben/passersatz");
    await expect(page.getByRole("heading", { level: 1, name: /Passiv/ })).toBeVisible();
    const seen = await playRound(page);
    expect(seen.choose).toBe(10);
    await expect(page.getByRole("button", { name: "Nächste Runde" })).toBeFocused();
    expect(await eventCount(page)).toBeGreaterThanOrEqual(10);

    await page.goto("/");
    const activity = page.getByRole("region", { name: "Dein Tag" });
    await expect(activity).toContainText("10/10");
    await expect(activity).toContainText("1/7");
    await expect(page.getByRole("progressbar", { name: "Tagesrunde" })).toHaveAttribute("aria-valuenow", "10");
    await page.goto("/ueben");
    await page.reload();
    const tile = page.getByRole("link", { name: /Passiv-Ersatz|Passiversatz/ }).first();
    await expect(tile).toContainText("%");
    expect(await eventCount(page)).toBeGreaterThanOrEqual(10);
  });

  test("type: imported progress moves the engine to typing; umlaut bar and Enter", async ({ page }) => {
    await seedRatings(page, { komp: 1394 });
    await page.goto("/ueben/komp");
    const field = page.getByRole("textbox", { name: "Deine Antwort" });
    await expect(field).toBeVisible();
    await page.getByRole("group", { name: "Sonderzeichen einfügen" }).getByRole("button", { name: "ö" }).click();
    await expect(field).toHaveValue("ö");
    await field.fill("");
    const seen = await playRound(page);
    expect(seen.type).toBeGreaterThanOrEqual(3); // wrong answers move some items back to choosing
  });

  test("write: whole sentences, compared with the model answer", async ({ page }) => {
    await seedRatings(page, { nvtk: 1574 });
    await page.goto("/ueben/nvtk");
    await expect(page.getByRole("textbox", { name: "Dein Satz" })).toBeVisible();
    const seen = await playRound(page);
    expect(seen.write).toBeGreaterThanOrEqual(3);
  });

  test("tiles: build the sentence from word tiles", async ({ page }) => {
    await page.goto("/ueben/ws");
    const seen = await playRound(page);
    expect(seen.tiles).toBe(10);
  });

  test("Kasus: the „Kasus?“ mode with 1–4 and Enter", async ({ page }) => {
    await page.goto("/ueben/kasus");
    await page.getByRole("radiogroup", { name: "Übungsform" }).getByRole("radio", { name: "Kasus?" }).click();
    await expect(page.getByRole("radio", { name: "Dativ" })).toBeVisible();
    const seen = await playRound(page);
    expect(seen.choose).toBe(10);
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`hub and session pass axe and fit 360 px (${scheme})`, async ({ page }) => {
      await emulateScheme(page, scheme);
      await page.goto("/ueben");
      await expect(page.getByRole("link", { name: /Gemischt üben/ })).toBeVisible();
      await expectNoSeriousA11yViolations(page);
      await expectNoHorizontalScroll(page);

      await page.goto("/ueben/mix");
      await expect(page.getByRole("heading", { level: 1, name: "Gemischt üben" })).toBeVisible();
      await expect(page.locator("section[aria-labelledby] h2").first()).toBeVisible();
      await expectNoSeriousA11yViolations(page);
      await expectNoHorizontalScroll(page);
      await answerOneShowingFeedback(page);
      await expectNoSeriousA11yViolations(page);
      await expectNoHorizontalScroll(page);

      await page.goto("/ueben/kasus");
      await expect(page.getByText("Automatisch")).toBeVisible();
      await expectNoSeriousA11yViolations(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test("the rule sheet links to the grammar page", async ({ page }) => {
    await page.goto("/ueben/komp");
    await page.getByRole("button", { name: "Regel" }).click();
    const dialog = page.getByRole("dialog", { name: "Die Regel" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Ganze Regel mit Tabellen" })).toHaveAttribute(
      "href",
      /\/grammatik\/r_komp$/,
    );
  });
});

/** Checks the first item without going on, so the feedback is on screen. */
async function answerOneShowingFeedback(page: Page) {
  const frame = page.locator("section[aria-labelledby]").first();
  if (await frame.getByRole("radio").count()) {
    await page.locator("body").press("1");
    await expect(frame.getByRole("radio").first()).toBeFocused();
    await page.keyboard.press("Enter");
  } else if (await frame.getByRole("textbox").count()) {
    await frame.getByRole("textbox").first().fill("xyz");
    await page.getByRole("button", { name: "Prüfen" }).click();
  } else if (await frame.getByRole("button", { name: "Lösung zeigen" }).count()) {
    await page.getByRole("button", { name: "Lösung zeigen" }).click();
  } else {
    await frame.getByRole("group", { name: "Wörter", exact: true }).getByRole("button").first().click();
    await page.getByRole("button", { name: "Prüfen" }).click();
  }
  await expect(frame.locator("[aria-live=polite]")).not.toBeEmpty();
}

// Review screenshots of the session screens (CI uploads apps/web/screenshots), at 390 and 1280 px, light and dark.
test("capture Üben session screenshots", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "captured once; sizes are set per shot");
  const out = new URL("../screenshots/", import.meta.url).pathname;
  const kasusMode = (name: string) =>
    page.getByRole("radiogroup", { name: "Übungsform" }).getByRole("radio", { name }).click();
  for (const width of [390, 1280]) {
    for (const scheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      await emulateScheme(page, scheme);
      for (const shot of ["passersatz", "ws", "kasus-case", "kasus-tap"]) {
        await page.goto(`/ueben/${shot.split("-")[0]}`);
        if (shot === "kasus-case") await kasusMode("Kasus?");
        if (shot === "kasus-tap") await kasusMode("Endungen");
        await expect(page.locator("section[aria-labelledby] h2").first()).toBeVisible();
        await page.screenshot({ path: `${out}ueben-${shot}-${width}-${scheme}.png`, animations: "disabled" });
        if (shot === "kasus-tap") continue;
        await answerOneShowingFeedback(page);
        await page.screenshot({ path: `${out}ueben-${shot}-feedback-${width}-${scheme}.png`, animations: "disabled" });
      }
    }
  }
});

test("topic search filters the practice list and clears with Escape", async ({ page }) => {
  await page.goto("/ueben");
  const field = page.getByRole("searchbox", { name: "Übungsthemen suchen" });
  const topic = page.getByRole("link", { name: /Passiv-Ersatz|Passiversatz/ }).first();
  await field.fill("praeposition");
  await expect(page.getByRole("heading", { name: "Präpositionen", exact: true })).toBeVisible();
  await field.fill("  ERSATZ passiv ");
  await expect(topic).toBeVisible();
  await field.fill("xyzxyz");
  await expect(page.getByText(/Kein Treffer/)).toBeVisible();
  await expect(topic).toHaveCount(0);
  await field.press("Escape");
  await expect(topic).toBeVisible();
});
