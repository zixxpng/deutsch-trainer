import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function PruefungPage() {
  return <PlaceholderPage title="Prüfung" lead="Probeprüfungen mit Zeitvorgabe von A1 bis C1." />;
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/pruefung", component: PruefungPage });

export const pruefungFeature: FeatureManifest = {
  id: "pruefung",
  nav: { label: "Prüfung", icon: "GraduationCap", order: 9, placement: "rail" },
  routes: [route],
};
