// Profil (WS-09): settings, AI setup, backup and data. Pages load lazily; nothing here touches the platform, so the
// initial bundle only carries the routes and the search entries.

import type { FeatureManifest, SearchHit } from "@dt/core";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "../../routes/__root.js";

export const PROFIL_PATHS = {
  home: "/profil",
  ai: "/profil/ki",
  data: "/profil/daten",
  licenses: "/profil/lizenzen",
} as const;

const routes = [
  createRoute({
    getParentRoute: () => rootRoute,
    path: PROFIL_PATHS.home,
    component: lazyRouteComponent(() => import("./ProfilPage.js"), "ProfilPage"),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: PROFIL_PATHS.ai,
    component: lazyRouteComponent(() => import("./AISetupPage.js"), "AISetupPage"),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: PROFIL_PATHS.data,
    component: lazyRouteComponent(() => import("./DataPage.js"), "DataPage"),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: PROFIL_PATHS.licenses,
    component: lazyRouteComponent(() => import("./LicensesPage.js"), "LicensesPage"),
  }),
];

const SEARCH: readonly (SearchHit & { words: string })[] = [
  {
    title: "Profil",
    subtitle: "Niveau, Ziele, Interessen",
    href: PROFIL_PATHS.home,
    kind: "Einstellungen",
    words: "profil niveau ziele interessen minuten hilfssprache englisch einstellungen",
  },
  {
    title: "KI einrichten",
    subtitle: "Ohne KI, auf dem Computer, OpenRouter, eigener Schlüssel",
    href: PROFIL_PATHS.ai,
    kind: "Einstellungen",
    words: "ki einrichten ai gemini openrouter ollama lm studio schlüssel api",
  },
  {
    title: "Daten und Sicherung",
    subtitle: "Sichern, laden, alte Version übernehmen, löschen",
    href: PROFIL_PATHS.data,
    kind: "Einstellungen",
    words: "daten sicherung backup wiederherstellen laden speicher alte version übernehmen löschen",
  },
  {
    title: "Über und Lizenzen",
    href: PROFIL_PATHS.licenses,
    kind: "Einstellungen",
    words: "über lizenzen schriften impressum",
  },
];

async function search(q: string): Promise<SearchHit[]> {
  const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return SEARCH.filter((s) => terms.every((t) => s.words.includes(t) || s.title.toLowerCase().includes(t))).map(
    ({ words: _w, ...hit }) => hit,
  );
}

export const profilFeature: FeatureManifest = {
  id: "profil",
  nav: { label: "Profil", icon: "User", order: 10, placement: "menu" },
  routes,
  search,
};
