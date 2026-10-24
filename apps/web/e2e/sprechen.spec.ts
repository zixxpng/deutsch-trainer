// Sprechen (WS-04 task 4.4): the hub, the start dialog, a scripted dialogue without AI, an AI role-play against a
// mocked Gemini (light model, one request per message, the hidden progress line ticks goals), the rate-limit notice
// with "Ohne KI weiter", the report, axe in light and dark, and 360 px without horizontal scrolling.

import { type Page, type Route, expect, test } from "@playwright/test";
import { emulateScheme, expectNoHorizontalScroll, expectNoSeriousA11yViolations } from "./helpers.js";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, x-goog-api-key",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

function json(route: Route, status: number, body: unknown) {
  if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
  return route.fulfill({
    status,
    headers: { ...cors, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function sse(route: Route, text: string) {
  if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
  const words = text.split(/(?<= )/);
  const body = words
    .map((w) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: w }] } }] })}\n\n`)
    .join("");
  return route.fulfill({ status: 200, headers: { ...cors, "content-type": "text/event-stream" }, body });
}

/** Sets up Gemini with the learner's own key through "KI einrichten", as a learner does. */
async function setUpGemini(page: Page) {
  await page.route(/^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\?/, (route) =>
    json(route, 200, {
      models: [
        { name: "models/gemini-3.8-flash", supportedGenerationMethods: ["generateContent"] },
        { name: "models/gemini-3.5-flash-lite", supportedGenerationMethods: ["generateContent"] },
      ],
    }),
  );
  await page.goto("/profil/ki");
  await page
    .locator("label")
    .filter({ has: page.getByRole("radio", { name: /Eigener Schlüssel/ }) })
    .click();
  await page.getByLabel("API-Schlüssel").fill("AIza-mock-good");
  await page.getByRole("button", { name: "Verbindung testen" }).click();
  await expect(page.getByText(/Verbindung klappt/)).toBeVisible();
  await page.getByRole("button", { name: "Speichern und verwenden" }).click();
  await expect(page.getByText("Google AI Studio (Gemini) ist eingerichtet.")).toBeVisible();
}

/** The start dialog on phones, the scenario panel beside the list on desktops. */
const briefing = (page: Page) =>
  page.getByRole("dialog").or(page.getByRole("region", { name: "Ausgewähltes Szenario" }));

async function openScenario(page: Page, search: string, title: RegExp) {
  await page.goto("/sprechen");
  await expect(page.getByRole("heading", { level: 1, name: "Sprechen" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Szenarien durchsuchen" }).fill(search);
  await page.getByRole("button", { name: title }).first().click();
  await expect(briefing(page)).toBeVisible();
}

for (const scheme of ["light", "dark"] as const) {
  test(`hub, start dialog and session pass axe (${scheme})`, async ({ page }) => {
    await emulateScheme(page, scheme);
    await page.goto("/sprechen");
    await expect(page.getByRole("button", { name: /Beim Bäcker/ }).first()).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    await expectNoHorizontalScroll(page);

    await page.getByRole("radio", { name: "Freies Gespräch" }).click();
    await expect(page.getByRole("heading", { name: "Oder such dir ein Thema aus" })).toBeVisible();
    await expectNoSeriousA11yViolations(page);

    await openScenario(page, "Bäcker", /Beim Bäcker/);
    await expectNoSeriousA11yViolations(page);
    await page.getByRole("button", { name: "Gespräch starten" }).click();
    await expect(page.getByRole("log", { name: "Gespräch mit Frau Becker" })).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    await expectNoHorizontalScroll(page);
  });
}

test("without AI: a scripted dialogue answers, ticks goals and ends in an honest report", async ({ page }) => {
  await openScenario(page, "Bäcker", /Beim Bäcker/);
  await expect(briefing(page)).toContainText("vorbereiteten Dialog");
  await page.getByRole("button", { name: "Gespräch starten" }).click();

  const log = page.getByRole("log", { name: "Gespräch mit Frau Becker" });
  await expect(log).toContainText("Was darf es denn für Sie sein?");

  const input = page.getByRole("textbox", { name: "Deine Antwort an Frau Becker" });
  if (test.info().project.name === "phone") {
    await page.getByRole("button", { name: "Tipp" }).click();
    await expect(page.getByRole("group", { name: "Du könntest sagen" })).toBeVisible();
  } else {
    // From 1024 px the goals and phrases sit next to the conversation; a phrase goes into the answer field.
    const aside = page.getByRole("complementary", { name: "Hilfen zum Gespräch" });
    await expect(aside.getByRole("heading", { name: "Deine Gesprächsziele" })).toBeVisible();
    const phrase = aside.getByRole("region", { name: "Nützliche Sätze" }).getByRole("button").first();
    const text = (await phrase.textContent())?.trim() ?? "";
    await phrase.click();
    await expect(input).toHaveValue(text);
    await expect(page.getByRole("button", { name: "Tipp" })).toBeHidden();
  }

  await input.fill("Guten Morgen, ich möchte bitte zwei Brötchen.");
  await input.press("Enter");
  await expect(log).toContainText("Guten Morgen, ich möchte bitte zwei Brötchen.");
  await expect(page.getByText("1 von 3", { exact: true }).first()).toBeVisible();
  await expect(input).toHaveValue("");

  // Shift+Enter makes a new line instead of sending.
  await input.fill("Normale");
  await input.press("Shift+Enter");
  await expect(input).toHaveValue("Normale\n");

  await page.getByRole("button", { name: "Fertig" }).click();
  await expect(page.getByRole("heading", { name: "1 von 3 Zielen erreicht" })).toBeVisible();
  await expect(page.getByText("Mit KI bekommst du hier Korrekturen")).toBeVisible();
  await expectNoSeriousA11yViolations(page);

  await page.getByRole("button", { name: "Nochmal üben" }).click();
  await expect(log).toContainText("Was darf es denn für Sie sein?");
  await expect(page.getByText("0 von 3", { exact: true }).first()).toBeVisible();
});

test("with AI: the light model answers in one request per message and the progress line ticks goals", async ({
  page,
}) => {
  await setUpGemini(page);
  const calls: string[] = [];
  await page.route(
    /generativelanguage\.googleapis\.com\/v1beta\/models\/[^/?]+:(streamGenerateContent|generateContent)/,
    (route) => {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      calls.push(new URL(route.request().url()).pathname);
      if (route.request().url().includes("streamGenerateContent")) {
        return sse(route, "Gern! Normale oder Vollkornbrötchen? \n[[ziele: g1 | phase: bestellung]]");
      }
      return json(route, 200, {
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    corrections: [
                      {
                        start: 0,
                        end: 9,
                        text: "Ich möcht",
                        suggestion: "Ich möchte",
                        severity: "major",
                        tag: "VERB.KONJUGATION",
                        message: "Mit „ich“ heißt es „möchte“.",
                      },
                    ],
                    goalsDone: ["g1"],
                    hints: [],
                  }),
                },
              ],
            },
          },
        ],
      });
    },
  );

  await openScenario(page, "Bäcker", /Beim Bäcker/);
  await expect(briefing(page)).toContainText("KI: Gemini");
  await expect(page.getByRole("radio", { name: "Am Ende" })).toBeChecked();
  await page.getByRole("button", { name: "Gespräch starten" }).click();

  const log = page.getByRole("log", { name: "Gespräch mit Frau Becker" });
  const input = page.getByRole("textbox", { name: "Deine Antwort an Frau Becker" });
  await input.fill("Ich möcht zwei Brötchen, bitte.");
  await input.press("Enter");
  await expect(log).toContainText("Gern! Normale oder Vollkornbrötchen?");
  await expect(log).not.toContainText("[[ziele");
  await expect(page.getByText("1 von 3", { exact: true }).first()).toBeVisible();
  expect(calls).toEqual(["/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent"]);
  await expectNoSeriousA11yViolations(page);

  // The session coach runs once, at the end.
  await page.getByRole("button", { name: "Fertig" }).click();
  await expect(page.getByText("Ich möcht", { exact: true })).toBeVisible();
  expect(calls).toHaveLength(2);
  await page.getByRole("button", { name: "Als Karteikarte merken" }).click();
  await expect(page.getByRole("button", { name: "Gemerkt" })).toBeDisabled();
});

test("with AI and corrections after each message: the coach note sits right under the message", async ({ page }) => {
  await setUpGemini(page);
  await page.route(
    /generativelanguage\.googleapis\.com\/v1beta\/models\/[^/?]+:(streamGenerateContent|generateContent)/,
    (route) => {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      if (route.request().url().includes("streamGenerateContent")) {
        return sse(route, "Gern! Normale oder Vollkornbrötchen? \n[[ziele: g1 | phase: bestellung]]");
      }
      return json(route, 200, {
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    corrections: [
                      {
                        start: 0,
                        end: 9,
                        text: "Ich möcht",
                        suggestion: "Ich möchte",
                        severity: "major",
                        tag: "VERB.KONJUGATION",
                        message: "Mit „ich“ heißt es „möchte“.",
                      },
                    ],
                    goalsDone: ["g1"],
                    hints: [],
                  }),
                },
              ],
            },
          },
        ],
      });
    },
  );
  await openScenario(page, "Bäcker", /Beim Bäcker/);
  await page.getByRole("radio", { name: "Nach jeder Nachricht" }).click();
  await page.getByRole("button", { name: "Gespräch starten" }).click();

  const log = page.getByRole("log", { name: "Gespräch mit Frau Becker" });
  const input = page.getByRole("textbox", { name: "Deine Antwort an Frau Becker" });
  await input.fill("Ich möcht zwei Brötchen, bitte.");
  await input.press("Enter");
  await expect(log.getByText("Mit „ich“ heißt es „möchte“.")).toBeVisible();
  await expect(log.getByText("Ich möchte", { exact: true })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await expectNoHorizontalScroll(page);
});

test("with AI: a rate limit keeps the message and offers to retry or continue without AI", async ({ page }) => {
  await setUpGemini(page);
  await page.route(/generativelanguage\.googleapis\.com\/v1beta\/models\/[^/?]+:streamGenerateContent/, (route) =>
    json(route, 429, {
      error: { code: 429, message: "Resource has been exhausted (e.g. check quota).", status: "RESOURCE_EXHAUSTED" },
    }),
  );
  await openScenario(page, "Bäcker", /Beim Bäcker/);
  await page.getByRole("button", { name: "Gespräch starten" }).click();

  const input = page.getByRole("textbox", { name: "Deine Antwort an Frau Becker" });
  await input.fill("Ich hätte gern zwei Brötchen.");
  await input.press("Enter");
  const alert = page.getByRole("alert").filter({ hasText: "Limit" });
  await expect(alert).toBeVisible();
  await expect(page.getByRole("log")).toContainText("Ich hätte gern zwei Brötchen.");

  await page.getByRole("button", { name: "Ohne KI weiter" }).click();
  await expect(page.getByRole("log")).toContainText("Ab hier geht es ohne KI weiter");
  await expect(alert).toBeHidden();
});
