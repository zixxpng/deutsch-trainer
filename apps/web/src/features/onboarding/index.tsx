import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function OnboardingPage() {
  return (
    <PlaceholderPage title="Willkommen beim Deutsch-Trainer" lead="Einstufung, Hilfssprache und deine Lernziele." />
  );
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/onboarding", component: OnboardingPage });

export const onboardingFeature: FeatureManifest = {
  id: "onboarding",
  nav: { label: "Einstieg", icon: "Compass", order: 0, placement: "menu" },
  routes: [route],
};
