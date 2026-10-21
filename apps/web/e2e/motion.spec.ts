// WS-01 motion (task 1.4): feedback micro-interactions, list stagger, flashcard flip, sheet drag-to-dismiss and page
// transitions run with motion on, and nothing moves with reduced motion, from the system or the comfort setting.

import { type Locator, type Page, expect, test } from "@playwright/test";

const GALLERY = "/dev/ui";

interface Running {
  name: string;
  duration: number;
  delay: number;
  target: string;
}

/** Every animation and transition in the document right now (CSS animations, transitions, view transitions). */
function running(page: Page): Promise<Running[]> {
  return page.evaluate(() =>
    document.getAnimations().map((a) => {
      const timing = a.effect?.getComputedTiming();
      const effect = a.effect as KeyframeEffect | null;
      const el = effect?.target as Element | null;
      return {
        name:
          (a as CSSAnimation).animationName ??
          (a as CSSTransition).transitionProperty ??
          (a.constructor?.name || "animation"),
        duration: Number(timing?.duration ?? 0),
        delay: Number(timing?.delay ?? 0),
        target: `${el?.tagName ?? "?"}${effect?.pseudoElement ?? ""}`,
      };
    }),
  );
}

async function expectStill(page: Page, label: string) {
  const moving = (await running(page)).filter((a) => a.duration > 0.01 || a.delay > 0);
  expect(moving, label).toEqual([]);
}

/** A choice option: the radio input is visually hidden, so press its label (the whole row). */
const option = (scope: Locator, name: string) =>
  scope.locator("label", { has: scope.page().getByRole("radio", { name, exact: true }) });

async function chooseWrongAnswer(page: Page) {
  const exercise = page.getByRole("region", { name: "Ergänze im Konjunktiv II." });
  await option(exercise, "habe").click();
  await exercise.getByRole("button", { name: "Prüfen" }).click();
  await expect(exercise.getByText("Noch nicht.")).toBeVisible();
  return exercise;
}

