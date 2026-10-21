// The learner's profile (level, goals, interests, helper language, daily minutes): one setting, written by the
// Profil screen (WS-09) and onboarding (WS-10), read by Heute's plan (PlanContext), Lesen and Hören (interests).

import { HelperLangSchema, LevelSchema } from "@dt/core";
import { z } from "zod";

export const PROFILE_KEY = "learner.profile";

/** Goals from the onboarding brief (WS-10 10.4). */
export const GOALS = ["alltag", "beruf", "studium", "pruefung"] as const;
export type Goal = (typeof GOALS)[number];

/**
 * Interest topics for daily articles and videos (WS-05, WS-06 "Dein Thema"). Ids are stable; sources map their own
 * tags onto them.
 */
export const INTERESTS = [
  "alltag",
  "arbeit",
  "gesellschaft",
  "politik",
  "wirtschaft",
  "wissenschaft",
  "technik",
  "umwelt",
  "gesundheit",
  "kultur",
  "geschichte",
  "sport",
  "reisen",
  "essen",
] as const;
export type Interest = (typeof INTERESTS)[number];

export const DAILY_MINUTES = [5, 10, 15, 20, 30] as const;

export const LearnerProfileSchema = z.object({
  version: z.literal(1),
  /** null: not chosen yet (onboarding or the placement test sets it). C2 is not offered in the app yet. */
  level: LevelSchema.nullable(),
  goals: z.array(z.enum(GOALS)),
  interests: z.array(z.string()),
  /** null: explanations in German only. English is the first helper language (owner decision 5). */
  helperLang: HelperLangSchema.nullable(),
  dailyMinutes: z.number().int().min(5).max(120),
});
export type LearnerProfile = z.infer<typeof LearnerProfileSchema>;

export const DEFAULT_PROFILE: LearnerProfile = {
  version: 1,
  level: null,
  goals: [],
  interests: [],
  helperLang: "en",
  dailyMinutes: 15,
};
