import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function LesenPage() {
  return <PlaceholderPage title="Lesen" lead="Tägliche Artikel mit Einstufung, Glossar und Übungen." />;
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/lesen", component: LesenPage });

export const lesenFeature: FeatureManifest = {
  id: "lesen",
  nav: { label: "Lesen", icon: "Glasses", order: 6, placement: "rail" },
  routes: [route],
};