test.describe("with motion", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });

  test("a wrong answer nudges, a correct one pops the check", async ({ page }) => {
    await page.goto(GALLERY);
    const exercise = await chooseWrongAnswer(page);
    await expect(exercise.locator("[data-feedback-motion=nudge]")).toBeVisible();
    expect((await running(page)).map((a) => a.name)).toContain("nudge");

    await exercise.getByRole("button", { name: "Weiter" }).click();
    await option(exercise, "hätte").click();
    await exercise.getByRole("button", { name: "Prüfen" }).click();
    await expect(exercise.locator("[data-feedback-motion=pop]")).toBeVisible();
    const names = (await running(page)).map((a) => a.name);
    expect(names).toContain("pop");
    // Durations come from the tokens: 120-280 ms.
    for (const a of await running(page)) if (a.name === "pop" || a.name === "nudge") expect(a.duration).toBe(280);
  });

  test("a list staggers on first load only", async ({ page }) => {
    await page.goto(GALLERY);
    const list = page.getByRole("list", { name: "Beispiele" });
    await expect(list).toHaveAttribute("data-stagger", "true");
    await expect(list).not.toHaveAttribute("data-stagger", { timeout: 2000 });
    // Back on the page in the same visit: no stagger again.
    await page.getByRole("link", { name: "Grammatik nachschlagen" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Grammatik" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("list", { name: "Beispiele" })).not.toHaveAttribute("data-stagger");
  });

  test("navigation runs a view transition on the page content", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __vt: number };
      w.__vt = 0;
      const original = document.startViewTransition?.bind(document);
      if (original)
        document.startViewTransition = ((arg: never) => {
          w.__vt++;
          return original(arg);
        }) as typeof document.startViewTransition;
    });
    await page.goto("/");
    await page.getByRole("navigation", { name: "Hauptnavigation" }).getByRole("link", { name: "Kurs" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Kurs" })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __vt: number }).__vt)).toBeGreaterThan(0);
    expect(
      await page.evaluate(() => getComputedStyle(document.getElementById("main") as Element).viewTransitionName),
    ).toBe("page");
  });

  test("the sheet closes when dragged down on a phone and springs back after a short pull", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "drag-to-dismiss is for the bottom sheet on phones");
    await page.goto(GALLERY);
    const open = page.getByRole("button", { name: "Filter öffnen" });
    const sheet = page.getByRole("dialog", { name: "Filter" });
    const handle = page.locator("[data-sheet-handle]");

    const drag = async (dy: number) => {
      const box = await handle.boundingBox();
      if (!box) throw new Error("no handle");
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let i = 1; i <= 10; i++) await page.mouse.move(x, y + (dy * i) / 10);
      await page.mouse.up();
    };

    await open.click();
    await expect(sheet).toBeVisible();
    await page.waitForTimeout(400);
    await drag(30);
    await expect(sheet).toBeVisible();
    await expect
      .poll(() => sheet.evaluate((el) => (el.closest(".rounded-t-xl") as HTMLElement).style.transform))
      .toBe("");

    await drag(400);
    await expect(sheet).toBeHidden();
    await expect(open).toBeFocused();
  });

  test("performance note: frames during the flashcard flip and the sheet", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "measured once, at phone size");
    // A rough lab number for the PR, not a gate: Chrome with 4x CPU throttling on this machine. The 60 fps target
    // on a mid-range Android phone is a manual check with a real device later.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(GALLERY);

    const frames = (ms: number) =>
      page.evaluate(
        (duration) =>
          new Promise<number[]>((done) => {
            const out: number[] = [];
            let last = performance.now();
            const start = last;
            const tick = (t: number) => {
              out.push(t - last);
              last = t;
              if (t - start < duration) requestAnimationFrame(tick);
              else done(out);
            };
            requestAnimationFrame(tick);
          }),
        ms,
      );
    const summary = (f: number[]) => {
      const sorted = [...f].sort((a, b) => a - b);
      const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
      return { frames: f.length, avgMs: +(f.reduce((s, x) => s + x, 0) / f.length).toFixed(1), p95Ms: +p95.toFixed(1) };
    };

    const card = page.getByRole("button", { name: "Antwort zeigen" });
    await card.scrollIntoViewIfNeeded();
    const flipFrames = frames(400);
    await card.click();
    const flip = summary(await flipFrames);

    await page.getByRole("button", { name: "Filter öffnen" }).click();
    const sheetFrames = await frames(400);
    const sheet = summary(sheetFrames);
    info.annotations.push({
      type: "perf",
      description: `flip ${JSON.stringify(flip)}; sheet ${JSON.stringify(sheet)}`,
    });
    console.log(`[perf] flip ${JSON.stringify(flip)} sheet ${JSON.stringify(sheet)}`);
    expect(flip.frames).toBeGreaterThan(0);
  });
});

for (const source of ["system", "comfort setting"] as const) {
  test(`nothing moves with reduced motion (${source})`, async ({ page }, info) => {
    if (source === "system") await page.emulateMedia({ reducedMotion: "reduce" });
    else {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.addInitScript(() => localStorage.setItem("dt-comfort", JSON.stringify({ motion: "reduce" })));
    }
    await page.goto(GALLERY);
    await expect(page.getByRole("heading", { level: 1, name: "Komponenten" })).toBeVisible();
    if (source !== "system") await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    // Stagger, feedback panels and every enter animation of the gallery on load.
    await expectStill(page, "page load");

    await chooseWrongAnswer(page);
    await expectStill(page, "wrong answer");

    const card = page.getByRole("button", { name: "Antwort zeigen" });
    await card.click();
    await expect(page.getByRole("button", { name: "Frage zeigen" })).toBeVisible();
    await expectStill(page, "flashcard flip");

    await page.getByRole("button", { name: "Filter öffnen" }).click();
    const sheet = page.getByRole("dialog", { name: "Filter" });
    await expect(sheet).toBeVisible();
    await expectStill(page, "sheet open");
    if (info.project.name === "phone") {
      const box = await page.locator("[data-sheet-handle]").boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width / 2, box.y + 10);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2, box.y + 120);
        expect(await sheet.evaluate((el) => (el.closest(".rounded-t-xl") as HTMLElement).style.transform)).toBe("");
        await page.mouse.up();
      }
    } else {
      await page.keyboard.press("Escape");
    }
    await expect(sheet).toBeHidden();
    await expectStill(page, "sheet close");

    await page.getByRole("link", { name: "Grammatik nachschlagen" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Grammatik" })).toBeVisible();
    await expectStill(page, "page transition");
  });
}
