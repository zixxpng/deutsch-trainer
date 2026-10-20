// Feature flags for Deutsch-Trainer 2.0

import { buildTarget } from "./target.js";

export interface FeatureFlags {
  enableAI: boolean;
  enableListening: boolean;
  enableArticles: boolean;
  enableFlashcards: boolean;
  enableAnkiImport: boolean;
  enableRoleplay: boolean;
  /**
   * Component gallery at /dev/ui (WS-01). Part of the web build so the e2e tests (which run against the production
   * build) can reach it; its code loads only when someone opens the URL, and nothing links to it. Left out of the
   * single-file build, which inlines all code.
   */
  devGallery: boolean;
}

export const flags: FeatureFlags = {
  enableAI: true,
  enableListening: true,
  enableArticles: true,
  enableFlashcards: true,
  enableAnkiImport: true,
  enableRoleplay: true,
  devGallery: buildTarget !== "single-file",
};
