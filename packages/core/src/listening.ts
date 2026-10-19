// Listening types

import type { Exercise } from "./content.js";
import type { Level, SourceRef } from "./types.js";

export interface YouTubeChannel {
  channelId: string;
  name: string;
  levels: [Level, Level];
  kinds: ("news" | "explainer" | "interview" | "vlog" | "series" | "kids" | "podcast" | "learner")[];
  topics: string[];
  variety: "DE" | "AT" | "CH";
  playlists?: { id: string; title: string; level?: Level | undefined }[] | undefined;
  notes?: string | undefined;
}

export interface VideoItem {
  videoId: string;
  channelId: string;
  title: string;
  description?: string | undefined;
  publishedAt: string;
  durationSec?: number | undefined;
  level: Level;
  embeddable?: boolean | undefined;
  thumbnail?: string | undefined;
  source: SourceRef;
}

export interface DailyListening {
  date: string;
  items: { slot: "main" | "easier" | "challenge" | "interest"; video: VideoItem }[];
}

export interface ListeningFeedback {
  videoId: string;
  date: string;
  comprehension: 1 | 2 | 3 | 4 | 5;
  difficulty: "zu leicht" | "passt" | "zu schwer";
  minutes: number;
}

export interface ListeningItem {
  id: string;
  title: string;
  level: Level;
  topics: string[];
  script: { speaker: string; text: string }[];
  audio?:
    | {
        url: string;
        durationSec: number;
        timestamps?: { start: number; end: number; text: string }[] | undefined;
      }
    | undefined;
  tasks: Exercise[];
  source: SourceRef;
}
