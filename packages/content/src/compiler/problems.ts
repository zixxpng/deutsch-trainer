// Readable problem reports: file, JSON path, what is wrong.

import type { ZodIssue } from "zod";

export interface Problem {
  /** Path relative to the repository root, e.g. "content/levels/b2/chapters/b2-01.json". */
  file: string;
  /** JSON path inside the file ("$.modules[2].title"), or "" for the whole file. */
  path: string;
  message: string;
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function jsonPath(segments: readonly (string | number)[]): string {
  return segments.reduce<string>((out, segment) => {
    if (typeof segment === "number") return `${out}[${segment}]`;
    return IDENTIFIER.test(segment) ? `${out}.${segment}` : `${out}[${JSON.stringify(segment)}]`;
  }, "$");
}

export function issueMessage(issue: ZodIssue): string {
  if (issue.code === "invalid_type" && issue.received === "undefined") {
    return `missing required field (expected ${issue.expected})`;
  }
  if (issue.code === "invalid_type") return `expected ${issue.expected}, got ${issue.received}`;
  if (issue.code === "unrecognized_keys") {
    return `unknown field${issue.keys.length > 1 ? "s" : ""} ${issue.keys.map((k) => `"${k}"`).join(", ")} (check the spelling)`;
  }
  return issue.message;
}

/** Problems for a failed Zod parse; union issues are flattened to their most specific branch messages. */
export function zodProblems(file: string, issues: readonly ZodIssue[], prefix: (string | number)[] = []): Problem[] {
  return issues.flatMap((issue): Problem[] => {
    if (issue.code === "invalid_union" && issue.unionErrors.length > 0) {
      const best = [...issue.unionErrors].sort((a, b) => a.issues.length - b.issues.length)[0];
      if (best) return zodProblems(file, best.issues, prefix);
    }
    return [{ file, path: jsonPath([...prefix, ...issue.path]), message: issueMessage(issue) }];
  });
}

/** Line and column for a JSON.parse error that reports a character position. */
export function jsonSyntaxProblem(file: string, text: string, error: unknown): Problem {
  const message = error instanceof Error ? error.message : String(error);
  const position =
    /position (\d+)/.exec(message)?.[1] ?? (/end of JSON input/.test(message) ? String(text.length) : null);
  if (position !== null) {
    const before = text.slice(0, Number(position));
    const line = before.split("\n").length;
    const column = before.length - before.lastIndexOf("\n");
    const reason = message.replace(/\s*(in JSON )?at position \d+.*$/s, "");
    return { file, path: "", message: `invalid JSON at line ${line}, column ${column}: ${reason}` };
  }
  return { file, path: "", message: `invalid JSON: ${message}` };
}

export function formatProblem(p: Problem): string {
  return p.path ? `${p.file}: ${p.path}: ${p.message}` : `${p.file}: ${p.message}`;
}
