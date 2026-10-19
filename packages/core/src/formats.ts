// Section 9: Formats, Coach, Daily Feed, Source Adapters, Backup

import type { Article } from "./article.js";
import type { Note } from "./flashcards.js";
import type { GradeError } from "./grading.js";
import type { LearningEvent } from "./learner.js";
import type { ListeningFeedback, VideoItem } from "./listening.js";
import type { NativeBridge } from "./platform.js";
import type { CardState } from "./srs.js";
import type { Level, SourceRef } from "./types.js";

export interface CoachState {
  goalsDone: string[];
  stageId?: string | undefined;
  summary?: string | undefined;
}

export interface CoachResult {
  corrections: GradeError[];
  naturalAlternative?: string | undefined; // how a native speaker would say it, at the learner's level
  goalsDone: string[]; // goal ids achieved so far
  stageId?: string | undefined;
  hints: string[]; // 3 possible next replies at the learner's level
}

export interface DailyFeed {
  version: 1;
  date: string;
  generatedAt: string;
  articles: Article[]; // tier "full" with text + deterministic exercises; tier "teaser" without text
  videos: VideoItem[]; // new uploads from catalog channels (last 14 days) + refreshed archive sample
  catalogVersion: string; // channel catalog revision used
}

export interface SourceAdapter {
  id: string;
  name: string;
  tier: "full" | "teaser";
  license: SourceRef["license"];
  cors: boolean; // can the web build fetch it directly?
  levels: Level[];
  fetchCandidates(
    date: string,
    bridge: NativeBridge,
  ): Promise<{ title: string; url: string; teaser?: string | undefined; published?: string | undefined }[]>;
  fetchFull?(url: string, bridge: NativeBridge): Promise<{ text: string; attribution: string }>; // tier "full" only
}

export interface BackupFile {
  app: "deutsch-trainer";
  version: 2;
  createdAt: string;
  device: string;
  events: LearningEvent[];
  cards: { notes: Note[]; states: Record<string, CardState> };
  settings: Record<string, unknown>;
  history: {
    listening: ListeningFeedback[];
    articlesRead: string[];
    scenarios: Record<string, unknown>;
  };
  keys?: Record<string, string> | undefined; // only if the learner opted in
  mediaIndex?: { id: string; bytes: number }[] | undefined; // media travel in a zip next to backup.json
}
