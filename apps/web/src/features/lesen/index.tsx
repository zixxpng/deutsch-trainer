import type { FeatureManifest, SearchHit } from "@dt/core";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "../../routes/__root.js";

const hubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lesen",
  component: lazyRouteComponent(() => import("./LesenHubPage.js"), "LesenHubPage"),
});

const readerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lesen/$articleId",
  component: lazyRouteComponent(() => import("./ArticleReaderPage.js"), "ArticleReaderPage"),
});

async function search(q: string): Promise<SearchHit[]> {
  const query = q.trim().toLowerCase();
  if (!query) return [];
  const { OFFLINE_ARTICLES } = await import("@dt/daily");
  return OFFLINE_ARTICLES.filter((a) => a.title.toLowerCase().includes(query) || a.teaser.toLowerCase().includes(query))
    .slice(0, 5)
    .map((a) => ({
      title: a.title,
      subtitle: `${a.level} · ${a.readingMinutes} Min. Lesezeit · ${a.source.name}`,
      href: `/lesen/${a.id}`,
      kind: "Lesen",
    }));
}

export const lesenFeature: FeatureManifest = {
  id: "lesen",
  nav: { label: "Lesen", icon: "Glasses", order: 6, placement: "rail" },
  routes: [hubRoute, readerRoute],
  search,
};
