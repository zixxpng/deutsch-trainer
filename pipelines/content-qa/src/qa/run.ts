// Content QA run (task 2.8): generates a seeded sample per topic, every row of every bank and deck, and runs the
// rules. Findings listed in the reviewed allow-list (allowlist.json, each with a reason and a proposed action) do not
// fail the check; every other severe finding does.

import { readFileSync } from "node:fs";
import { BANKS, KASUS_MINE, PRONOUN_DECK, createGenerators } from "@dt/content";
import type { TopicsChunk, VocabChunk } from "@dt/content";
import { buildChunks, checkContent, readContentDir } from "@dt/content/compiler";
import type { Exercise } from "@dt/core";
import { type Issue, RULES, type RuleId, checkCorpus, checkExercise } from "./rules.ts";

export const DEFAULT_ITEMS_PER_TOPIC = 300;

export type Action = "accept" | "fix-in-content" | "ask-owner";
export const ACTIONS: readonly Action[] = ["accept", "fix-in-content", "ask-owner"];

/** A reviewed allow-list entry: matches findings of one rule, optionally narrowed to a topic and keys. */
export interface AllowEntry {
  rule: RuleId;
  topic?: string;
  /** Exact keys of the finding (for findings across items: the joined key, "a + b"). */
  keys?: string[];
  /** Regular expression the finding's key must match. */
  keyPattern?: string;
  reason: string;
  action: Action;
}

export interface AllowedIssue extends Issue {
  reason: string;
  action: Action;
}

export interface QaResult {
  itemsPerTopic: number;
  topics: number;
  exercises: number;
  issues: Issue[];
  allowed: AllowedIssue[];
  open: Issue[];
  /** Allow-list entries that matched nothing (the issue is gone or the entry is wrong). */
  stale: AllowEntry[];
  ok: boolean;
}

/** Parses and validates allowlist.json; throws a readable error on a malformed entry. */
export function parseAllowList(json: string): AllowEntry[] {
  const data = JSON.parse(json) as { entries?: unknown };
  if (!Array.isArray(data.entries)) throw new Error("allowlist.json: expected { entries: [...] }");
  return data.entries.map((raw, i) => {
    const e = raw as Partial<AllowEntry>;
    const where = `allowlist.json entries[${i}]`;
    if (!e.rule || !(e.rule in RULES)) throw new Error(`${where}: unknown rule ${String(e.rule)}`);
    if (!e.reason?.trim()) throw new Error(`${where}: a reason is required`);
    if (!e.action || !ACTIONS.includes(e.action))
      throw new Error(`${where}: action must be one of ${ACTIONS.join(", ")}`);
    if (e.keys !== undefined && !Array.isArray(e.keys)) throw new Error(`${where}: keys must be a list`);
    if (e.keyPattern !== undefined) new RegExp(e.keyPattern);
    return e as AllowEntry;
  });
}

export function matches(entry: AllowEntry, issue: Issue): boolean {
  if (entry.rule !== issue.rule) return false;
  if (entry.topic !== undefined && entry.topic !== issue.topicId) return false;
  if (entry.keys !== undefined && !entry.keys.includes(issue.key)) return false;
  if (entry.keyPattern !== undefined && !new RegExp(entry.keyPattern).test(issue.key)) return false;
  return true;
}

/** Splits findings into allowed and open ones; `ok` is false if any open finding is severe. */
export function applyAllowList(
  issues: Issue[],
  entries: AllowEntry[],
): Pick<QaResult, "allowed" | "open" | "stale" | "ok"> {
  const used = new Set<AllowEntry>();
  const allowed: AllowedIssue[] = [];
  const open: Issue[] = [];
  for (const issue of issues) {
    const entry = entries.find((e) => matches(e, issue));
    if (entry) {
      used.add(entry);
      allowed.push({ ...issue, reason: entry.reason, action: entry.action });
    } else open.push(issue);
  }
  return {
    allowed,
    open,
    stale: entries.filter((e) => !used.has(e)),
    ok: !open.some((i) => i.severity === "severe"),
  };
}

/** The exercises QA looks at: N seeded draws per topic plus every row of every bank and deck. */
export function sampleExercises(contentDir: string, itemsPerTopic: number): { topics: number; exercises: Exercise[] } {
  const checked = checkContent(readContentDir(contentDir));
  if (checked.problems.length) throw new Error(`content has ${checked.problems.length} schema problem(s)`);
  const chunks = buildChunks(checked.model);
  const topics = (chunks.get("topics") as TopicsChunk).topics;
  const vocabulary = (["vocab/B2", "vocab/C1"] as const).flatMap((id) => (chunks.get(id) as VocabChunk).entries);
  const set = createGenerators({ topics, vocabulary });
  const exercises: Exercise[] = [];
  for (const topic of topics) exercises.push(...set.sample(topic.id, itemsPerTopic, `qa:${topic.id}`));
  for (const id of [...Object.keys(BANKS).map((b) => `bank:${b}`), PRONOUN_DECK, KASUS_MINE])
    exercises.push(...set.rows(id, `qa:rows:${id}`));
  return { topics: topics.length, exercises };
}

export function runQa(contentDir: string, allowListPath: string, itemsPerTopic = DEFAULT_ITEMS_PER_TOPIC): QaResult {
  const { topics, exercises } = sampleExercises(contentDir, itemsPerTopic);
  const issues = [...exercises.flatMap(checkExercise), ...checkCorpus(exercises)];
  const unique = new Map<string, Issue>();
  for (const i of issues) {
    const id = `${i.rule}\u0000${i.topicId}\u0000${i.key}\u0000${i.message}`;
    if (!unique.has(id)) unique.set(id, i);
  }
  const deduped = [...unique.values()];
  const entries = parseAllowList(readFileSync(allowListPath, "utf8"));
  return { itemsPerTopic, topics, exercises: exercises.length, issues: deduped, ...applyAllowList(deduped, entries) };
}
