// Lesen (WS-05): the learner's own texts and the daily ones at /lesen, the reader at /lesen/<id>, its exercises at
// /lesen/<id>/ueben, the Selbsttest from the learner's highlights at /lesen/<id>/selbsttest and telc Teil 1 at
// /lesen/<id>/telc. Pages load lazily; global search (⌘K) finds every text on the device.

import type { FeatureManifest, SearchHit } from "@dt/core";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "../../routes/__root.js";

const hubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lesen",
  component: lazyRouteComponent(() => import("./LesenHubPage.js"), "LesenHubPage"),
});

const articleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lesen/$articleId",
  component: lazyRouteComponent(() => import("./ArticlePage.js"), "ArticlePage"),
});

const practiceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lesen/$articleId/ueben",
  component: lazyRouteComponent(() => import("./PracticePage.js"), "PracticePage"),
});

const selfTestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lesen/$articleId/selbsttest",
  component: lazyRouteComponent(() => import("./PracticePage.js"), "SelfTestPage"),
});

const telcRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lesen/$articleId/telc",
  component: lazyRouteComponent(() => import("./TelcPage.js"), "TelcPage"),
});

async function search(q: string): Promise<SearchHit[]> {
  const query = q.trim().toLowerCase();
  if (!query) return [];
  const { allArticles, loadLibrary } = await import("./data/library.js");
  const library = await loadLibrary();
  if (library.status !== "ready") return [];
  return allArticles(library)
    .filter((a) => a.title.toLowerCase().includes(query))
    .slice(0, 5)
    .map((a) => ({ title: a.title, subtitle: `${a.level} · ${a.source.name}`, href: `/lesen/${a.id}`, kind: "Lesen" }));
}

export const lesenFeature: FeatureManifest = {
  id: "lesen",
  nav: { label: "Lesen", icon: "Glasses", order: 6, placement: "rail" },
  routes: [hubRoute, articleRoute, practiceRoute, selfTestRoute, telcRoute],
  search,
};
