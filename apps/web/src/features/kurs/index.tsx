import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function KursPage() {
  return <PlaceholderPage title="Kurs" lead="Kapitel mit Modulen, Lesetexten, Wortschatz und Grammatik." />;
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/kurs", component: KursPage });

export const kursFeature: FeatureManifest = {
  id: "kurs",
  nav: { label: "Kurs", icon: "BookOpen", order: 2, placement: "tab" },
  routes: [route],
};
