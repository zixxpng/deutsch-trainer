// Lesen (WS-05) with mocked sources: the hub shows the learner's own texts next to the day's texts and filters them,
// Deutsch-Lesen.com texts come whole through the local server's relay, the reader highlights words in five colours
// (kept across a reload), the word sheet saves a flashcard, own texts bring their highlights and notes, the Selbsttest
// and telc Teil 1 run and record `lesen` events, and a pasted or imported text can be read and deleted again. Plus axe
// in light and dark and 360 px without horizontal scrolling.

import { type Page, expect, test } from "@playwright/test";
import { isDailySource, mockDailySources, mockLocalRelay } from "./fixtures/daily-sources.js";
import {
  emulateScheme,
  expectNoHorizontalScroll,
  expectNoSeriousA11yViolations,
  recordExternalRequests,
} from "./helpers.js";

const OWN = "/lesen/mein-der-schritt-in-die-selbststandigkeit";
const OWN_TITLE = "Der Schritt in die Selbstständigkeit";
const TELC = "/lesen/mein-ki-assistenten-die-stille-revolution-der-menschlichen-kognit";
const DEUTSCH_LESEN = "/lesen/deutsch-lesen-gruene-daecher-b2";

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

const readerText = (page: Page) => page.locator("[data-reader-text]");
const word = (page: Page, text: string) =>
  readerText(page)
    .locator("[data-ti]")
    .filter({ hasText: new RegExp(`^${text}$`) })
    .first();
const pens = (page: Page) => page.getByRole("radiogroup", { name: "Stift" });

test.beforeEach(async ({ page }) => {
  await mockDailySources(page);
});

for (const scheme of ["light", "dark"] as const) {
  test(`Lesen hub, readers, word sheet and practice pass axe and fit 360 px (${scheme})`, async ({ page, baseURL }) => {
    await emulateScheme(page, scheme);
    const origin = new URL(baseURL ?? "").origin;
    const external = recordExternalRequests(page, (url) => url.origin === origin || isDailySource(url));
    for (const [href, title] of [
      ["/lesen", "Lesen"],
      ["/lesen/klexikon-bahnhof", "Bahnhof"],
      ["/lesen/klexikon-bahnhof/ueben", "Übungen: Bahnhof"],
      [OWN, OWN_TITLE],
      [`${OWN}/selbsttest`, `Selbsttest: ${OWN_TITLE}`],
      [`${TELC}/telc`, /^telc Teil 1: KI-Assistenten/],
    ] as const) {
      await test.step(href, async () => {
        await page.goto(href);
        await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
        await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
        await expectNoSeriousA11yViolations(page);
        await expectNoHorizontalScroll(page);
      });
    }
    await test.step("word sheet", async () => {
      await page.goto(OWN);
      await readerText(page)
        .getByRole("button", { name: /^Vorgaben/ })
        .click();
      await expect(page.getByRole("dialog", { name: "Vorgaben" })).toBeVisible();
      await expectNoSeriousA11yViolations(page);
    });
    expect(external).toEqual([]);
  });
}

test("the hub shows own texts and the day's texts and filters them by source, level and topic", async ({ page }) => {
  await page.goto("/lesen");
  // Phones swipe through all 19; wider screens show six and "13 weitere Texte zeigen".
  const mine = page.getByRole("list", { name: "19 eigene Texte" });
  const more = page.getByRole("button", { name: "13 weitere Texte zeigen" });
  await expect(mine).toBeVisible();
  if (await more.isVisible()) await more.click();
  await expect(mine.getByRole("link")).toHaveCount(19);
  const all = page.getByRole("list", { name: /^\d+ Texte$/ });
  await expect(all.getByRole("link")).toHaveCount(25);
  await expect(page.getByText("Leg dein Niveau im Profil fest")).toBeVisible();

  // Deutsch-Lesen.com sends no CORS headers: on a static host (no local relay) the browser leaves it out without
  // calling it unreachable, and the axe test above fails on any request to the site itself.
  const sources = page.getByRole("radiogroup", { name: "Quelle filtern" });
  await expect(sources.getByRole("radio", { name: "Deutsch-Lesen.com" })).toHaveCount(0);
  await expect(page.getByText(/Nicht erreichbar/)).toHaveCount(0);
  await sources.getByRole("radio", { name: "Wikivoyage" }).click();
  await expect(page.getByRole("list", { name: "1 Text" }).getByRole("link", { name: /Hafenstadt/ })).toBeVisible();
  await sources.getByRole("radio", { name: "Wikipedia" }).click();
  await page.getByRole("radiogroup", { name: "Niveau filtern" }).getByRole("radio", { name: "C1" }).click();
  await expect(page.getByRole("list", { name: "1 Text" }).getByRole("link", { name: /Stadtbibliothek/ })).toBeVisible();

  await sources.getByRole("radio", { name: "Alle" }).click();
  await page.getByRole("radiogroup", { name: "Niveau filtern" }).getByRole("radio", { name: "Alle" }).click();
  await page.getByRole("radiogroup", { name: "Thema filtern" }).getByRole("radio", { name: "Stadt" }).click();
  await expect(page.getByRole("list", { name: "2 Texte" })).toBeVisible();

  // Real German sites are links only, opened in a new tab.
  await expect(page.getByRole("link", { name: /nachrichtenleicht/ })).toHaveAttribute("target", "_blank");
});

