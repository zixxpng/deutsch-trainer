// Feature registry: builds the router and the nav from every FeatureManifest.
// Lanes append one import line and one array entry for their feature; nothing else changes here.

import type { FeatureManifest } from "@dt/core";
import {
  type AnyRoute,
  type RouterHistory,
  createBrowserHistory,
  createHashHistory,
  createRouter,
} from "@tanstack/react-router";
import type { NavGroups } from "../app/nav.js";
import { searchSources } from "../app/search.js";
import { devRoutes } from "../dev-ui/routes.js";
import { rootRoute } from "../routes/__root.js";
import { buildTarget } from "../target.js";
import { feedbackFeature } from "./feedback/index.js";
import { grammatikFeature } from "./grammatik/index.js";
import { heuteFeature } from "./heute/index.js";
import { hoerenFeature } from "./hoeren/index.js";
import { karteikartenFeature } from "./karteikarten/index.js";
import { kursFeature } from "./kurs/index.js";
import { lesenFeature } from "./lesen/index.js";
import { onboardingFeature } from "./onboarding/index.js";
import { profilFeature } from "./profil/index.js";
import { pruefungFeature } from "./pruefung/index.js";
import { sprechenFeature } from "./sprechen/index.js";
import { uebenFeature } from "./ueben/index.js";

export const features: FeatureManifest[] = [
  heuteFeature,
  kursFeature,
  uebenFeature,
  grammatikFeature,
  karteikartenFeature,
  lesenFeature,
  hoerenFeature,
  sprechenFeature,
  pruefungFeature,
  profilFeature,
  feedbackFeature,
  onboardingFeature,
];

/** FeatureManifest.routes is `unknown[]` in @dt/core (core does not depend on the router); check it here. */
function isRoute(r: unknown): r is AnyRoute {
  return typeof r === "object" && r !== null && "options" in r && "addChildren" in r;
}

export function featureRoutes(list: FeatureManifest[] = features): AnyRoute[] {
  return list.flatMap((f) =>
    f.routes.map((r) => {
      if (!isRoute(r)) throw new Error(`Feature "${f.id}" registered something that is not a route.`);
      return r;
    }),
  );
}

/** A nav entry links to the feature's first route. */
export function buildNav(list: FeatureManifest[] = features): NavGroups {
  const nav: NavGroups = { tab: [], rail: [], menu: [] };
  const sorted = [...list].sort((a, b) => (a.nav?.order ?? 0) - (b.nav?.order ?? 0));
  for (const f of sorted) {
    const first = f.routes[0];
    if (!f.nav || !isRoute(first)) continue;
    const href = (first.options as { path?: string }).path ?? "/";
    nav[f.nav.placement].push({ id: f.id, label: f.nav.label, icon: f.nav.icon, href });
  }
  return nav;
}

/**
 * The single-file build runs from file://, where only the hash part of the URL can change; the hosted web app
 * uses normal paths (WS-09 adds the GitHub Pages fallback).
 */
function defaultHistory(): RouterHistory {
  return buildTarget === "single-file" ? createHashHistory() : createBrowserHistory();
}

export function createAppRouter(opts: { history?: RouterHistory } = {}) {
  return createRouter({
    // devRoutes: the WS-01 component gallery, outside the nav (see src/dev-ui/routes.ts).
    routeTree: rootRoute.addChildren([...featureRoutes(), ...devRoutes]),
    // WS-01: the shell needs the nav and every feature's search; back/forward restore the scroll position.
    context: { nav: buildNav(), search: searchSources(features) },
    scrollRestoration: true,
    history: opts.history ?? defaultHistory(),
  });
}
