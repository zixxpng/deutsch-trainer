// WS-03 feedback component at /dev/feedback (real grader output for gold-set answers): axe in light and dark, also
// with a finding's popover open and after an appeal; 360 px without horizontal scrolling; keyboard access to the
// findings; no request leaves the device; review screenshots at 390 and 1280 px.

import { resolve } from "node:path";
import { type Page, expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, expectNoSeriousA11yViolations, recordExternalRequests } from "./helpers.js";

const PATH = "/dev/feedback";
const outDir = resolve(import.meta.dirname, "../screenshots");

async function openDemo(page: Page) {
  await page.goto(PATH);
  await expect(page.getByRole("heading", { level: 1, name: "Feedback" })).toBeVisible();
}

const section = (page: Page, name: string) => page.getByRole("region", { name });

for (const scheme of ["light", "dark"] as const) {
  test(`renders every case and passes axe (${scheme})`, async ({ page, baseURL }) => {
    const external = recordExternalRequests(page, (url) => url.origin === new URL(baseURL ?? "").origin);
    await page.emulateMedia({ colorScheme: scheme });
    await openDemo(page);
    for (const name of [
      "Richtig",
      "Tippfehler",
      "Endung",
      "Wortstellung",
      "Fehlendes Komma",
      "Offene Aufgabe mit Checkliste",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
    }
    await expect(section(page, "Richtig").getByText("Richtig.", { exact: true })).toBeVisible();
    await expect(section(page, "Endung").getByText("Noch nicht.")).toBeVisible();
    await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", "noindex");
    await expectNoSeriousA11yViolations(page);
    await expectNoHorizontalScroll(page);
    expect(external).toEqual([]);
  });

  test(`a finding opens by keyboard and its popover passes axe (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openDemo(page);
    const mark = section(page, "Wortstellung").getByRole("button", { name: "Fehler 1: kommt" });
    await mark.focus();
    await page.keyboard.press("Enter");
    const popover = page.getByRole("dialog");
    await expect(popover.getByText("Im Nebensatz steht das Verb am Ende.")).toBeVisible();
    await expect(popover.getByRole("link", { name: "Regel ansehen" })).toHaveAttribute(
      "href",
      "/grammatik/ws-verbende",
    );
    await expectNoSeriousA11yViolations(page);
    await expectNoHorizontalScroll(page);
    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();
    await expect(mark).toBeFocused();
  });
}

test("the appeal counts the answer and offers a prefilled report", async ({ page }) => {
  await openDemo(page);
  const endung = section(page, "Endung");
  await endung.getByRole("button", { name: "Meine Antwort stimmt auch" }).click();
  await expect(endung.getByText("Von dir als richtig gezählt.")).toBeVisible();
  await expect(page.getByText(/Aufgezeichnet: a2-ex-kleinen-wohnung zählt als acceptable/)).toBeVisible();
  const report = endung.getByRole("link", { name: /Fehler melden/ });
  await expect(report).toHaveAttribute("href", /^https:\/\/github\.com\/zixxpng\/deutsch-trainer\/issues\/new\?title=/);
  await expect(report).toHaveAttribute("target", "_blank");
  await expectNoSeriousA11yViolations(page);
});

test("the self-assessment checklist works with the keyboard", async ({ page }) => {
  await openDemo(page);
  const checklist = section(page, "Checkliste");
  await expect(checklist.getByRole("progressbar", { name: "Alle Punkte" })).toHaveAttribute(
    "aria-valuetext",
    "1 von 2",
  );
  const box = checklist.getByRole("checkbox", { name: "Trifft zu: Sprache" });
  await box.focus();
  await page.keyboard.press("Space");
  await expect(box).toBeChecked();
});

test("capture feedback screenshots", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "captured once; sizes are set per shot");
  for (const { name, width, height } of [
    { name: "390", width: 390, height: 844 },
    { name: "1280", width: 1280, height: 800 },
  ]) {
    for (const scheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: scheme });
      await openDemo(page);
      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width, height: Math.max(height, pageHeight) });
      await page.screenshot({
        path: `${outDir}/dev-feedback-${name}-${scheme}.png`,
        fullPage: true,
        animations: "disabled",
      });
      // one finding open, in the viewport
      await page.setViewportSize({ width, height });
      const mark = section(page, "Endung").getByRole("button", { name: "Fehler 1: kleine" });
      await mark.scrollIntoViewIfNeeded();
      await mark.click();
      await page.getByRole("dialog").waitFor();
      await page.screenshot({ path: `${outDir}/dev-feedback-popover-${name}-${scheme}.png`, animations: "disabled" });
      await page.keyboard.press("Escape");
    }
  }
});
