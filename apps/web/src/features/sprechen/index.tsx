import type { FeatureManifest, SearchHit } from "@dt/core";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "../../routes/__root.js";

const listRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sprechen",
  component: lazyRouteComponent(() => import("./HubPage.js"), "HubPage"),
});

const sessionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sprechen/$scenarioId",
  component: lazyRouteComponent(() => import("./SessionPage.js"), "SessionPage"),
});

async function search(q: string): Promise<SearchHit[]> {
  const { searchScenarios } = await import("./data/useScenarios.js");
  return searchScenarios(q);
}

export const sprechenFeature: FeatureManifest = {
  id: "sprechen",
  nav: { label: "Sprechen", icon: "Mic", order: 8, placement: "rail" },
  routes: [listRoute, sessionRoute],
  search,
};
