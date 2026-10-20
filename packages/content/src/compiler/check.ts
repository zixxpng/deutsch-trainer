// Validates content files: JSON syntax, schema per file kind, then cross-file rules (unique ids, references,
// file naming, sanitised HTML). Pure: takes file texts, returns problems and the parsed model.

import type { Level, SourceRef } from "@dt/core";
import { LEVELS } from "@dt/core";
import type { ZodTypeAny, z } from "zod";
import { sanitizeHtml } from "../html.js";
import {
  type ChapterSource,
  ChapterSourceSchema,
  type DailyQuestionsFile,
  DailyQuestionsFileSchema,
  type Exam,
  type ExamBandsFile,
  ExamBandsFileSchema,
  ExamSchema,
  type GrammarFile,
  GrammarFileSchema,
  type LevelFile,
  LevelFileSchema,
  type RedemittelFile,
  RedemittelFileSchema,
  type ScenarioFile,
  ScenarioFileSchema,
  type ScenarioGroupsFile,
  ScenarioGroupsFileSchema,
  type TopicsFile,
  TopicsFileSchema,
  type VocabFile,
  VocabFileSchema,
} from "../schemas.js";
import { classify } from "./classify.js";
import { type Problem, jsonPath, jsonSyntaxProblem, zodProblems } from "./problems.js";

export interface ContentFile {
  /** POSIX path relative to the content folder, e.g. "levels/b2/chapters/b2-01.json". */
  path: string;
  text: string;
}

export interface Loaded<T> {
  file: string;
  data: T;
}

export interface ContentModel {
  topics: Loaded<TopicsFile> | null;
  levels: Loaded<LevelFile>[];
  vocab: Loaded<VocabFile>[];
  chapters: Loaded<ChapterSource>[];
  /** General files first, then scenarios/chapters/, each in name order (= legacy order). */
  scenarios: Loaded<ScenarioFile>[];
  scenarioGroups: Loaded<ScenarioGroupsFile> | null;
  dailyQuestions: Loaded<DailyQuestionsFile> | null;
  /** In file-name order. */
  redemittel: Loaded<RedemittelFile>[];
  /** In file-name order. */
  grammar: Loaded<GrammarFile>[];
  exams: Loaded<Exam>[];
  examBands: Loaded<ExamBandsFile> | null;
}

export interface CheckResult {
  problems: Problem[];
  model: ContentModel;
  /** Files outside the compiled folders: syntax-checked only. */
  unowned: string[];
}

