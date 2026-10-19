import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function SprechenPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Sprechen & Rollenspiel</h1>
        <p className="text-zinc-400 mt-1">112 Alltagsszenarien, Prüfungsgespräche und Dialoge mit KI-Partner.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">Übe realistische Dialoge für Alltag, Beruf und Prüfung.</p>
      </div>
    </div>
  );
}

export const sprechenFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "sprechen",
  nav: { label: "Sprechen", icon: "Mic", order: 8, placement: "rail" },
  routes: [],
  component: SprechenPage,
};
