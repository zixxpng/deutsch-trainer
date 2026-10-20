// Üben (WS-02, task 2.5): the hub and practice sessions. Page code loads lazily (route chunks), so the initial bundle
// only carries this manifest.

import type { FeatureManifest } from "@dt/core";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "../../routes/__root.js";

const str = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);

const hubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ueben",
  component: lazyRouteComponent(() => import("./HubPage.js"), "HubPage"),
});

/** /ueben/<topic id> | mix | review, with ?sub=0,2&von=B2-3&titel=… for practice opened from a chapter. */
const sessionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ueben/$topicId",
  validateSearch: (search: Record<string, unknown>): { sub?: string; von?: string; titel?: string } => {
    const out: { sub?: string; von?: string; titel?: string } = {};
    const sub = str(search.sub) ?? (typeof search.sub === "number" ? String(search.sub) : undefined);
    if (sub) out.sub = sub;
    const von = str(search.von);
    if (von) out.von = von;
    const titel = str(search.titel);
    if (titel) out.titel = titel;
    return out;
  },
  component: lazyRouteComponent(() => import("./SessionPage.js"), "SessionPage"),
});

export const uebenFeature: FeatureManifest = {
  id: "ueben",
  nav: { label: "Üben", icon: "Dumbbell", order: 3, placement: "tab" },
  routes: [hubRoute, sessionRoute],
};
