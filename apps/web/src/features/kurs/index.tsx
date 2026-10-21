// Kurs (WS-02, task 2.6): chapter list and chapter pages. Page code loads lazily (route chunk).

import type { FeatureManifest } from "@dt/core";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "../../routes/__root.js";

const page = lazyRouteComponent(() => import("./KursPages.js"), "KursPage");

const listRoute = createRoute({ getParentRoute: () => rootRoute, path: "/kurs", component: page });
const chapterRoute = createRoute({ getParentRoute: () => rootRoute, path: "/kurs/$chapterId", component: page });

export const kursFeature: FeatureManifest = {
  id: "kurs",
  nav: { label: "Kurs", icon: "BookOpen", order: 2, placement: "tab" },
  routes: [listRoute, chapterRoute],
};
