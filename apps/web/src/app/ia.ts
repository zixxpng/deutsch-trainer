// Information architecture of the shell (WS-01 brief, "Information architecture"). FeatureManifest.nav has no field
// for a section, so the grouping is derived here from feature ids (see CCR-010 for a contract field that would let
// features declare it). Pure functions; the Shell turns the result into tab bar, rail, sub-nav and Profil menu.

import type { FeatureId } from "@dt/core";
import type { NavEntry, NavGroups } from "./nav.js";

export type SectionId = "heute" | "kurs" | "ueben" | "medien" | "sprechen";

interface SectionSpec {
  id: SectionId;
  label: string;
  /** Lucide icon name; defaults to the first member's manifest icon. */
  icon?: string;
  /** Features in this section, in order. The first one is the section's start page. */
  members: FeatureId[];
  /** Labels in the section's own sub-navigation where they differ from the manifest label. */
  subLabels?: Partial<Record<FeatureId, string>>;
}

/** The five tabs. Üben gathers training, flashcards, exams and grammar; Medien gathers reading and listening. */
export const SECTION_SPECS: readonly SectionSpec[] = [
  { id: "heute", label: "Heute", members: ["heute"] },
  { id: "kurs", label: "Kurs", members: ["kurs"] },
  {
    id: "ueben",
    label: "Üben",
    members: ["ueben", "karteikarten", "pruefung", "grammatik"],
    subLabels: { ueben: "Training" },
  },
  { id: "medien", label: "Medien", icon: "Library", members: ["lesen", "hoeren"] },
  { id: "sprechen", label: "Sprechen", members: ["sprechen"] },
];

/** Behind the Profil button in the header (phones) and at the bottom of the rail (desktop), in this order. */
export const PROFILE_MENU: readonly FeatureId[] = ["profil", "feedback", "onboarding"];

export interface ShellEntry {
  id: FeatureId;
  label: string;
  icon: string;
  href: string;
}

export interface ShellSection {
  id: SectionId;
  label: string;
  icon: string;
  /** The section's start page (its first member). */
  href: string;
  /** Every member, start page first, with sub-navigation labels. */
  entries: ShellEntry[];
}

export interface ShellNav {
  sections: ShellSection[];
  /** Profil menu entries, plus any feature this map does not know yet (so nothing becomes unreachable). */
  menu: ShellEntry[];
}

/** Groups the registry's nav entries into the five sections and the Profil menu. */
export function buildShellNav(nav: NavGroups): ShellNav {
  const byId = new Map<FeatureId, NavEntry>();
  for (const entry of [...nav.tab, ...nav.rail, ...nav.menu]) byId.set(entry.id, entry);
  const placed = new Set<FeatureId>();

  const sections: ShellSection[] = [];
  for (const spec of SECTION_SPECS) {
    const entries: ShellEntry[] = [];
    for (const id of spec.members) {
      const e = byId.get(id);
      if (!e) continue;
      placed.add(id);
      entries.push({ id, label: spec.subLabels?.[id] ?? e.label, icon: e.icon, href: e.href });
    }
    const first = entries[0];
    if (!first) continue;
    const icon = spec.icon ?? byId.get(first.id)?.icon ?? first.icon;
    sections.push({ id: spec.id, label: spec.label, icon, href: first.href, entries });
  }

  const menu: ShellEntry[] = [];
  for (const id of PROFILE_MENU) {
    const e = byId.get(id);
    if (!e) continue;
    placed.add(id);
    menu.push({ ...e });
  }
  for (const e of [...nav.tab, ...nav.rail, ...nav.menu]) {
    if (!placed.has(e.id)) {
      placed.add(e.id);
      menu.push({ ...e });
    }
  }
  return { sections, menu };
}

/** True when `pathname` is `href` or a page below it ("/kurs/b2-3" is inside "/kurs"; "/" matches only itself). */
export function isWithin(pathname: string, href: string): boolean {
  const path = trimSlash(pathname);
  const base = trimSlash(href);
  if (base === "/") return path === "/";
  return path === base || path.startsWith(`${base}/`);
}

function trimSlash(p: string): string {
  return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
}

export interface CurrentPlace {
  /** The section that holds the page, if any. */
  section?: ShellSection | undefined;
  /** The entry (section member or menu entry) that holds the page; the longest matching href wins. */
  entry?: ShellEntry | undefined;
  /** The page is one of the Profil menu's. */
  inMenu: boolean;
}

export function findCurrent(pathname: string, shell: ShellNav): CurrentPlace {
  let best: { entry: ShellEntry; section?: ShellSection; inMenu: boolean } | undefined;
  const consider = (entry: ShellEntry, section: ShellSection | undefined, inMenu: boolean) => {
    if (!isWithin(pathname, entry.href)) return;
    if (!best || entry.href.length > best.entry.href.length) best = { entry, inMenu, ...(section ? { section } : {}) };
  };
  for (const section of shell.sections) for (const entry of section.entries) consider(entry, section, false);
  for (const entry of shell.menu) consider(entry, undefined, true);
  return best ? { entry: best.entry, section: best.section, inMenu: best.inMenu } : { inMenu: false };
}

/** A section has its own sub-navigation (pills on phones, indented items in the rail) when it has several pages. */
export function hasSubNav(section: ShellSection): boolean {
  return section.entries.length > 1;
}

/**
 * Where a tab leads: the section page the learner last had open in this visit, otherwise its start page. Tapping
 * Medien after reading Hören returns to Hören, as tabs in native apps keep their place.
 */
export function tabHref(section: ShellSection, lastVisited: ReadonlyMap<SectionId, string>): string {
  const last = lastVisited.get(section.id);
  return last && section.entries.some((e) => isWithin(last, e.href)) ? last : section.href;
}

export type Current = "page" | "section" | undefined;

/**
 * Exactly one link on screen carries `aria-current="page"`: the most specific one. A tab whose section has a
 * sub-navigation is only ever "section"; the sub-navigation (or the rail child) names the page.
 */
export function tabCurrent(section: ShellSection, place: CurrentPlace): Current {
  if (place.section?.id !== section.id) return undefined;
  if (hasSubNav(section)) return "section";
  return place.entry && trimSlash(place.entry.href) === trimSlash(section.href) ? "page" : "section";
}

/** Current state of a sub-navigation entry (and of rail children). */
export function entryCurrent(entry: ShellEntry, place: CurrentPlace): Current {
  return place.entry?.id === entry.id ? "page" : undefined;
}

/**
 * Rail section link: in a section with secondary items the section link itself names its start page (Üben); a
 * section whose start page is also listed as a child (Medien: Lesen, Hören) is only ever "section".
 */
export function railCurrent(section: ShellSection, place: CurrentPlace): Current {
  if (place.section?.id !== section.id) return undefined;
  const start = section.entries[0];
  if (railChildren(section).length === section.entries.length) return "section";
  return place.entry?.id === start?.id ? "page" : "section";
}

/**
 * Secondary items shown under a section in the rail. A section's start page is the section link itself, unless
 * the section has no page of its own (Medien), in which case every member is listed so each has a labelled link.
 */
export function railChildren(section: ShellSection): ShellEntry[] {
  if (!hasSubNav(section)) return [];
  const ownPage = SECTION_SPECS.find((s) => s.id === section.id)?.members[0] === section.id;
  return ownPage ? section.entries.slice(1) : section.entries;
}