test("the reader highlights words with a pen, keeps them and saves one as a flashcard", async ({ page }) => {
  await page.goto("/lesen/klexikon-bahnhof");
  await expect(page.getByRole("heading", { level: 1, name: "Bahnhof" })).toBeVisible();
  await expect(page.getByText(/aus dem Klexikon/)).toBeVisible();
  await expect(page.getByRole("link", { name: "CC BY-SA 4.0" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Im Original auf Klexikon weiterlesen/ })).toHaveAttribute(
    "href",
    "https://klexikon.zum.de/wiki/Bahnhof",
  );

  // Take the Nomen pen, tap a word, put the pen down again.
  await pens(page).getByRole("radio", { name: "Nomen" }).click();
  await expect(page.getByText(/Stift: Nomen/)).toBeVisible();
  await word(page, "Buchhandlung").click();
  const mark = readerText(page).getByRole("button", { name: "Buchhandlung (Nomen)" });
  await expect(mark).toBeVisible();
  await pens(page).getByRole("radio", { name: "Nomen" }).click();
  await expect(page.getByText(/Stift: Nomen/)).toHaveCount(0);

  const vocab = page.getByRole("complementary", { name: "Dein Wortschatz" });
  await expect(vocab.getByRole("button", { name: "Buchhandlung" })).toBeVisible();

  // Without a pen a tap opens the word sheet: the word in its sentence, a flashcard from it.
  await mark.click();
  const sheet = page.getByRole("dialog", { name: "Buchhandlung" });
  await expect(sheet.getByText(/manchmal eine Buchhandlung/)).toBeVisible();
  await sheet.getByRole("button", { name: "Als Karteikarte speichern" }).click();
  await expect(page.getByText(/Buchhandlung.*ist bei deinen Karteikarten/).first()).toBeVisible();

  await page.reload();
  await expect(readerText(page).getByRole("button", { name: "Buchhandlung (Nomen)" })).toBeVisible();
});

