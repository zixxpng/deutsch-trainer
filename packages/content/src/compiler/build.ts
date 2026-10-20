// Turns the checked content model into chunks, then into hashed files plus a manifest. Pure apart from the hash
// function passed in; the output is deterministic for the same content.

import type { Level } from "@dt/core";
import { LEVELS } from "@dt/core";
import {
  CONTENT_FORMAT,
  type ChunkId,
  type ContentBundle,
  type ContentManifest,
  type ExamsChunk,
  type GrammarChunk,
  type LevelsChunk,
  type RedemittelChunk,
  type ScenarioMetaChunk,
  type ScenariosChunk,
  type TopicsChunk,
  type VocabChunk,
  chapterChunkId,
  chunkSchema,
} from "../chunks.js";
import type { CompiledChapter } from "../schemas.js";
import { chapterVocabulary, vocabEntryId } from "../vocab.js";
import type { ContentModel } from "./check.js";

export function buildChunks(model: ContentModel): Map<ChunkId, unknown> {
  const chunks = new Map<ChunkId, unknown>();
  const compiledChapters = new Map<string, CompiledChapter>();
  for (const { data } of model.chapters) {
    const core = model.vocab.find((v) => v.data.level === data.level)?.data.chapters[data.id] ?? [];
    compiledChapters.set(data.id, { ...data, vocabulary: chapterVocabulary(core, data) });
  }

  const levels: LevelsChunk = {
    levels: model.levels.map(({ data }) => ({
      level: data.level,
      title: data.title,
      ...(data.book === undefined ? {} : { book: data.book }),
      chapters: model.chapters
        .filter((c) => c.data.level === data.level)
        .map(({ data: c }) => ({
          id: c.id,
          number: c.number,
          title: c.title,
          themes: c.themes,
          grammar: c.grammar.map((g) => g.title),
          topicIds: [...new Set(c.grammar.flatMap((g) => g.practice.map((p) => p.topicId)))],
        })),
      source: data.source,
    })),
  };
  chunks.set("levels", levels);

  if (model.topics) {
    const { source, categories, topics } = model.topics.data;
    const chunk: TopicsChunk = {
      categories: categories.map((c) => ({ ...c, source })),
      topics: topics.map((t) => ({ ...t, source })),
    };
    chunks.set("topics", chunk);
  }

  if (model.grammar.length > 0) {
    const chunk: GrammarChunk = {
      groups: model.grammar.map(({ data }) => ({
        ...data.group,
        pages: data.pages.map((p) => ({ ...p, source: data.source })),
      })),
    };
    chunks.set("grammar", chunk);
  }

  if (model.redemittel.length > 0) {
    const chunk: RedemittelChunk = {
      categories: model.redemittel.flatMap(({ data }) => data.categories.map((c) => ({ ...c, source: data.source }))),
      items: model.redemittel.flatMap(({ data }) => data.items.map((x) => ({ ...x, source: data.source }))),
    };
    chunks.set("redemittel", chunk);
  }

  if (model.exams.length > 0 && model.examBands) {
    const chunk: ExamsChunk = { exams: model.exams.map((e) => e.data), bands: model.examBands.data };
    chunks.set("exams", chunk);
  }

  if (model.scenarioGroups || model.dailyQuestions) {
    const groups = model.scenarioGroups?.data;
    const questions = model.dailyQuestions?.data;
    const chunk: ScenarioMetaChunk = {
      groups: groups ? groups.groups.map((g) => ({ ...g, source: groups.source })) : [],
      dailyQuestions: questions ? questions.questions.map((q) => ({ ...q, source: questions.source })) : [],
    };
    chunks.set("scenarios/meta", chunk);
  }

  const allScenarios = model.scenarios.flatMap((f) => f.data.scenarios);
  const levelsWithContent = LEVELS.filter(
    (l) => model.chapters.some((c) => c.data.level === l) || allScenarios.some((s) => s.level === l),
  );
  for (const level of levelsWithContent) {
    const chapters = model.chapters.filter((c) => c.data.level === level).map((c) => c.data.id);
    for (const id of chapters) {
      const chapter = compiledChapters.get(id);
      if (chapter) chunks.set(chapterChunkId(id), chapter);
    }
    if (chapters.length > 0) chunks.set(`vocab/${level}`, vocabChunk(level, chapters, compiledChapters));
    const scenarios = allScenarios.filter((s) => s.level === level);
    if (scenarios.length > 0) {
      const chunk: ScenariosChunk = { level, scenarios };
      chunks.set(`scenarios/${level}`, chunk);
    }
  }

  // Self-check: every chunk must match its published schema (a failure here is a compiler bug).
  for (const [chunkId, data] of chunks) {
    const result = chunkSchema(chunkId).safeParse(data);
    if (!result.success) throw new Error(`compiled chunk ${chunkId} is invalid: ${result.error.message}`);
    chunks.set(chunkId, result.data);
  }
  return chunks;
}

function vocabChunk(level: Level, chapterIds: string[], compiled: Map<string, CompiledChapter>): VocabChunk {
  return {
    level,
    entries: chapterIds.flatMap((chapterId) => {
      const chapter = compiled.get(chapterId);
      if (!chapter) return [];
      return chapter.vocabulary.map((entry, i) => ({
        ...entry,
        id: vocabEntryId(chapterId, i),
        chapterId,
        source: chapter.source,
      }));
    }),
  };
}

export interface CompiledFile {
  /** Path relative to the output folder. */
  path: string;
  text: string;
}

export interface CompiledContent {
  manifest: ContentManifest;
  /** Chunk files plus manifest.json. */
  files: CompiledFile[];
  bundle: ContentBundle;
}

export type Hash = (text: string) => string;

/** Serialises chunks (minified JSON), names them by content hash and writes the manifest. */
export function packChunks(chunks: Map<ChunkId, unknown>, sha256: Hash): CompiledContent {
  const files: CompiledFile[] = [];
  const entries: ContentManifest["chunks"] = {};
  const bundleChunks: Record<string, unknown> = {};
  for (const [chunkId, data] of chunks) {
    const text = JSON.stringify(data);
    const hash = sha256(text);
    const path = `${chunkId}.${hash.slice(0, 10)}.json`;
    files.push({ path, text });
    entries[chunkId] = { file: path, sha256: hash, bytes: new TextEncoder().encode(text).length };
    bundleChunks[chunkId] = data;
  }
  const version = sha256(
    Object.entries(entries)
      .map(([chunkId, e]) => `${chunkId}:${e.sha256}`)
      .join("\n"),
  ).slice(0, 12);
  const manifest: ContentManifest = { format: CONTENT_FORMAT, version, chunks: entries };
  files.push({ path: "manifest.json", text: `${JSON.stringify(manifest, null, 2)}\n` });
  return { manifest, files, bundle: { manifest, chunks: bundleChunks } };
}
