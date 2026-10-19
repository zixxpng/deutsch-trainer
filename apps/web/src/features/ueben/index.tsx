import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function UebenPage() {
  return <PlaceholderPage title="Üben" lead="Adaptive Themen, die sich deinem Niveau anpassen." />;
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/ueben", component: UebenPage });

export const uebenFeature: FeatureManifest = {
  id: "ueben",
  nav: { label: "Üben", icon: "Dumbbell", order: 3, placement: "tab" },
  routes: [route],
};
