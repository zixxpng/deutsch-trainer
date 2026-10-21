// Profil (WS-09, tasks 9.4 and 9.5): settings, "KI einrichten" with mocked providers (no real network), backup on
// device A and restore on device B (two browser contexts), corrupted files, the legacy import and "Alle Daten
// löschen". The legacy fixture is synthetic: the engine's legacy harness (packages/engine/test/legacy/twin.ts)
// simulated a learner for a few days in the old app's code and wrote its backup text; it holds no personal data.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { type BrowserContext, type Page, type Route, expect, test } from "@playwright/test";
import {
  emulateScheme,
  expectNoHorizontalScroll,
  expectNoSeriousA11yViolations,
  recordExternalRequests,
} from "./helpers.js";

const LEGACY = readFileSync(resolve(import.meta.dirname, "fixtures/legacy-backup.txt"), "utf8");
const outDir = resolve(import.meta.dirname, "../screenshots");

interface DbDump {
  events: { id: string }[];
  settings: { key: string; value: unknown }[];
  notes: unknown[];
  cardStates: unknown[];
  secrets: { key: string; value: string }[];
  state: unknown;
}

/** Reads the learner's database the way a second program would (test only). */
function dumpDb(page: Page): Promise<DbDump> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const r = indexedDB.open("deutsch-trainer");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fail(r.error);
    });
    const all = <T>(store: string) =>
      new Promise<T[]>((ok, fail) => {
        const r = db.transaction(store).objectStore(store).getAll();
        r.onsuccess = () => ok(r.result as T[]);
        r.onerror = () => fail(r.error);
      });
    const meta = await all<{ key: string; value: { state?: unknown } }>("meta");
    const out = {
      events: (await all<{ id: string }>("events")).sort((a, b) => a.id.localeCompare(b.id)),
      settings: (await all<{ key: string; value: unknown }>("settings")).sort((a, b) => a.key.localeCompare(b.key)),
      notes: await all("notes"),
      cardStates: await all("cardStates"),
      secrets: await all<{ key: string; value: string }>("secrets"),
      state: meta.find((m) => m.key === "derived.learnerState")?.value?.state ?? null,
    };
    db.close();
    return out;
  });
}

/** OptionCards are labels around a visually hidden radio: tap the card, as a learner does. */
const pickOption = (page: Page, name: RegExp, role: "radio" | "switch" = "radio") =>
  page
    .locator("label")
    .filter({ has: page.getByRole(role, { name }) })
    .click();

const h1 = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });

async function openData(page: Page) {
  await page.goto("/profil/daten");
  await expect(h1(page, "Daten und Sicherung")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sicherung herunterladen" })).toBeVisible();
}

async function importLegacy(page: Page) {
  await page.getByLabel("Sicherungstext der alten Version").fill(LEGACY);
  await page.getByRole("button", { name: "Übernehmen" }).click();
  await expect(page.getByText("Alte Daten übernommen")).toBeVisible();
}

async function downloadBackup(page: Page): Promise<{ name: string; text: string }> {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Sicherung herunterladen" }).click();
  const d = await download;
  await expect(page.getByText("Sicherung erstellt")).toBeVisible();
  return { name: d.suggestedFilename(), text: readFileSync(await d.path(), "utf8") };
}

async function chooseBackup(page: Page, name: string, text: string) {
  await page
    .getByTestId("backup-file")
    .setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(text, "utf8") });
  await expect(page.getByText(`Ausgewählt: ${name}`)).toBeVisible();
}