test("the exercises run one at a time and record lesen events that survive a reload", async ({ page }) => {
  await page.goto("/lesen/klexikon-bahnhof");
  await page.getByRole("link", { name: /Übungen zum Text/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Übungen: Bahnhof" })).toBeVisible();
  // Answer the first item (an article choice) with the keyboard: pick option 1, check, go on.
  await expect(page.getByRole("heading", { level: 2, name: "Welcher Artikel passt?" })).toBeVisible();
  await page.locator("body").press("1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Weiter" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await lesenEvents(page)).filter((e) => e.meta?.article).length).toBe(1);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Übungen: Bahnhof" })).toBeVisible();
  expect((await lesenEvents(page)).filter((e) => e.meta?.article)).toHaveLength(1);
});

test("an own text brings its highlights and notes, and its Selbsttest asks them", async ({ page }) => {
  await page.goto("/lesen");
  await page
    .getByRole("list", { name: "19 eigene Texte" })
    .getByRole("link", { name: /Der Konflikt der Generationen/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Der Konflikt der Generationen" })).toBeVisible();
  await expect(readerText(page).locator("[data-mark-from]").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Deine Notizen" })).toBeVisible();
  await expect(page.getByText("Dein Text. Er bleibt auf diesem Gerät")).toBeVisible();
  // Texts that come with the app cannot be deleted.
  await expect(page.getByRole("button", { name: "Text löschen" })).toHaveCount(0);

  await page.getByRole("link", { name: /Selbsttest/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^Selbsttest: / })).toBeVisible();
  // An item is typed (with the base form from the notes) or chosen from other highlights.
  const typed = page.getByRole("textbox", { name: "Deine Antwort" });
  if (await typed.isVisible()) await typed.fill("weiß nicht");
  else await page.locator("body").press("1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Weiter" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await lesenEvents(page)).filter((e) => e.meta?.article).length).toBe(1);
});

test("through the local server, Deutsch-Lesen.com texts come whole, with sections, licence and telc Teil 1", async ({
  page,
}) => {
  await mockLocalRelay(page);
  await page.goto("/lesen");
  await expect(page.getByRole("list", { name: /^\d+ Texte$/ }).getByRole("link")).toHaveCount(27);
  await page
    .getByRole("radiogroup", { name: "Quelle filtern" })
    .getByRole("radio", { name: "Deutsch-Lesen.com" })
    .click();
  await expect(page.getByRole("list", { name: "2 Texte" }).getByRole("link", { name: /Viertagewoche/ })).toBeVisible();

  await page.goto(DEUTSCH_LESEN);
  await expect(page.getByRole("heading", { level: 1, name: "Mehr Grün auf den Dächern" })).toBeVisible();
  for (const h of ["Ein Programm für die ganze Stadt", "Kühler im Sommer", "Nicht jedes Dach ist geeignet"]) {
    await expect(readerText(page).getByRole("heading", { name: h })).toBeVisible();
  }
  await expect(readerText(page)).toContainText("Diese Prüfung bezahlt die Stadt ebenfalls.");
  await expect(readerText(page)).not.toContainText(/Quiz|Lizenz/);
  await expect(page.getByRole("link", { name: "CC BY-NC 4.0" })).toHaveAttribute(
    "href",
    "https://creativecommons.org/licenses/by-nc/4.0/deed.de",
  );
  await expect(page.getByRole("link", { name: /^Quiz und andere Niveaus auf Deutsch-Lesen\.com/ })).toHaveAttribute(
    "href",
    "https://deutsch-lesen.com/article/gruene-daecher/B2/",
  );
  await expectNoSeriousA11yViolations(page);
  await page.getByRole("link", { name: /telc B2 Teil 1/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "telc Teil 1: Mehr Grün auf den Dächern" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Überschrift wählen" })).toHaveCount(3);
});

test("telc Teil 1 matches headings to sections and records the answers", async ({ page }) => {
  await page.goto(TELC);
  await page.getByRole("link", { name: /telc B2 Teil 1/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^telc Teil 1: / })).toBeVisible();
  const choices = page.getByRole("combobox", { name: "Überschrift wählen" });
  const n = await choices.count();
  expect(n).toBeGreaterThanOrEqual(3);
  for (let i = 0; i < n; i++) await choices.nth(i).selectOption({ index: i + 1 });
  await page.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.getByRole("heading", { name: new RegExp(`^\\d von ${n} richtig$`) })).toBeVisible();
  await expect.poll(async () => (await lesenEvents(page)).filter((e) => e.meta?.telc).length).toBe(n);
});

test("a pasted text opens in the reader with its bold words marked, and can be deleted", async ({ page }) => {
  await page.goto("/lesen");
  await page.getByRole("button", { name: "Text einfügen" }).click();
  const sheet = page.getByRole("dialog", { name: "Text einfügen" });
  await sheet.getByRole("textbox", { name: "Titel" }).fill("Mein Wochenende");
  await sheet
    .getByRole("textbox", { name: "Text" })
    .fill(
      "Am Samstag bin ich früh aufgestanden und mit dem Fahrrad zum **Wochenmarkt** gefahren. Dort habe ich frisches Obst, Gemüse und Brot gekauft und mit einer Nachbarin gesprochen, die jeden Samstag dort ist. Am Nachmittag habe ich gelesen und einen langen Spaziergang am Fluss gemacht. Am Abend haben Freunde bei mir gekocht, und wir haben bis spät in die Nacht zusammen gesessen und gelacht.",
    );
  await sheet.getByRole("button", { name: "Speichern und lesen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mein Wochenende" })).toBeVisible();
  await expect(readerText(page).getByRole("button", { name: "Wochenmarkt (Nomen)" })).toBeVisible();

  await page.getByRole("button", { name: "Text löschen" }).click();
  await page.getByRole("dialog", { name: "Text löschen" }).getByRole("button", { name: "Text löschen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lesen" })).toBeVisible();
  await expect(page.getByRole("list", { name: "19 eigene Texte" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Mein Wochenende/ })).toHaveCount(0);
});

test("an imported Markdown file keeps its Obsidian highlights", async ({ page }) => {
  await page.goto("/lesen");
  const markdown = [
    "Ich lerne seit einem Jahr Deutsch. Am Anfang war die <mark style='background: #FFB86CA6;'>Aussprache</mark> schwer, aber jetzt verstehe ich schon viele Gespräche.",
    "",
    "Jeden Morgen lese ich einen kurzen Text und ==schreibe== neue Wörter in mein Heft. Am Wochenende sehe ich Filme mit Untertiteln und spreche mit einer Tandempartnerin aus Köln. So wird mein Deutsch jeden Tag ein bisschen besser.",
  ].join("\n");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Datei importieren" }).click();
  await (await chooser).setFiles({ name: "Mein Deutsch.md", mimeType: "text/markdown", buffer: Buffer.from(markdown) });
  await expect(page.getByRole("heading", { level: 1, name: "Mein Deutsch" })).toBeVisible();
  await expect(readerText(page).getByRole("button", { name: "Aussprache (Nomen)" })).toBeVisible();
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
