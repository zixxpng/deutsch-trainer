// Section 8: Feature manifest and Heute plan

import type { LearnerState } from "./learner.js";
import type { FeatureId, Level, Skill } from "./types.js";

export interface FeatureManifest {
  id: FeatureId;
  nav?:
    | {
        label: string;
        icon: string;
        order: number;
        placement: "tab" | "rail" | "menu";
      }
    | undefined;
  routes: unknown[]; // TanStack Router route objects for this feature
  planProviders?: PlanProvider[] | undefined; // contribute items to the Heute plan
  search?: ((q: string) => Promise<SearchHit[]>) | undefined; // global search (⌘K)
}

export interface PlanContext {
  state: LearnerState;
  level: Level;
  minutes: number;
  today: string;
  interests: string[];
}

export interface PlanItem {
  key: string;
  feature: FeatureId;
  skill: Skill;
  title: string;
  subtitle: string;
  minutes: number;
  priority: number;
  href: string;
  done: boolean;
}

export type PlanProvider = (ctx: PlanContext) => Promise<PlanItem[]>;

export interface SearchHit {
  title: string;
  subtitle?: string | undefined;
  href: string;
  kind: string;
}
