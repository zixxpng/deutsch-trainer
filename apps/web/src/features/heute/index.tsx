// Heute: interim page by WS-02 for Gate 1 (due reviews, last topic, last chapter, today's progress). WS-10 replaces
// it with the learner model's plan. Page code loads lazily.

import type { FeatureManifest } from "@dt/core";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "../../routes/__root.js";

const route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: lazyRouteComponent(() => import("./HeutePage.js"), "HeutePage"),
});

export const heuteFeature: FeatureManifest = {
  id: "heute",
  nav: { label: "Heute", icon: "Calendar", order: 1, placement: "tab" },
  routes: [route],
};
