import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function HeutePage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Heute</h1>
        <p className="text-zinc-400 mt-1">Dein persönlicher Tagesplan und tägliche Wiederholungen.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-200">Tagesziel</h2>
          <p className="text-sm text-zinc-400 mt-2">
            Bereit für die heutige Lerneinheit? Starte mit 15 Minuten adaptivem Training.
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-200">Wiederholungen</h2>
          <p className="text-sm text-zinc-400 mt-2">FSRS Spaced Repetition hält deinen Wortschatz frisch.</p>
        </div>
      </div>
    </div>
  );
}

export const heuteFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "heute",
  nav: { label: "Heute", icon: "Calendar", order: 1, placement: "tab" },
  routes: [],
  component: HeutePage,
};
