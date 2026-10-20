import AxeBuilder from "@axe-core/playwright";
import { type Page, expect } from "@playwright/test";

/** Records every request that would leave the device; the app may only talk to its own origin here. */
export function recordExternalRequests(page: Page, allowed: (url: URL) => boolean): string[] {
  const external: string[] = [];
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (!allowed(url)) external.push(req.url());
  });
  return external;
}

/** WCAG 2.2 AA axe scan; serious and critical violations fail the test. */
export async function expectNoSeriousA11yViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const serious = results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
  expect(serious).toEqual([]);
}

/** Every placeholder feature route (FeatureManifest of each of the 12 FeatureIds). */
export const FEATURE_PATHS = [
  "/",
  "/kurs",
  "/ueben",
  "/karteikarten",
  "/pruefung",
  "/grammatik",
  "/lesen",
  "/hoeren",
  "/sprechen",
  "/profil",
  "/feedback",
  "/onboarding",
] as const;

/** Routes behind the Profil button (a disclosure navigation, hidden until opened). */
export const PROFILE_PATHS = ["/profil", "/feedback", "/onboarding"] as const;

/** Hrefs of every link in every navigation landmark on the page, including the closed Profil menu. */
export async function navLinkHrefs(page: Page): Promise<string[]> {
  return page.locator("nav a[href]").evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
}

export const mainNav = (page: Page) => page.getByRole("navigation", { name: "Hauptnavigation" });

export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}
