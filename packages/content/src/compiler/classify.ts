// Which schema a file under content/ follows, decided by its path (POSIX, relative to content/).

import type { Level } from "@dt/core";
import { LEVELS } from "@dt/core";

export type FileKind =
  | { kind: "topics" }
  | { kind: "level"; level: Level }
  | { kind: "vocab"; level: Level }
  | { kind: "chapter"; level: Level; name: string }
  | { kind: "scenarios"; chapterFile: boolean; name: string }
  | { kind: "scenario-groups" }
  | { kind: "daily-questions" }
  | { kind: "redemittel" }
  | { kind: "grammar" }
  | { kind: "exam" }
  | { kind: "exam-bands" }
  /** Folder owned by another workstream (listening/, decks/ …): only the JSON syntax is checked here. */
  | { kind: "unowned" }
  /** Inside a compiled folder but matches no known file: an error. */
  | { kind: "unknown"; expected: string };

/** Folders the compiler reads; any other JSON file there is a mistake. */
export const COMPILED_ROOTS = ["levels", "scenarios", "redemittel", "grammar", "exams"] as const;

const NAME = "[a-z0-9][a-z0-9-]*";
const levelOf = (folder: string): Level | null => LEVELS.find((l) => l.toLowerCase() === folder) ?? null;

export function classify(path: string): FileKind {
  if (path === "topics.json") return { kind: "topics" };
  const parts = path.split("/");
  const [root] = parts;

  if (root === "levels") {
    const level = parts[1] ? levelOf(parts[1]) : null;
    const expected =
      "levels/<level>/level.json, levels/<level>/vocab.json or levels/<level>/chapters/<level>-<NN>.json";
    if (!level) return { kind: "unknown", expected };
    if (parts.length === 3 && parts[2] === "level.json") return { kind: "level", level };
    if (parts.length === 3 && parts[2] === "vocab.json") return { kind: "vocab", level };
    if (parts.length === 4 && parts[2] === "chapters" && new RegExp(`^${NAME}\\.json$`).test(parts[3] ?? "")) {
      return { kind: "chapter", level, name: (parts[3] ?? "").slice(0, -5) };
    }
    return { kind: "unknown", expected };
  }
  if (root === "scenarios") {
    if (path === "scenarios/groups.json") return { kind: "scenario-groups" };
    if (path === "scenarios/daily-questions.json") return { kind: "daily-questions" };
    const file = new RegExp(`^${NAME}\\.json$`);
    if (parts.length === 2 && file.test(parts[1] ?? "")) {
      return { kind: "scenarios", chapterFile: false, name: (parts[1] ?? "").slice(0, -5) };
    }
    if (parts.length === 3 && parts[1] === "chapters" && file.test(parts[2] ?? "")) {
      return { kind: "scenarios", chapterFile: true, name: (parts[2] ?? "").slice(0, -5) };
    }
    return { kind: "unknown", expected: "scenarios/<name>.json or scenarios/chapters/<level>-<NN>.json" };
  }
  if (root === "redemittel" || root === "grammar" || root === "exams") {
    if (parts.length !== 2 || !new RegExp(`^${NAME}\\.json$`).test(parts[1] ?? "")) {
      return { kind: "unknown", expected: `${root}/<name>.json (lower case, digits and hyphens)` };
    }
    if (root === "redemittel") return { kind: "redemittel" };
    if (root === "grammar") return { kind: "grammar" };
    return path === "exams/bands.json" ? { kind: "exam-bands" } : { kind: "exam" };
  }
  return { kind: "unowned" };
}
