import { describe, expect, it } from "vitest";
import {
  BackupFileSchema,
  ChapterSchema,
  CoachResultSchema,
  ExerciseSchema,
  GradeResultSchema,
  LearningEventSchema,
  NoteSchema,
  ScenarioSchema,
  SourceRefSchema,
  TopicSchema,
} from "../src/schemas.js";

describe("Zod schema validation", () => {
  const validSource = {
    kind: "original" as const,
    license: "CC-BY-SA" as const,
    attribution: "Deutsch-Trainer Team",
  };

  it("validates SourceRefSchema", () => {
    expect(SourceRefSchema.safeParse(validSource).success).toBe(true);
    expect(SourceRefSchema.safeParse({ kind: "invalid", license: "CC0" }).success).toBe(false);
  });

  it("validates ExerciseSchema across kinds", () => {
    const choiceEx = {
      id: "ex1",
      key: "ex.choice.1",
      topicId: "passiv",
      level: "B2",
      skill: "grammatik",
      prompt: "Wähle die richtige Form.",
      explanation: "Passiv mit werden + Partizip II.",
      source: validSource,
      kind: "choice",
      options: ["wird gebaut", "ist gebaut", "hat gebaut"],
      answer: "wird gebaut",
    };
    expect(ExerciseSchema.safeParse(choiceEx).success).toBe(true);

    const gapEx = {
      id: "ex2",
      key: "ex.gap.1",
      topicId: "konj2",
      level: "B1",
      skill: "grammatik",
      prompt: "Ergänze die Lücke.",
      explanation: "Konjunktiv II von haben.",
      source: validSource,
      kind: "gap",
      sentence: "Wenn ich Zeit ___, käme ich vorbei.",
      answers: [["hätte"]],
    };
    expect(ExerciseSchema.safeParse(gapEx).success).toBe(true);

    const invalidEx = {
      id: "ex-bad",
      kind: "choice",
      // missing required fields
    };
    expect(ExerciseSchema.safeParse(invalidEx).success).toBe(false);
  });

  it("validates TopicSchema", () => {
    const topic = {
      id: "konj2",
      level: "B1",
      category: "Verben",
      title: "Konjunktiv II",
      subtitle: "Wünsche und Höflichkeit",
      rule: "hätte/wäre/würde + Infinitiv",
      generators: ["gen.konj2.1"],
    };
    expect(TopicSchema.safeParse(topic).success).toBe(true);
  });

  it("validates ChapterSchema", () => {
    const chapter = {
      id: "B2-1",
      level: "B2",
      number: 1,
      title: "Heimat ist...",
      themes: "Heimat, Identität, Migration",
      intro: {
        summary: "Über das Konzept Heimat sprechen",
        words: [
          {
            lemma: "die Heimat",
            kind: "N",
            article: "die",
            plural: null,
            definition: "Ort, wo man sich zu Hause fühlt",
          },
        ],
      },
      modules: [
        {
          skills: ["L", "S"],
          summary: "Modul 1: Ankommen",
          words: [],
          redemittel: ["red.1"],
          scenarioIds: ["sc.1"],
        },
      ],
      grammar: [
        {
          title: "Partizipialattribute",
          practice: [{ topicId: "part.attr" }],
        },
      ],
      vocabulary: [],
      redemittel: ["red.1"],
      source: validSource,
    };
    expect(ChapterSchema.safeParse(chapter).success).toBe(true);
  });

  it("validates ScenarioSchema", () => {
    const scenario = {
      id: "sc-wohnung",
      level: "B2",
      group: "alltag",
      type: "dialog",
      title: "Wohnungsbesichtigung",
      situation: "Du besichtigst eine Wohnung und sprichst mit dem Vermieter.",
      learnerRole: "Du bist Interessent und fragst nach Nebenkosten.",
      persona: {
        name: "Herr Schmidt",
        role: "Vermieter",
        register: "Sie",
        traits: ["geschäftlich", "freundlich"],
        speakingStyle: "präzise",
        opening: "Guten Tag, kommen Sie bitte herein.",
      },
      goals: [
        { id: "g1", text: "Nach Nebenkosten fragen" },
        { id: "g2", text: "Einzugstermin klären" },
      ],
      redemittel: ["rm.fragen"],
      source: validSource,
    };
    expect(ScenarioSchema.safeParse(scenario).success).toBe(true);
  });

  it("validates NoteSchema", () => {
    const note = {
      id: "note-1",
      deckId: "b2-wortschatz",
      level: "B2",
      fields: {
        lemma: "nachvollziehen",
        meaning: "verstehen, begreifen",
      },
      templates: ["vocab-de-meaning"],
      tags: ["b2", "verben"],
      source: validSource,
    };
    expect(NoteSchema.safeParse(note).success).toBe(true);
  });

  it("validates GradeResultSchema and CoachResultSchema", () => {
    const grade = {
      verdict: "acceptable",
      score: 0.9,
      layer: "rules",
      errors: [
        {
          start: 5,
          end: 11,
          text: "grossen",
          suggestion: "großen",
          tag: "RECHTSCHREIBUNG",
          severity: "minor",
          message: "Nach langem Vokal 'ß' schreiben.",
        },
      ],
      confidence: 0.95,
      srsRating: 3,
    };
    expect(GradeResultSchema.safeParse(grade).success).toBe(true);

    const coach = {
      corrections: grade.errors,
      naturalAlternative: "Das kann ich gut nachvollziehen.",
      goalsDone: ["g1"],
      hints: ["Frage nach den Nebenkosten.", "Sage danke."],
    };
    expect(CoachResultSchema.safeParse(coach).success).toBe(true);
  });

  it("validates LearningEventSchema", () => {
    const event = {
      id: "018f1a2b-3c4d-7000-8000-000000000001",
      ts: Date.now(),
      feature: "ueben",
      skill: "grammatik",
      itemKey: "ex.passiv.1",
      outcome: {
        verdict: "correct",
        score: 1.0,
      },
      durationMs: 4200,
    };
    expect(LearningEventSchema.safeParse(event).success).toBe(true);
  });

  it("validates BackupFileSchema", () => {
    const backup = {
      app: "deutsch-trainer",
      version: 2,
      createdAt: "2026-10-19T12:00:00Z",
      device: "MacBook",
      events: [],
      cards: {
        notes: [],
        states: {},
      },
      settings: {},
      history: {
        listening: [],
        articlesRead: [],
        scenarios: {},
      },
    };
    expect(BackupFileSchema.safeParse(backup).success).toBe(true);
  });
});
