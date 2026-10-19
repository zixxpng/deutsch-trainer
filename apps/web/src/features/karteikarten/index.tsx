import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function KarteikartenPage() {
  return <PlaceholderPage title="Karteikarten" lead="Wiederholen mit FSRS und eigene Anki-Stapel importieren." />;
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/karteikarten", component: KarteikartenPage });

export const karteikartenFeature: FeatureManifest = {
  id: "karteikarten",
  nav: { label: "Karteikarten", icon: "Layers", order: 5, placement: "tab" },
  routes: [route],
};
