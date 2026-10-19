import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function OnboardingPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Willkommen beim Deutsch-Trainer</h1>
        <p className="text-zinc-400 mt-1">Einstufungstest, Sprachauswahl und Einrichtung deiner Lernziele.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">
          Mache einen schnellen Einstufungstest (ca. 18 Aufgaben) für die optimale Startstufe.
        </p>
      </div>
    </div>
  );
}

export const onboardingFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "onboarding",
  nav: {
    label: "Onboarding",
    icon: "Compass",
    order: 0,
    placement: "menu",
  },
  routes: [],
  component: OnboardingPage,
};
