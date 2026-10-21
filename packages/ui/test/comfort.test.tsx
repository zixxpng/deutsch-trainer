import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComfortSettingsForm } from "../src/comfort/ComfortSettingsForm.js";
import {
  COMFORT_KEYS,
  COMFORT_STORAGE_KEY,
  COMFORT_VALUES,
  type ComfortPrefs,
  DEFAULT_COMFORT,
  applyComfort,
  comfortAttributes,
  comfortValidator,
  parseComfort,
  prepaintScript,
  sameComfort,
} from "../src/comfort/comfort.js";
import { renderDe } from "./render.js";

const ATTRS = ["data-theme", "data-font-size", "data-contrast", "data-motion", "data-spacing"];

function rootAttributes(): Record<string, string | null> {
  const root = document.documentElement;
  return Object.fromEntries(ATTRS.map((a) => [a, root.getAttribute(a)]));
}

function clearRoot() {
  for (const a of ATTRS) document.documentElement.removeAttribute(a);
}

/** Every combination of every setting (3 × 4 × 2 × 2 × 2 = 96). */
function allCombinations(): ComfortPrefs[] {
  let out: Record<string, string>[] = [{}];
  for (const key of COMFORT_KEYS) {
    out = out.flatMap((partial) => (COMFORT_VALUES[key] as readonly string[]).map((v) => ({ ...partial, [key]: v })));
  }
  return out as unknown as ComfortPrefs[];
}

const runPrepaint = () => new Function(prepaintScript())();

