// Lesen (WS-05): daily texts at /lesen, the reader at /lesen/<id> and its exercises at /lesen/<id>/ueben. Pages load
// lazily; global search (⌘K) finds the texts kept on the device.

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

async function search(q: string): Promise<SearchHit[]> {
  const query = q.trim().toLowerCase();
  if (!query) return [];
  const [{ lesenStore }, { mergeDays }] = await Promise.all([import("./data/store.js"), import("@dt/daily")]);
  const articles = mergeDays(await (await lesenStore()).days());
  return articles
    .filter((a) => a.title.toLowerCase().includes(query))
    .slice(0, 5)
    .map((a) => ({ title: a.title, subtitle: `${a.level} · ${a.source.name}`, href: `/lesen/${a.id}`, kind: "Lesen" }));
}

export const lesenFeature: FeatureManifest = {
  id: "lesen",
  nav: { label: "Lesen", icon: "Glasses", order: 6, placement: "rail" },
  routes: [hubRoute, articleRoute, practiceRoute],
  search,
};
