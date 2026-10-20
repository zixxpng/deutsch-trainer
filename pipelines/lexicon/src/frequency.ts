// Frequency sources are pluggable: each format turns a word list into (form, count) pairs. Ranks are computed per
// lemma after the forms are mapped through the inflection index (see build.ts), so lists of word forms work.

import { lowerForm } from "@dt/lexicon/format";

export const FREQUENCY_FORMATS = ["counts", "leipzig", "ranked"] as const;
export type FrequencyFormat = (typeof FREQUENCY_FORMATS)[number];

/**
 * - counts:  "<word> <count>" per line (hermitdave/FrequencyWords, OpenSubtitles 2018)
 * - leipzig: "<id>\t<word>\t<count>" per line (Leipzig Corpora Collection *-words.txt)
 * - ranked:  one word per line, most frequent first (count = lines − position)
 */
export function parseFrequencyLine(line: string, format: FrequencyFormat, lineNo: number, total: number) {
  const text = line.trim();
  if (text === "" || text.startsWith("#")) return null;
  let word: string | undefined;
  let count: number;
  if (format === "counts") {
    const m = /^(.+?)\s+(\d+)$/.exec(text);
    word = m?.[1];
    count = Number(m?.[2]);
  } else if (format === "leipzig") {
    const parts = text.split("\t");
    word = parts[1];
    count = Number(parts[2]);
  } else {
    word = text;
    count = Math.max(1, total - lineNo);
  }
  if (!word || !Number.isFinite(count) || count <= 0) return null;
  return { form: lowerForm(word), count };
}

/** Sum counts per lowercase form (lists may contain case variants of the same form). */
export function frequencyTable(
  lines: Iterable<string>,
  format: FrequencyFormat,
  total = 0,
): { counts: Map<string, number>; rejected: number } {
  const counts = new Map<string, number>();
  let rejected = 0;
  let lineNo = 0;
  for (const line of lines) {
    const row = parseFrequencyLine(line, format, lineNo++, total);
    if (!row) {
      if (line.trim() !== "") rejected++;
      continue;
    }
    counts.set(row.form, (counts.get(row.form) ?? 0) + row.count);
  }
  return { counts, rejected };
}

/**
 * Spread each form's count over the lemma groups it can belong to and rank the groups.
 * `groupsOf(form)` returns lemma group keys (homographs share one group, as a list of forms cannot tell them apart);
 * a form shared by several groups gives each an equal share.
 */
export function rankGroups(
  counts: ReadonlyMap<string, number>,
  groupsOf: (form: string) => readonly string[],
  rankable: (group: string) => boolean,
): Map<string, number> {
  const score = new Map<string, number>();
  for (const [form, count] of counts) {
    const groups = groupsOf(form);
    if (groups.length === 0) continue;
    const share = count / groups.length;
    for (const g of groups) score.set(g, (score.get(g) ?? 0) + share);
  }
  const ordered = [...score.entries()]
    .filter(([g]) => rankable(g))
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const ranks = new Map<string, number>();
  ordered.forEach(([g], i) => ranks.set(g, i + 1));
  return ranks;
}
