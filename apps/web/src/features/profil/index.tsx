import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function ProfilPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Profil & Einstellungen</h1>
        <p className="text-zinc-400 mt-1">Lernfortschritt, Fehlerheft, Datensicherung und KI-Anbieter.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">Verwalte deine Sicherungen lokal oder konfiguriere kostenlose KI-Schlüssel.</p>
      </div>
    </div>
  );
}

export const profilFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "profil",
  nav: { label: "Profil", icon: "User", order: 10, placement: "menu" },
  routes: [],
  component: ProfilPage,
};
