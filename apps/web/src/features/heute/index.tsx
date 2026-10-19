import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function HeutePage() {
  return <PlaceholderPage title="Heute" lead="Dein persönlicher Tagesplan und tägliche Wiederholungen." />;
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HeutePage });

export const heuteFeature: FeatureManifest = {
  id: "heute",
  nav: { label: "Heute", icon: "Calendar", order: 1, placement: "tab" },
  routes: [route],
};
