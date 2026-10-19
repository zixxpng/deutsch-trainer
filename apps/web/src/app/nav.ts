import type { FeatureId, FeatureManifest } from "@dt/core";

export type NavPlacement = NonNullable<FeatureManifest["nav"]>["placement"];

export interface NavEntry {
  id: FeatureId;
  label: string;
  icon: string;
  href: string;
}

export type NavGroups = Record<NavPlacement, NavEntry[]>;
