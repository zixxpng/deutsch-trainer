// Grammatik (WS-02, task 2.6): reference list and one page per rule at /grammatik/<refId>. Pages and the search
// load lazily; global search (⌘K) finds grammar pages through FeatureManifest.search.

import type { FeatureManifest, SearchHit } from "@dt/core";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "../../routes/__root.js";

const listRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/grammatik",
  component: lazyRouteComponent(() => import("./GrammatikPages.js"), "GrammarListPage"),
});

const pageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/grammatik/$refId",
  component: lazyRouteComponent(() => import("./GrammatikPages.js"), "GrammarRefPage"),
});

async function search(q: string): Promise<SearchHit[]> {
  const [{ contentSource }, { searchHits }] = await Promise.all([
    import("../ueben/data/content.js"),
    import("./grammar.js"),
  ]);
  return searchHits(await contentSource().load("grammar"), q);
}

export const grammatikFeature: FeatureManifest = {
  id: "grammatik",
  nav: { label: "Grammatik", icon: "BookMarked", order: 4, placement: "tab" },
  routes: [listRoute, pageRoute],
  search,
};
