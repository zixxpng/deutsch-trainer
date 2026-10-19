import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function ProfilPage() {
  return (
    <PlaceholderPage title="Profil und Einstellungen" lead="Fortschritt, Fehlerheft, Sicherung und KI-Anbieter." />
  );
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/profil", component: ProfilPage });

export const profilFeature: FeatureManifest = {
  id: "profil",
  nav: { label: "Profil", icon: "User", order: 10, placement: "menu" },
  routes: [route],
};
