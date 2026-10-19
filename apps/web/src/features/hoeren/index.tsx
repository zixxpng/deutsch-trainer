import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function HoerenPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Hören</h1>
        <p className="text-zinc-400 mt-1">Kuratierte deutsche YouTube-Kanäle und täglicher Hörübungs-Shuffle.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">
          Entdecke Videos passend zu deinem Niveau aus Deutschland, Österreich und der Schweiz.
        </p>
      </div>
    </div>
  );
}

export const hoerenFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "hoeren",
  nav: { label: "Hören", icon: "Headphones", order: 7, placement: "rail" },
  routes: [],
  component: HoerenPage,
};
