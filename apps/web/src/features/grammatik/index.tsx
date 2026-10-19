import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function GrammatikPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Grammatik</h1>
        <p className="text-zinc-400 mt-1">52 interaktive Regelseiten mit Tabellen, Beispielen und Querverweisen.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">Suche nach grammatischen Phänomenen oder wähle ein Kapitel.</p>
      </div>
    </div>
  );
}

export const grammatikFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "grammatik",
  nav: { label: "Grammatik", icon: "BookMarked", order: 4, placement: "tab" },
  routes: [],
  component: GrammatikPage,
};
