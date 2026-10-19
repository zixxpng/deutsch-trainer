import { describe, expect, it } from "vitest";
import type { z } from "zod";
import {
  ArticleSchema,
  BackupFileSchema,
  CardStateSchema,
  ChapterSchema,
  CoachResultSchema,
  DailyFeedSchema,
  ErrorTagSchema,
  ExerciseSchema,
  GradeResultSchema,
  LearningEventSchema,
  ListeningItemSchema,
  NoteSchema,
  ScenarioSchema,
  SourceRefSchema,
  TopicSchema,
  VideoItemSchema,
  YouTubeChannelSchema,
} from "../src/schemas.js";
import { ERROR_TAGS } from "../src/taxonomy.js";
import * as fx from "./fixtures.js";

type Case = [name: string, schema: z.ZodTypeAny, valid: unknown, invalid: unknown];

const without = <T extends object>(o: T, key: keyof T): unknown => {
  const copy = { ...o };
  delete copy[key];
  return copy;
};

const cases: Case[] = [
  ["SourceRef", SourceRefSchema, fx.externalSource, without(fx.externalSource, "attribution")],
  ...Object.values(fx.exercises).map((ex): Case => [`Exercise ${ex.kind}`, ExerciseSchema, ex, { ...ex, level: "D1" }]),
  ["Topic", TopicSchema, fx.topic, without(fx.topic, "generators")],
  ["Chapter", ChapterSchema, fx.chapter, { ...fx.chapter, modules: [{ skills: ["X"] }] }],
  ["Scenario", ScenarioSchema, fx.scenario, { ...fx.scenario, group: "urlaub" }],
  ["Article", ArticleSchema, fx.article, { ...fx.article, tier: "summary" }],
  ["YouTubeChannel", YouTubeChannelSchema, fx.channel, { ...fx.channel, levels: ["A2"] }],
  ["VideoItem", VideoItemSchema, fx.video, without(fx.video, "source")],
  ["ListeningItem", ListeningItemSchema, fx.listeningItem, { ...fx.listeningItem, tasks: [{ kind: "choice" }] }],
  ["Note", NoteSchema, fx.note, { ...fx.note, templates: ["unknown-template"] }],
  ["GradeResult", GradeResultSchema, fx.gradeResult, { ...fx.gradeResult, srsRating: 5 }],
  ["LearningEvent", LearningEventSchema, fx.learningEvent, { ...fx.learningEvent, feature: "start" }],
  ["CoachResult", CoachResultSchema, fx.coachResult, without(fx.coachResult, "hints")],
  ["CardState", CardStateSchema, fx.cardState, { ...fx.cardState, state: "suspended" }],
  ["DailyFeed", DailyFeedSchema, fx.dailyFeed, { ...fx.dailyFeed, version: 2 }],
  ["BackupFile", BackupFileSchema, fx.backupFile, { ...fx.backupFile, app: "other-app" }],
];

describe("schema round-trips", () => {
  it.each(cases)("%s: valid fixture survives parse and JSON round-trip", (_name, schema, valid) => {
    const parsed = schema.parse(valid);
    expect(parsed).toEqual(valid);
    expect(schema.parse(JSON.parse(JSON.stringify(parsed)))).toEqual(valid);
  });

  it.each(cases)("%s: invalid fixture is rejected", (_name, schema, _valid, invalid) => {
    expect(schema.safeParse(invalid).success).toBe(false);
  });
});

describe("source rules (CLAUDE.md §7)", () => {
  it("requires attribution and sourceUrl on external items", () => {
    expect(SourceRefSchema.safeParse(without(fx.externalSource, "sourceUrl")).success).toBe(false);
    expect(SourceRefSchema.safeParse({ kind: "external", license: "link-only" }).success).toBe(false);
  });

  it("requires generatedBy on generated items", () => {
    expect(SourceRefSchema.safeParse({ kind: "generated", license: "proprietary-own" }).success).toBe(false);
    expect(SourceRefSchema.safeParse(fx.listeningItem.source).success).toBe(true);
  });

  it("accepts own and user-owned items without attribution", () => {
    expect(SourceRefSchema.safeParse(fx.ownSource).success).toBe(true);
    expect(SourceRefSchema.safeParse({ kind: "user", license: "user-owned" }).success).toBe(true);
  });
});

describe("error taxonomy", () => {
  it("has exactly one entry with label and explanation per ErrorTag", () => {
    const tags = ERROR_TAGS.map((t) => t.tag);
    expect(new Set(tags).size).toBe(tags.length);
    expect([...tags].sort()).toEqual([...ErrorTagSchema.options].sort());
    for (const t of ERROR_TAGS) {
      expect(t.label.length).toBeGreaterThan(0);
      expect(t.explanation.length).toBeGreaterThan(0);
    }
  });
});
