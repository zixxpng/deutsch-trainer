// Article (daily reading)

import type { Exercise, VocabEntry } from "./content.js";
import type { Level, SourceRef } from "./types.js";

export interface ReadabilityMetrics {
  wst: number;
  avgSentenceLen: number;
  rareWordShare: number;
  subordinateRate: number;
}

export interface Article {
  id: string;
  date: string;
  tier: "full" | "teaser";
  source: { name: string; url: string; feed?: string | undefined };
  license: SourceRef["license"];
  attribution: string;
  title: string;
  teaser: string;
  text?: string | undefined;
  wordCount: number;
  readingMinutes: number;
  level: Level;
  levelConfidence: number;
  metrics: ReadabilityMetrics;
  topics: string[];
  glossary: VocabEntry[];
  exercises: Exercise[];
  questions?:
    | {
        id: string;
        kind: "choice" | "truefalse" | "open";
        q: string;
        options?: string[] | undefined;
        answer?: string | undefined;
      }[]
    | undefined;
  writingPrompt?: string | undefined;
  discussionQuestion?: string | undefined;
  origin: "device" | "feed";
  fetchedAt: string;
  generatedBy?: string | undefined;
}
