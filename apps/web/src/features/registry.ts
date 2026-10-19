import type { FeatureId, FeatureManifest } from "@dt/core";
import type React from "react";
import { feedbackFeature } from "./feedback/index.js";
import { grammatikFeature } from "./grammatik/index.js";
import { heuteFeature } from "./heute/index.js";
import { hoerenFeature } from "./hoeren/index.js";
import { karteikartenFeature } from "./karteikarten/index.js";
import { kursFeature } from "./kurs/index.js";
import { lesenFeature } from "./lesen/index.js";
import { onboardingFeature } from "./onboarding/index.js";
import { profilFeature } from "./profil/index.js";
import { pruefungFeature } from "./pruefung/index.js";
import { sprechenFeature } from "./sprechen/index.js";
import { uebenFeature } from "./ueben/index.js";

export interface RegisteredFeature extends FeatureManifest {
  component: React.ComponentType;
}

export const featureRegistry: RegisteredFeature[] = [
  heuteFeature,
  kursFeature,
  uebenFeature,
  grammatikFeature,
  karteikartenFeature,
  lesenFeature,
  hoerenFeature,
  sprechenFeature,
  pruefungFeature,
  profilFeature,
  feedbackFeature,
  onboardingFeature,
];

export function getFeature(id: FeatureId): RegisteredFeature | undefined {
  return featureRegistry.find((f) => f.id === id);
}

export function getNavItems() {
  const tabs = featureRegistry
    .filter((f) => f.nav && f.nav.placement === "tab")
    .sort((a, b) => (a.nav?.order ?? 0) - (b.nav?.order ?? 0));

  const rails = featureRegistry
    .filter((f) => f.nav && f.nav.placement === "rail")
    .sort((a, b) => (a.nav?.order ?? 0) - (b.nav?.order ?? 0));

  const menus = featureRegistry
    .filter((f) => f.nav && f.nav.placement === "menu")
    .sort((a, b) => (a.nav?.order ?? 0) - (b.nav?.order ?? 0));

  return { tabs, rails, menus };
}
