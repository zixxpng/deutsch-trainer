import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function UebenPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Üben</h1>
        <p className="text-zinc-400 mt-1">75 adaptive Themen mit automatischer Schwierigkeitsanpassung.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">Wähle ein Thema für eine Trainingsrunde à 10 Aufgaben.</p>
      </div>
    </div>
  );
}

export const uebenFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "ueben",
  nav: { label: "Üben", icon: "Dumbbell", order: 3, placement: "tab" },
  routes: [],
  component: UebenPage,
};