afterEach(() => {
  clearRoot();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("comfort prefs", () => {
  it("defaults to the light theme and maps the other defaults to no attributes", () => {
    expect(DEFAULT_COMFORT.theme).toBe("light");
    expect(comfortAttributes(DEFAULT_COMFORT)).toEqual({
      "data-theme": "light",
      "data-font-size": null,
      "data-contrast": null,
      "data-motion": null,
      "data-spacing": null,
    });
    expect(comfortAttributes({ ...DEFAULT_COMFORT, theme: "system" })["data-theme"]).toBeNull();
  });

  it("maps each choice to its attribute and keeps data-theme and data-motion as the token hooks", () => {
    expect(
      comfortAttributes({ theme: "dark", fontSize: "xl", contrast: "high", motion: "reduce", spacing: "wide" }),
    ).toEqual({
      "data-theme": "dark",
      "data-font-size": "xl",
      "data-contrast": "high",
      "data-motion": "reduce",
      "data-spacing": "wide",
    });
  });

  it("applies and removes the attributes", () => {
    applyComfort(document.documentElement, { ...DEFAULT_COMFORT, theme: "light", fontSize: "s" });
    expect(rootAttributes()).toMatchObject({ "data-theme": "light", "data-font-size": "s", "data-contrast": null });
    applyComfort(document.documentElement, { ...DEFAULT_COMFORT, theme: "system" });
    expect(Object.values(rootAttributes()).every((v) => v === null)).toBe(true);
  });

  it("parses stored values field by field, so one bad value never resets the others", () => {
    expect(parseComfort({ theme: "dark", fontSize: "huge", contrast: "high", extra: 1 })).toEqual({
      ...DEFAULT_COMFORT,
      theme: "dark",
      contrast: "high",
    });
    expect(parseComfort(null)).toBeUndefined();
    expect(parseComfort([])).toBeUndefined();
    expect(parseComfort("dark")).toBeUndefined();
    expect(parseComfort({ theme: "toString" })).toEqual(DEFAULT_COMFORT);
    expect(comfortValidator.safeParse(42)).toEqual({ success: false });
    expect(comfortValidator.safeParse({ motion: "reduce" })).toEqual({
      success: true,
      data: { ...DEFAULT_COMFORT, motion: "reduce" },
    });
  });

  it("compares prefs by value", () => {
    expect(sameComfort({ ...DEFAULT_COMFORT }, DEFAULT_COMFORT)).toBe(true);
    expect(sameComfort({ ...DEFAULT_COMFORT, spacing: "wide" }, DEFAULT_COMFORT)).toBe(false);
  });
});

describe("pre-paint script", () => {
  it("sets exactly the attributes applyComfort sets, for all 96 combinations", () => {
    for (const prefs of allCombinations()) {
      clearRoot();
      localStorage.setItem(COMFORT_STORAGE_KEY, JSON.stringify(prefs));
      runPrepaint();
      const expected = comfortAttributes(prefs);
      expect(rootAttributes(), JSON.stringify(prefs)).toEqual(expected);
    }
  });

  it("applies the defaults (light) without a stored value, with bad JSON, or with unknown values", () => {
    const defaults = comfortAttributes(DEFAULT_COMFORT);
    runPrepaint();
    expect(rootAttributes()).toEqual(defaults);
    clearRoot();
    localStorage.setItem(COMFORT_STORAGE_KEY, "{not json");
    expect(runPrepaint).not.toThrow();
    expect(rootAttributes()).toEqual(defaults);
    clearRoot();
    localStorage.setItem(COMFORT_STORAGE_KEY, JSON.stringify({ theme: "hasOwnProperty", fontSize: 3 }));
    runPrepaint();
    expect(rootAttributes()).toEqual(defaults);
  });

  it("keeps a stored System choice: the theme then follows the device", () => {
    document.documentElement.setAttribute("data-theme", "light");
    localStorage.setItem(COMFORT_STORAGE_KEY, JSON.stringify({ theme: "system" }));
    runPrepaint();
    expect(rootAttributes()["data-theme"]).toBeNull();
  });

  it("survives blocked storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(runPrepaint).not.toThrow();
    expect(rootAttributes()["data-theme"]).toBe("light");
  });

  it("is small enough to inline (under 1 KB)", () => {
    expect(prepaintScript().length).toBeLessThan(1024);
  });
});

function Harness({
  onChange,
  initial = DEFAULT_COMFORT,
}: { onChange: (p: ComfortPrefs) => void; initial?: ComfortPrefs }) {
  const [value, setValue] = useState<ComfortPrefs>(initial);
  return (
    <ComfortSettingsForm
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

describe("ComfortSettingsForm", () => {
  it("labels every control and changes one setting at a time", async () => {
    const onChange = vi.fn();
    const { user } = renderDe(<Harness onChange={onChange} />);

    const theme = screen.getByRole("radiogroup", { name: "Farbschema" });
    expect(within(theme).getByRole("radio", { name: "Hell", checked: true })).toBeInTheDocument();
    await user.click(within(theme).getByRole("radio", { name: "Dunkel" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_COMFORT, theme: "dark" });

    expect(screen.getByRole("radiogroup", { name: "Schriftgröße" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "XL, sehr groß" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_COMFORT, theme: "dark", fontSize: "xl" });

    const motion = screen.getByRole("radiogroup", { name: "Bewegung" });
    await user.click(within(motion).getByRole("radio", { name: "Aus" }));
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ motion: "reduce" });

    await user.click(screen.getByRole("switch", { name: /Hoher Kontrast/ }));
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ contrast: "high" });
    await user.click(screen.getByRole("switch", { name: /Mehr Abstand zwischen Buchstaben/ }));
    expect(onChange.mock.lastCall?.[0]).toEqual({
      theme: "dark",
      fontSize: "xl",
      contrast: "high",
      motion: "reduce",
      spacing: "wide",
    });
    await user.click(screen.getByRole("switch", { name: /Hoher Kontrast/ }));
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ contrast: "standard" });
  });

  it("keeps the visible letters at the start of each size's name (WCAG 2.5.3)", () => {
    renderDe(<Harness onChange={() => {}} />);
    for (const radio of screen
      .getAllByRole("radio")
      .filter((r) => /klein|normal|groß/.test(r.getAttribute("aria-label") ?? ""))) {
      expect(radio.getAttribute("aria-label")?.startsWith(radio.textContent ?? "-")).toBe(true);
    }
  });

  it("works with the keyboard: arrows move within a group", async () => {
    const onChange = vi.fn();
    const { user } = renderDe(<Harness onChange={onChange} />);
    screen.getByRole("radio", { name: "M, normal" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "L, groß" })).toHaveFocus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_COMFORT, fontSize: "l" });
  });

  it("says when the device already reduces motion", () => {
    renderDe(<ComfortSettingsForm value={DEFAULT_COMFORT} onChange={() => {}} systemReducesMotion />);
    expect(screen.getByText("Dein Gerät reduziert Bewegung bereits.")).toBeInTheDocument();
  });
});
