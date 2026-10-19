import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function KursPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Kurs</h1>
        <p className="text-zinc-400 mt-1">20 strukturierte Kapitel mit Modulen, Lesetexten und Filmen.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">
          Kapitelinhalte für B2 und C1 nach <em>Aspekte neu</em>.
        </p>
      </div>
    </div>
  );
}

export const kursFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "kurs",
  nav: { label: "Kurs", icon: "BookOpen", order: 2, placement: "tab" },
  routes: [],
  component: KursPage,
};
