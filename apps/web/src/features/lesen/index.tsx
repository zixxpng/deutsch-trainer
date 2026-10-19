import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function LesenPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Lesen</h1>
        <p className="text-zinc-400 mt-1">Tägliche Artikel mit automatischer Einstufung, Glossar und Kontextübungen.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">Lies aktuelle Texte und teste dein Textverständnis.</p>
      </div>
    </div>
  );
}

export const lesenFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "lesen",
  nav: { label: "Lesen", icon: "Glasses", order: 6, placement: "rail" },
  routes: [],
  component: LesenPage,
};
