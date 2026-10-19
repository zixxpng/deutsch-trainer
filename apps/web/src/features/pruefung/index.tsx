import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function PruefungPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Prüfungssimulation</h1>
        <p className="text-zinc-400 mt-1">Goethe, telc und ÖSD Modellprüfungen für B1, B2 und C1.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">Simuliere Prüfungssituationen mit Zeitlimit und CEFR-Bewertung.</p>
      </div>
    </div>
  );
}

export const pruefungFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "pruefung",
  nav: {
    label: "Prüfung",
    icon: "GraduationCap",
    order: 9,
    placement: "rail",
  },
  routes: [],
  component: PruefungPage,
};
