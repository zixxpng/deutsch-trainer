import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function GrammatikPage() {
  return (
    <PlaceholderPage
      title="Grammatik"
      lead="Regelseiten mit Tabellen, Beispielen und Verweisen auf passende Übungen."
    />
  );
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/grammatik", component: GrammatikPage });

export const grammatikFeature: FeatureManifest = {
  id: "grammatik",
  nav: { label: "Grammatik", icon: "BookMarked", order: 4, placement: "tab" },
  routes: [route],
};
