import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function SprechenPage() {
  return (
    <PlaceholderPage
      title="Sprechen und Rollenspiel"
      lead="Alltagsszenarien, Prüfungsgespräche und Dialoge, mit oder ohne KI."
    />
  );
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/sprechen", component: SprechenPage });

export const sprechenFeature: FeatureManifest = {
  id: "sprechen",
  nav: { label: "Sprechen", icon: "Mic", order: 8, placement: "rail" },
  routes: [route],
};
