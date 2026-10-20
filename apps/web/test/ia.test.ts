import { describe, expect, it } from "vitest";
import {
  PROFILE_MENU,
  type ShellNav,
  buildShellNav,
  entryCurrent,
  findCurrent,
  isWithin,
  railChildren,
  railCurrent,
  tabCurrent,
  tabHref,
} from "../src/app/ia.js";
import type { NavGroups } from "../src/app/nav.js";
import { buildNav, features } from "../src/features/registry.js";

const shell: ShellNav = buildShellNav(buildNav());
const section = (id: string) => {
  const s = shell.sections.find((x) => x.id === id);
  if (!s) throw new Error(id);
  return s;
};

describe("information architecture", () => {
  it("has five tabs in the brief's order with every feature placed once", () => {
    expect(shell.sections.map((s) => s.label)).toEqual(["Heute", "Kurs", "Üben", "Medien", "Sprechen"]);
    expect(section("ueben").entries.map((e) => e.id)).toEqual(["ueben", "karteikarten", "pruefung", "grammatik"]);
    expect(section("medien").entries.map((e) => e.id)).toEqual(["lesen", "hoeren"]);
    expect(shell.menu.map((e) => e.id)).toEqual([...PROFILE_MENU]);
    const placed = [...shell.sections.flatMap((s) => s.entries), ...shell.menu].map((e) => e.id);
    expect([...placed].sort()).toEqual(features.map((f) => f.id).sort());
  });

  it("every feature is at most two taps away on a phone (tab, then sub-nav or Profil menu)", () => {
    for (const f of features) {
      const s = shell.sections.find((x) => x.entries.some((e) => e.id === f.id));
      const inMenu = shell.menu.some((e) => e.id === f.id);
      const taps = s ? (s.entries[0]?.id === f.id ? 1 : 2) : inMenu ? 2 : Number.POSITIVE_INFINITY;
      expect(taps, f.id).toBeLessThanOrEqual(2);
    }
  });

  it("puts features it does not know into the Profil menu so nothing becomes unreachable", () => {
    const nav: NavGroups = {
      tab: [{ id: "heute", label: "Heute", icon: "Calendar", href: "/" }],
      rail: [],
      menu: [{ id: "pruefung", label: "Prüfung", icon: "GraduationCap", href: "/pruefung" }],
    };
    const small = buildShellNav(nav);
    expect(small.sections.map((s) => s.id)).toEqual(["heute", "ueben"]);
    expect(small.menu).toEqual([]);
    // A section without registered members disappears; its icon comes from the first member.
    expect(small.sections[1]).toMatchObject({ href: "/pruefung", icon: "GraduationCap" });
  });

  it("isWithin matches a path and the pages below it; '/' only itself", () => {
    expect(isWithin("/kurs", "/kurs")).toBe(true);
    expect(isWithin("/kurs/b2-3", "/kurs")).toBe(true);
    expect(isWithin("/kurse", "/kurs")).toBe(false);
    expect(isWithin("/kurs/", "/kurs")).toBe(true);
    expect(isWithin("/", "/")).toBe(true);
    expect(isWithin("/kurs", "/")).toBe(false);
  });

  it("finds the most specific entry, also for pages below a feature", () => {
    expect(findCurrent("/karteikarten/deck-1", shell)).toMatchObject({
      section: { id: "ueben" },
      entry: { id: "karteikarten" },
      inMenu: false,
    });
    expect(findCurrent("/feedback", shell)).toMatchObject({ entry: { id: "feedback" }, inMenu: true });
    expect(findCurrent("/gibt-es-nicht", shell)).toEqual({ inMenu: false });
  });

  it("marks exactly one link as the page: tabs of sections with sub-navigation are only 'section'", () => {
    const kurs = findCurrent("/kurs", shell);
    expect(tabCurrent(section("kurs"), kurs)).toBe("page");
    expect(tabCurrent(section("heute"), kurs)).toBeUndefined();

    const hoeren = findCurrent("/hoeren", shell);
    expect(tabCurrent(section("medien"), hoeren)).toBe("section");
    expect(section("medien").entries.map((e) => entryCurrent(e, hoeren))).toEqual([undefined, "page"]);

    const ueben = findCurrent("/ueben", shell);
    expect(tabCurrent(section("ueben"), ueben)).toBe("section");
    expect(section("ueben").entries.map((e) => entryCurrent(e, ueben))[0]).toBe("page");

    // Below a single-page section the tab names the section, not the page.
    expect(tabCurrent(section("kurs"), findCurrent("/kurs/b2-1", shell))).toBe("page");
  });

  it("rail: the section link is the start page (Üben) unless the section has none of its own (Medien)", () => {
    expect(railChildren(section("ueben")).map((e) => e.id)).toEqual(["karteikarten", "pruefung", "grammatik"]);
    expect(railChildren(section("medien")).map((e) => e.id)).toEqual(["lesen", "hoeren"]);
    expect(railChildren(section("kurs"))).toEqual([]);
    expect(railCurrent(section("ueben"), findCurrent("/ueben", shell))).toBe("page");
    expect(railCurrent(section("ueben"), findCurrent("/grammatik", shell))).toBe("section");
    expect(railCurrent(section("medien"), findCurrent("/lesen", shell))).toBe("section");
    expect(railCurrent(section("kurs"), findCurrent("/ueben", shell))).toBeUndefined();
  });

  it("tabs return to the page last open in their section", () => {
    const medien = section("medien");
    expect(tabHref(medien, new Map())).toBe("/lesen");
    expect(tabHref(medien, new Map([["medien", "/hoeren"]]))).toBe("/hoeren");
    // A stale entry outside the section falls back to the start page.
    expect(tabHref(medien, new Map([["medien", "/kurs"]]))).toBe("/lesen");
  });

  it("uses the brief's sub-navigation label for the Üben start page", () => {
    expect(section("ueben").entries[0]?.label).toBe("Training");
  });
});
