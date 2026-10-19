import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function KarteikartenPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Karteikarten</h1>
        <p className="text-zinc-400 mt-1">Spaced Repetition nach FSRS v5 und direkter Anki-Import.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">Lerne Kapitelwortschatz oder importiere deine eigenen .apkg Decks.</p>
      </div>
    </div>
  );
}

export const karteikartenFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "karteikarten",
  nav: {
    label: "Karteikarten",
    icon: "Layers",
    order: 5,
    placement: "tab",
  },
  routes: [],
  component: KarteikartenPage,
};