test.describe("Profil", () => {
  test("settings persist and the screens pass axe in light and dark", async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "").origin;
    const external = recordExternalRequests(page, (url) => url.origin === origin);
    await page.goto("/profil");
    await expect(h1(page, "Profil")).toBeVisible();

    const level = page.getByRole("radiogroup", { name: "Niveau" });
    await level.getByRole("radio", { name: "B1" }).click();
    await page.getByRole("toolbar", { name: "Ziele" }).getByRole("button", { name: "Beruf" }).click();
    await page.getByRole("radiogroup", { name: "Minuten pro Tag" }).getByRole("radio", { name: "20" }).click();
    await page.getByRole("toolbar", { name: "Interessen" }).getByRole("button", { name: "Technik" }).click();
    await expect(page.getByRole("heading", { name: "Darstellung" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("radiogroup", { name: "Niveau" }).getByRole("radio", { name: "B1" })).toBeChecked();
    await expect(page.getByRole("toolbar", { name: "Ziele" }).getByRole("button", { name: "Beruf" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const profile = (await dumpDb(page)).settings.find((s) => s.key === "learner.profile")?.value;
    expect(profile).toMatchObject({ level: "B1", goals: ["beruf"], interests: ["technik"], dailyMinutes: 20 });

    for (const scheme of ["light", "dark"] as const) {
      await emulateScheme(page, scheme);
      for (const [path, title] of [
        ["/profil", "Profil"],
        ["/profil/ki", "KI einrichten"],
        ["/profil/daten", "Daten und Sicherung"],
        ["/profil/lizenzen", "Über und Lizenzen"],
      ] as const) {
        await page.goto(path);
        await expect(h1(page, title)).toBeVisible();
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
        await expectNoSeriousA11yViolations(page);
        await expectNoHorizontalScroll(page);
      }
    }
    expect(external).toEqual([]);
  });

  test("backup on device A, restore on device B gives the same learner state", async ({ browser, page }) => {
    // Device A: progress from the old version, a level, then a backup file.
    await openData(page);
    await importLegacy(page);
    await page.goto("/profil");
    await page.getByRole("radiogroup", { name: "Niveau" }).getByRole("radio", { name: "C1" }).click();
    await openData(page);
    const backup = await downloadBackup(page);
    expect(backup.name).toMatch(/^deutsch-trainer-sicherung-\d{4}-\d{2}-\d{2}\.json$/);
    const a = await dumpDb(page);
    expect(a.events.length).toBeGreaterThan(10);
    expect(a.state).not.toBeNull();

    // Device B: a fresh browser context (its own IndexedDB).
    const deviceB: BrowserContext = await browser.newContext({ viewport: page.viewportSize() });
    const pageB = await deviceB.newPage();
    await openData(pageB);
    await chooseBackup(pageB, backup.name, backup.text);
    await pageB.getByRole("button", { name: "Sicherung laden" }).last().click();
    await expect(pageB.getByText("Sicherung geladen")).toBeVisible();
    await expect(pageB.getByText(`${a.events.length} Einträge aus deinem Lernverlauf`)).toBeVisible();

    const b = await dumpDb(pageB);
    expect(b.events).toEqual(a.events);
    expect(b.settings).toEqual(a.settings);
    expect(b.notes).toEqual(a.notes);
    expect(b.cardStates).toEqual(a.cardStates);
    expect(b.state).toEqual(a.state);
    await pageB.goto("/profil");
    await expect(pageB.getByRole("radiogroup", { name: "Niveau" }).getByRole("radio", { name: "C1" })).toBeChecked();

    // Replacing asks first; restoring the same file again changes nothing.
    await openData(pageB);
    await chooseBackup(pageB, backup.name, backup.text);
    await pageB.getByRole("radiogroup", { name: "So übernehmen" }).getByRole("radio", { name: "Ersetzen" }).click();
    await pageB.getByRole("button", { name: "Sicherung laden" }).last().click();
    const dialog = pageB.getByRole("dialog", { name: "Lernstand ersetzen?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Ersetzen" }).click();
    await expect(pageB.getByText("Sicherung geladen")).toBeVisible();
    expect((await dumpDb(pageB)).events).toEqual(a.events);
    await deviceB.close();
  });

  test("a damaged or foreign file is rejected with a clear message and changes nothing", async ({ page }) => {
    await openData(page);
    await importLegacy(page);
    const before = await dumpDb(page);
    const { text } = await downloadBackup(page);

    await chooseBackup(page, "kaputt.json", text.slice(0, Math.floor(text.length / 2)));
    await page.getByRole("button", { name: "Sicherung laden" }).last().click();
    await expect(page.getByRole("alert")).toContainText("Die Datei ist beschädigt und lässt sich nicht lesen.");

    await chooseBackup(page, "fremd.json", JSON.stringify({ hello: "world" }));
    await page.getByRole("button", { name: "Sicherung laden" }).last().click();
    await expect(page.getByRole("alert")).toContainText("Diese Datei ist keine Sicherung des Deutsch-Trainers.");

    await chooseBackup(page, "alt.json", LEGACY);
    await page.getByRole("button", { name: "Sicherung laden" }).last().click();
    await expect(page.getByRole("alert")).toContainText("Daten aus der alten Version übernehmen");

    const broken = JSON.parse(text) as { events: { ts: unknown }[] };
    if (broken.events[0]) broken.events[0].ts = "gestern";
    await chooseBackup(page, "veraendert.json", JSON.stringify(broken));
    await page.getByRole("button", { name: "Sicherung laden" }).last().click();
    await expect(page.getByRole("alert")).toContainText("unvollständig oder beschädigt");

    expect((await dumpDb(page)).events).toEqual(before.events);
  });

  test("the old version's data is taken over once; wrong text gets a German message", async ({ page }) => {
    await openData(page);
    await page.getByLabel("Sicherungstext der alten Version").fill("das ist kein Sicherungstext");
    await page.getByRole("button", { name: "Übernehmen" }).click();
    await expect(page.getByRole("alert")).toContainText("Das ist kein gültiger Sicherungstext.");

    await page.getByTestId("legacy-file").setInputFiles({
      name: "alte-sicherung.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(LEGACY, "utf8"),
    });
    await expect(page.getByLabel("Sicherungstext der alten Version")).toHaveValue(LEGACY);
    await page.getByRole("button", { name: "Übernehmen" }).click();
    await expect(page.getByText("Alte Daten übernommen")).toBeVisible();
    await expect(page.getByText(/Themen mit Lernstand/)).toBeVisible();
    const once = (await dumpDb(page)).events.length;

    await page.getByLabel("Sicherungstext der alten Version").fill(LEGACY);
    await page.getByRole("button", { name: "Übernehmen" }).click();
    await expect(page.getByText("Diese Daten hast du schon übernommen.")).toBeVisible();
    expect((await dumpDb(page)).events.length).toBe(once);

    // The placement level of the old version became the profile's level.
    await page.goto("/profil");
    await expect(page.getByRole("radiogroup", { name: "Niveau" }).getByRole("radio", { checked: true })).toHaveCount(1);
  });

  test("Alle Daten löschen needs a typed confirmation and resets the comfort settings", async ({ page }) => {
    await page.goto("/profil");
    await page.getByRole("radiogroup", { name: "Farbschema" }).getByRole("radio", { name: "Dunkel" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await openData(page);
    await importLegacy(page);
    await page.getByRole("button", { name: "Alle Daten löschen" }).click();
    const dialog = page.getByRole("dialog", { name: "Wirklich alles löschen?" });
    const confirm = dialog.getByRole("button", { name: "Endgültig löschen" });
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel("Tippe zur Bestätigung „löschen“ ein").fill("löschen");
    await confirm.click();
    await expect(page.getByText("Alle Daten wurden gelöscht")).toBeVisible();
    const db = await dumpDb(page);
    expect(db.events).toEqual([]);
    expect(db.settings).toEqual([]);
    await expect(page.getByText("Du hast noch keine Sicherung gemacht.")).toBeVisible();
    // Back to the defaults: the light theme (owner decision 10).
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });
});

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

test.describe("KI einrichten", () => {
  test("connects OpenRouter on a phone in a few taps (OAuth redirect and provider mocked)", async ({ page }) => {
    const consoleText: string[] = [];
    page.on("console", (m) => consoleText.push(m.text()));
    let exchange: Record<string, unknown> | null = null;

    // openrouter.ai's sign-in page: one "Zulassen" button that returns to the app with a one-time code.
    await page.route(/^https:\/\/openrouter\.ai\/auth\?/, (route) => {
      const url = new URL(route.request().url());
      const back = new URL(url.searchParams.get("callback_url") ?? "");
      back.searchParams.set("code", "mock-code-123");
      expect(url.searchParams.get("code_challenge_method")).toBe("S256");
      expect(url.searchParams.get("code_challenge")).toMatch(/^[\w-]{43}$/);
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html lang="en"><title>OpenRouter</title><main><h1>Authorize</h1>
          <a href="${back.toString()}">Zulassen</a></main></html>`,
      });
    });
    await page.route("https://openrouter.ai/api/v1/auth/keys", (route) => {
      if (route.request().method() === "POST") exchange = route.request().postDataJSON() as Record<string, unknown>;
      return json(route, 200, { key: "sk-or-v1-mocked-learner-key", user_id: "user_mock" });
    });
    await page.route("https://openrouter.ai/api/v1/models", (route) => {
      expect(route.request().headers().authorization).toBe("Bearer sk-or-v1-mocked-learner-key");
      return json(route, 200, { data: [{ id: "openrouter/free" }, { id: "vendor/model:free" }] });
    });

    const started = Date.now();
    await page.goto("/profil/ki");
    await expect(h1(page, "KI einrichten")).toBeVisible();
    await pickOption(page, /OpenRouter/); // tap 1
    await page.getByRole("button", { name: "Mit OpenRouter verbinden" }).click(); // tap 2
    await expect(page).toHaveURL(/openrouter\.ai\/auth/);
    await page.getByRole("link", { name: "Zulassen" }).click(); // tap 3, on openrouter.ai

    await expect(page.getByText("Mit OpenRouter verbunden")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Verbunden mit OpenRouter" })).toBeVisible();
    expect(Date.now() - started).toBeLessThan(60_000);
    await expect(page).toHaveURL(/\/profil\/ki$/); // the one-time code is gone from the address
    expect(exchange).toMatchObject({ code: "mock-code-123", code_challenge_method: "S256" });
    expect(String((exchange as Record<string, unknown> | null)?.code_verifier ?? "")).toHaveLength(43);

    await page.getByRole("button", { name: "Verbindung testen" }).click();
    await expect(page.getByText(/Verbindung klappt/)).toBeVisible();

    const db = await dumpDb(page);
    const ai = db.settings.find((s) => s.key === "ai.settings")?.value as { active: string; providers: unknown[] };
    expect(ai.active).toBe("openrouter");
    expect(JSON.stringify(db.settings)).not.toContain("sk-or-v1-mocked-learner-key");
    expect(db.secrets).toEqual([{ key: "ai.key.openrouter", value: "sk-or-v1-mocked-learner-key" }]);
    expect(consoleText.join("\n")).not.toContain("sk-or-v1-mocked-learner-key");

    // A backup leaves the key out unless "Mit KI-Schlüsseln" is ticked.
    await openData(page);
    const plain = await downloadBackup(page);
    expect(plain.text).not.toContain("sk-or-v1-mocked-learner-key");
    await pickOption(page, /Mit KI-Schlüsseln/, "switch");
    const withKeys = await downloadBackup(page);
    expect(JSON.parse(withKeys.text).keys).toEqual({ "ai.key.openrouter": "sk-or-v1-mocked-learner-key" });

    await page.goto("/profil/ki");
    await page.getByRole("button", { name: "Schlüssel entfernen" }).click();
    await expect(page.getByText("Entfernt. Du lernst jetzt ohne KI.")).toBeVisible();
    expect((await dumpDb(page)).secrets).toEqual([]);
  });

  test("own Gemini key: a wrong key is refused, a right one is saved with the recommended model", async ({ page }) => {
    await page.route(/^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\?/, (route) => {
      const key = route.request().headers()["x-goog-api-key"];
      if (route.request().method() !== "OPTIONS" && key !== "AIza-mock-good") {
        return json(route, 400, {
          error: {
            code: 400,
            message: "API key not valid. Please pass a valid API key.",
            status: "INVALID_ARGUMENT",
            details: [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: "API_KEY_INVALID" }],
          },
        });
      }
      return json(route, 200, {
        models: [
          {
            name: "models/gemini-3.8-flash",
            displayName: "Gemini 3.8 Flash",
            supportedGenerationMethods: ["generateContent"],
          },
          { name: "models/gemini-embedding-001", supportedGenerationMethods: ["embedContent"] },
        ],
      });
    });

    await page.goto("/profil/ki");
    await pickOption(page, /Eigener Schlüssel/);
    await expect(page.getByLabel("Anbieter")).toHaveValue("gemini");
    await expect(page.getByText(/Laut Anbieter je nach Modell begrenzt/)).toBeVisible();
    await expect(page.getByText(/Wenn du einen Online-Anbieter nutzt/)).toBeVisible();

    await page.getByLabel("API-Schlüssel").fill("AIza-mock-bad");
    await page.getByRole("button", { name: "Speichern und verwenden" }).click();
    await expect(page.getByRole("alert")).toContainText("Der Schlüssel wurde abgelehnt.");
    expect((await dumpDb(page)).secrets).toEqual([]);

    await page.getByLabel("API-Schlüssel").fill("AIza-mock-good");
    await page.getByRole("button", { name: "Verbindung testen" }).click();
    await expect(page.getByText("Verbindung klappt. 1 Modell gefunden.")).toBeVisible();
    await expect(page.getByLabel("Modell", { exact: true })).toHaveValue("gemini-3.8-flash");
    await page.getByRole("button", { name: "Speichern und verwenden" }).click();
    await expect(page.getByText("Google AI Studio (Gemini) ist eingerichtet.")).toBeVisible();
    const db = await dumpDb(page);
    const ai = db.settings.find((s) => s.key === "ai.settings")?.value as {
      active: string;
      providers: { id: string; model?: string; keyRef?: string }[];
    };
    expect(ai.active).toBe("gemini");
    expect(ai.providers[0]).toMatchObject({ id: "gemini", model: "gemini-3.8-flash", keyRef: "ai.key.gemini" });

    await pickOption(page, /Ohne KI/);
    await page.getByRole("button", { name: "Ohne KI lernen" }).click();
    await expect(page.getByText("Du lernst jetzt ohne KI.")).toBeVisible();
  });

  test("a local model: the setup explains how to allow this page and lists the installed models", async ({ page }) => {
    await page.route("http://localhost:11434/api/tags", (route) =>
      json(route, 200, { models: [{ name: "gemma3:12b", size: 8_100_000_000, details: { parameter_size: "12B" } }] }),
    );
    await page.goto("/profil/ki");
    await pickOption(page, /Auf diesem Computer/);
    await expect(page.getByText(/OLLAMA_ORIGINS=http:\/\/localhost:\d+ ollama serve/)).toBeVisible();
    await page.getByRole("button", { name: "Verbindung testen" }).click();
    await expect(page.getByText("Verbindung klappt. 1 Modell gefunden.")).toBeVisible();
    await page.getByRole("button", { name: "Speichern und verwenden" }).click();
    await expect(page.getByText("Ollama ist eingerichtet.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Verbunden mit Ollama" })).toBeVisible();
  });
});

test("capture Profil screenshots", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "captured once; sizes are set per shot");
  for (const size of [
    { name: "390", width: 390, height: 844 },
    { name: "1280", width: 1280, height: 800 },
  ]) {
    await page.setViewportSize({ width: size.width, height: size.height });
    for (const scheme of ["light", "dark"] as const) {
      await emulateScheme(page, scheme);
      for (const [path, file] of [
        ["/profil", "profil"],
        ["/profil/ki", "profil-ki"],
        ["/profil/daten", "profil-daten"],
        ["/profil/lizenzen", "profil-lizenzen"],
      ] as const) {
        await page.goto(path);
        await page.getByRole("heading", { level: 1 }).waitFor();
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
        const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width: size.width, height: Math.max(size.height, pageHeight) });
        await page.screenshot({
          path: `${outDir}/${file}-${size.name}-${scheme}.png`,
          fullPage: true,
          animations: "disabled",
        });
        await page.setViewportSize({ width: size.width, height: size.height });
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/profil/ki");
  await pickOption(page, /OpenRouter/);
  await page.setViewportSize({ width: 390, height: await page.evaluate(() => document.documentElement.scrollHeight) });
  await page.screenshot({
    path: `${outDir}/profil-ki-openrouter-390-light.png`,
    fullPage: true,
    animations: "disabled",
  });
});
