// Level band from frequency rank and part of speech, adjusted by a curated override list.
//
// Bands follow the WS-12 brief (A1 ≈ top 1,000 everyday lemmas … C1 beyond ~10,000). Closed word classes
// (prepositions, conjunctions, pronouns, articles and other function words) are learned early, so they move one
// band easier. Lemmas without a rank get no level: the data has no evidence for one.

import type { Level } from "@dt/core";
import { LEVEL_VALUES, type LexPos } from "@dt/lexicon/format";
import { z } from "zod";

export const RANK_BANDS: readonly { maxRank: number; level: Level }[] = [
  { maxRank: 1000, level: "A1" },
  { maxRank: 2500, level: "A2" },
  { maxRank: 5000, level: "B1" },
  { maxRank: 10000, level: "B2" },
];

const CLOSED_CLASSES: ReadonlySet<LexPos> = new Set(["prep", "conj", "pron", "other"]);

export function levelFromRank(rank: number | undefined, pos: LexPos): Level | undefined {
  if (rank === undefined) return undefined;
  const band = RANK_BANDS.find((b) => rank <= b.maxRank)?.level ?? "C1";
  if (!CLOSED_CLASSES.has(pos)) return band;
  const i = LEVEL_VALUES.indexOf(band);
  return LEVEL_VALUES[Math.max(0, i - 1)];
}

export const LevelOverridesSchema = z
  .object({
    description: z.string(),
    overrides: z.array(
      z
        .object({
          lemma: z.string().min(1),
          pos: z.enum(["noun", "verb", "adj", "adv", "prep", "conj", "pron", "other"]),
          level: z.enum(LEVEL_VALUES),
        })
        .strict(),
    ),
  })
  .strict();
export type LevelOverrides = z.infer<typeof LevelOverridesSchema>;

/** Map "lemma|pos" → level. Duplicate keys are a data error. */
export function overrideMap(file: LevelOverrides): Map<string, Level> {
  const map = new Map<string, Level>();
  for (const o of file.overrides) {
    const key = `${o.lemma}|${o.pos}`;
    if (map.has(key)) throw new Error(`level-overrides: duplicate entry ${key}`);
    map.set(key, o.level);
  }
  return map;
}

export function estimateLevel(
  lemma: string,
  pos: LexPos,
  rank: number | undefined,
  overrides: ReadonlyMap<string, Level>,
): Level | undefined {
  return overrides.get(`${lemma}|${pos}`) ?? levelFromRank(rank, pos);
}
