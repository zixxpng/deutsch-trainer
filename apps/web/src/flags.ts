// Feature flags for Deutsch-Trainer 2.0

export interface FeatureFlags {
  enableAI: boolean;
  enableListening: boolean;
  enableArticles: boolean;
  enableFlashcards: boolean;
  enableAnkiImport: boolean;
  enableRoleplay: boolean;
}

export const flags: FeatureFlags = {
  enableAI: true,
  enableListening: true,
  enableArticles: true,
  enableFlashcards: true,
  enableAnkiImport: true,
  enableRoleplay: true,
};