export interface CheckOptions {
  /** Prefix for file names in problems, e.g. "content/". */
  displayPrefix?: string;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");
const levelOrder = (l: Level): number => LEVELS.indexOf(l);
const sameSource = (a: SourceRef, b: SourceRef): boolean => JSON.stringify(a) === JSON.stringify(b);

export function checkContent(files: readonly ContentFile[], options: CheckOptions = {}): CheckResult {
  const prefix = options.displayPrefix ?? "content/";
  const problems: Problem[] = [];
  const unowned: string[] = [];
  const model: ContentModel = {
    topics: null,
    levels: [],
    vocab: [],
    chapters: [],
    scenarios: [],
    scenarioGroups: null,
    dailyQuestions: null,
    redemittel: [],
    grammar: [],
    exams: [],
    examBands: null,
  };
  const chapterFiles = new Map<string, { level: Level; name: string }>();
  const scenarioFiles = new Map<string, { chapterFile: boolean; name: string }>();

  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (const { path, text } of sorted) {
    const file = `${prefix}${path}`;
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (error) {
      problems.push(jsonSyntaxProblem(file, text, error));
      continue;
    }
    const kind = classify(path);
    if (kind.kind === "unowned") {
      unowned.push(file);
      continue;
    }
    if (kind.kind === "unknown") {
      problems.push({ file, path: "", message: `unexpected file here; expected ${kind.expected}` });
      continue;
    }
    const parse = <S extends ZodTypeAny>(schema: S): Loaded<z.infer<S>> | null => {
      const result = schema.safeParse(json);
      if (!result.success) {
        problems.push(...zodProblems(file, result.error.issues));
        return null;
      }
      return { file, data: result.data };
    };
    switch (kind.kind) {
      case "topics":
        model.topics = parse(TopicsFileSchema);
        break;
      case "level": {
        const loaded = parse(LevelFileSchema);
        if (!loaded) break;
        if (loaded.data.level !== kind.level) {
          problems.push({
            file,
            path: "$.level",
            message: `"${loaded.data.level}" does not match the folder (${kind.level})`,
          });
        }
        model.levels.push(loaded);
        break;
      }
      case "vocab": {
        const loaded = parse(VocabFileSchema);
        if (!loaded) break;
        if (loaded.data.level !== kind.level) {
          problems.push({
            file,
            path: "$.level",
            message: `"${loaded.data.level}" does not match the folder (${kind.level})`,
          });
        }
        model.vocab.push(loaded);
        break;
      }
      case "chapter": {
        const loaded = parse(ChapterSourceSchema);
        if (!loaded) break;
        chapterFiles.set(file, { level: kind.level, name: kind.name });
        model.chapters.push(loaded);
        break;
      }
      case "scenarios": {
        const loaded = parse(ScenarioFileSchema);
        if (!loaded) break;
        scenarioFiles.set(file, kind);
        model.scenarios.push(loaded);
        break;
      }
      case "scenario-groups":
        model.scenarioGroups = parse(ScenarioGroupsFileSchema);
        break;
      case "daily-questions":
        model.dailyQuestions = parse(DailyQuestionsFileSchema);
        break;
      case "redemittel": {
        const loaded = parse(RedemittelFileSchema);
        if (loaded) model.redemittel.push(loaded);
        break;
      }
      case "grammar": {
        const loaded = parse(GrammarFileSchema);
        if (loaded) model.grammar.push(loaded);
        break;
      }
      case "exam": {
        const loaded = parse(ExamSchema);
        if (loaded) model.exams.push(loaded);
        break;
      }
      case "exam-bands":
        model.examBands = parse(ExamBandsFileSchema);
        break;
    }
  }

  model.scenarios.sort((a, b) => {
    const ka = scenarioFiles.get(a.file)?.chapterFile ? 1 : 0;
    const kb = scenarioFiles.get(b.file)?.chapterFile ? 1 : 0;
    return ka - kb || (a.file < b.file ? -1 : 1);
  });
  model.chapters.sort((a, b) => levelOrder(a.data.level) - levelOrder(b.data.level) || a.data.number - b.data.number);
  model.levels.sort((a, b) => levelOrder(a.data.level) - levelOrder(b.data.level));
  model.vocab.sort((a, b) => levelOrder(a.data.level) - levelOrder(b.data.level));

  // Cross-file rules need every file parsed; with a broken file they would only repeat its problems.
  if (problems.length === 0) problems.push(...crossCheck(model, chapterFiles, scenarioFiles));
  return { problems, model, unowned };
}

/** Records the first place each id is defined and reports duplicates. */
class IdIndex {
  readonly ids = new Set<string>();
  readonly what: string;
  readonly problems: Problem[];
  constructor(what: string, problems: Problem[]) {
    this.what = what;
    this.problems = problems;
  }
  add(id: string, file: string, path: (string | number)[]): void {
    if (this.ids.has(id))
      this.problems.push({ file, path: jsonPath(path), message: `duplicate ${this.what} id "${id}"` });
    this.ids.add(id);
  }
  has(id: string): boolean {
    return this.ids.has(id);
  }
}

function crossCheck(
  model: ContentModel,
  chapterFiles: Map<string, { level: Level; name: string }>,
  scenarioFiles: Map<string, { chapterFile: boolean; name: string }>,
): Problem[] {
  const problems: Problem[] = [];
  /** An empty path means the file as a whole (its name or place), not its root object. */
  const at = (file: string, path: (string | number)[], message: string): void => {
    problems.push({ file, path: path.length > 0 ? jsonPath(path) : "", message });
  };

  // ----- ids -----
  const chapters = new IdIndex("chapter", problems);
  for (const { file, data } of model.chapters) chapters.add(data.id, file, ["id"]);
  const scenarios = new IdIndex("scenario", problems);
  for (const { file, data } of model.scenarios)
    data.scenarios.forEach((s, i) => scenarios.add(s.id, file, ["scenarios", i, "id"]));
  const topics = new IdIndex("topic", problems);
  const topicGenerators = new Map<string, number>();
  const categories = new IdIndex("topic category", problems);
  if (model.topics) {
    const { file, data } = model.topics;
    data.categories.forEach((c, i) => categories.add(c.id, file, ["categories", i, "id"]));
    data.topics.forEach((t, i) => {
      topics.add(t.id, file, ["topics", i, "id"]);
      topicGenerators.set(t.id, t.generators.length);
    });
  }
  const pages = new IdIndex("grammar page", problems);
  const groups = new IdIndex("grammar group", problems);
  for (const { file, data } of model.grammar) {
    groups.add(data.group.id, file, ["group", "id"]);
    data.pages.forEach((p, i) => pages.add(p.id, file, ["pages", i, "id"]));
  }
  const redemittel = new IdIndex("Redemittel category", problems);
  for (const { file, data } of model.redemittel)
    data.categories.forEach((c, i) => redemittel.add(c.id, file, ["categories", i, "id"]));
  const exams = new IdIndex("exam", problems);
  for (const { file, data } of model.exams) exams.add(data.id, file, ["id"]);
  const scenarioGroups = new IdIndex("scenario group", problems);
  if (model.scenarioGroups) {
    const { file, data } = model.scenarioGroups;
    data.groups.forEach((g, i) => scenarioGroups.add(g.id, file, ["groups", i, "id"]));
  }

  const ref = (index: IdIndex, what: string, value: string, file: string, path: (string | number)[]): void => {
    if (!index.has(value)) at(file, path, `unknown ${what} "${value}"`);
  };

  // ----- levels, chapters, vocabulary -----
  const levelsWithFile = new Set(model.levels.map((l) => l.data.level));
  const vocabByLevel = new Map(model.vocab.map((v) => [v.data.level, v]));
  for (const { file, data } of model.chapters) {
    const place = chapterFiles.get(file);
    if (place) {
      if (data.level !== place.level) at(file, ["level"], `"${data.level}" does not match the folder (${place.level})`);
      const expectedName = `${data.level.toLowerCase()}-${pad2(data.number)}`;
      if (place.name !== expectedName)
        at(file, [], `file name should be ${expectedName}.json for chapter ${data.level} ${data.number}`);
    }
    if (data.id !== `${data.level}-${data.number}`)
      at(file, ["id"], `should be "${data.level}-${data.number}" (level and number)`);
    if (!levelsWithFile.has(data.level))
      at(file, ["level"], `levels/${data.level.toLowerCase()}/level.json is missing`);
    const vocab = vocabByLevel.get(data.level);
    const core = vocab?.data.chapters[data.id];
    if (vocab && core && core.length > 0 && !sameSource(vocab.data.source, data.source)) {
      at(file, ["source"], `differs from ${vocab.file} $.source; chapter vocabulary merges both, so they must match`);
    }
  }
  for (const { file, data } of model.vocab) {
    for (const chapterId of Object.keys(data.chapters)) {
      const chapter = model.chapters.find((c) => c.data.id === chapterId);
      if (!chapter) at(file, ["chapters", chapterId], `unknown chapter "${chapterId}"`);
      else if (chapter.data.level !== data.level)
        at(file, ["chapters", chapterId], `chapter is not a ${data.level} chapter`);
    }
  }

  // ----- references from chapters -----
  for (const { file, data } of model.chapters) {
    data.redemittel.forEach((r, i) => ref(redemittel, "Redemittel category", r, file, ["redemittel", i]));
    data.modules.forEach((m, mi) => {
      m.redemittel.forEach((r, i) => ref(redemittel, "Redemittel category", r, file, ["modules", mi, "redemittel", i]));
      m.scenarioIds.forEach((s, i) => ref(scenarios, "scenario", s, file, ["modules", mi, "scenarioIds", i]));
    });
    data.grammar.forEach((g, gi) => {
      if (g.refId !== undefined) ref(pages, "grammar page", g.refId, file, ["grammar", gi, "refId"]);
      g.practice.forEach((p, pi) => {
        const path = ["grammar", gi, "practice", pi];
        const count = topicGenerators.get(p.topicId);
        if (count === undefined) return at(file, [...path, "topicId"], `unknown topic "${p.topicId}"`);
        p.generatorIdx?.forEach((g, i) => {
          if (g >= count) at(file, [...path, "generatorIdx", i], `topic "${p.topicId}" has only ${count} generator(s)`);
        });
      });
    });
  }

  // ----- topics -----
  if (model.topics) {
    const { file, data } = model.topics;
    data.topics.forEach((t, i) => {
      ref(categories, "topic category", t.category, file, ["topics", i, "category"]);
      if (t.refId !== undefined) ref(pages, "grammar page", t.refId, file, ["topics", i, "refId"]);
      if (t.generators.length === 0 && !t.special)
        at(file, ["topics", i, "generators"], "a topic needs generators or `special`");
    });
  }

  // ----- grammar -----
  for (const { file, data } of model.grammar) {
    data.pages.forEach((p, i) => {
      if (p.group !== data.group.id)
        at(file, ["pages", i, "group"], `"${p.group}" does not match the file's group "${data.group.id}"`);
      p.topicIds?.forEach((t, ti) => ref(topics, "topic", t, file, ["pages", i, "topicIds", ti]));
      const html: [string, (string | number)[]][] = [
        [p.bodyHtml, ["pages", i, "bodyHtml"]],
        [p.short, ["pages", i, "short"]],
        ...(p.examples ?? []).map((x, xi): [string, (string | number)[]] => [x, ["pages", i, "examples", xi]]),
      ];
      for (const [value, path] of html) {
        const clean = sanitizeHtml(value);
        if (clean !== value) at(file, path, `HTML is not sanitised: ${firstDifference(value, clean)}`);
      }
    });
  }

  // ----- Redemittel -----
  for (const { file, data } of model.redemittel) {
    data.items.forEach((item, i) => {
      ref(redemittel, "Redemittel category", item.categoryId, file, ["items", i, "categoryId"]);
      const gapProblem = checkGaps(item.text);
      if (gapProblem) at(file, ["items", i, "text"], gapProblem);
    });
  }

  // ----- scenarios -----
  for (const { file, data } of model.scenarios) {
    const place = scenarioFiles.get(file);
    data.scenarios.forEach((s, i) => {
      s.redemittel.forEach((r, ri) =>
        ref(redemittel, "Redemittel category", r, file, ["scenarios", i, "redemittel", ri]),
      );
      if (s.chapterId !== undefined) ref(chapters, "chapter", s.chapterId, file, ["scenarios", i, "chapterId"]);
      if (model.scenarioGroups) ref(scenarioGroups, "scenario group", s.group, file, ["scenarios", i, "group"]);
      if (place?.chapterFile) {
        const expected = s.chapterId
          ? `${s.chapterId.split("-")[0]?.toLowerCase()}-${pad2(Number(s.chapterId.split("-")[1]))}`
          : null;
        if (expected !== place.name)
          at(
            file,
            ["scenarios", i, "chapterId"],
            `scenarios in chapters/${place.name}.json must belong to that chapter`,
          );
      } else if (s.chapterId !== undefined) {
        at(file, ["scenarios", i, "chapterId"], "chapter scenarios belong in scenarios/chapters/<level>-<NN>.json");
      }
    });
  }

  // ----- exams -----
  for (const { file, data } of model.exams) {
    if (data.kind === "grammar-check") {
      for (const topicId of Object.keys(data.topicWeights))
        ref(topics, "topic", topicId, file, ["topicWeights", topicId]);
      data.extras.forEach((x, i) => ref(topics, "topic", x.topicId, file, ["extras", i, "topicId"]));
    } else {
      const parts = new Set(data.items.map((x) => x.part));
      for (const part of Object.keys(data.quota)) {
        if (!parts.has(part)) at(file, ["quota", part], `no items for part "${part}"`);
      }
      const itemIds = new IdIndex("exam item", problems);
      data.items.forEach((x, i) => {
        itemIds.add(x.id, file, ["items", i, "id"]);
        x.tokens.forEach((t, ti) => {
          if (t.skill !== undefined && !(t.skill in data.skills))
            at(file, ["items", i, "tokens", ti, "skill"], `unknown skill "${t.skill}"`);
        });
      });
    }
  }
  if (model.examBands) {
    const { file, data } = model.examBands;
    const last = data.bands[data.bands.length - 1];
    if (last && (last.minScore !== 0 || last.minArea !== undefined)) {
      at(file, ["bands", data.bands.length - 1], "the last band must catch every result (minScore 0, no minArea)");
    }
  }
  return problems;
}

/** Gap syntax for Redemittel practice: "[right|wrong|wrong]", at least two non-empty options, no nesting. */
export function checkGaps(text: string): string | null {
  let depth = 0;
  for (const ch of text) {
    if (ch === "[") depth++;
    if (ch === "]") depth--;
    if (depth < 0 || depth > 1) return "unbalanced [ ] in gap";
  }
  if (depth !== 0) return "unbalanced [ ] in gap";
  for (const gap of text.matchAll(/\[([^\]]*)\]/g)) {
    const options = (gap[1] ?? "").split("|");
    if (options.length < 2 || options.some((o) => o.trim() === "")) {
      return `gap "${gap[0]}" needs at least two non-empty options (right first)`;
    }
  }
  return null;
}

function firstDifference(a: string, b: string): string {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const from = Math.max(0, i - 20);
  return `found "${a.slice(from, i + 30)}", sanitised "${b.slice(from, i + 30)}"`;
}
