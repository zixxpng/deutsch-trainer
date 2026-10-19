import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function HoerenPage() {
  return <PlaceholderPage title="Hören" lead="Jeden Tag neue Videos aus deutschen YouTube-Kanälen, mit Aufgaben." />;
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/hoeren", component: HoerenPage });

export const hoerenFeature: FeatureManifest = {
  id: "hoeren",
  nav: { label: "Hören", icon: "Headphones", order: 7, placement: "rail" },
  routes: [route],
};
