// Lexicon data format v1, shared by the build pipeline (writer, pipelines/lexicon) and the lookup client (reader).
//
// This file is loaded directly by Node's type stripping in the pipeline, so it must stay self-contained:
// erasable TypeScript only, no relative imports, only `zod` at runtime (types from `@dt/core` are erased).
//
// Layout of a built lexicon folder:
//   index.json          LexiconIndex: shard keys, sizes, prefetch list, attribution
//   shards/<key>.json   LexiconShard: entries whose lemma falls under <key>, forms whose spelling falls under <key>
//   LICENSE-DATA.md     attribution and CC BY-SA terms
//
// Shard keys are prefixes of the folded form (see `foldForm`), at least two characters long, padded with "_".
// A crowded prefix is split one character deeper, so the set of keys is prefix-free and `findShardKey` finds
// exactly one shard for any form.

import type { HelperLang, Level, LexEntry } from "@dt/core";
import { z } from "zod";

export const LEXICON_FORMAT_VERSION = 1;
export const SHARD_FORMAT = "dt-lexicon-shard";
export const INDEX_FORMAT = "dt-lexicon-index";

/** Gzip budget per shard (WS-12 task 12.3). */
export const MAX_SHARD_GZIP_BYTES = 200 * 1024;
export const MIN_KEY_DEPTH = 2;

// ---------------------------------------------------------------------------------------------------------------
// Normalisation

/** Lookup spelling: NFC, trimmed, lowercase. Keeps umlauts and ß. */
export function lowerForm(form: string): string {
  return form.normalize("NFC").trim().toLowerCase();
}

/** Folded spelling for shard keys and tolerant matching: ä→a, ö→o, ü→u, ß→ss, other diacritics removed. */
export function foldForm(form: string): string {
  return lowerForm(form)
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .normalize("NFC");
}

/** Shard key of a form at a given depth: folded, non a–z characters as "_", padded with "_". */
export function shardKey(form: string, depth: number): string {
  const folded = foldForm(form).replace(/[^a-z]/g, "_");
  return folded.slice(0, depth).padEnd(depth, "_");
}

/** The one shard key from `keys` that covers `form`, or undefined when no shard can contain it. */
export function findShardKey(form: string, keys: ReadonlySet<string>, maxDepth: number): string | undefined {
  for (let depth = MIN_KEY_DEPTH; depth <= maxDepth; depth++) {
    const key = shardKey(form, depth);
    if (keys.has(key)) return key;
  }
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Lemma ids and form references

export const LEX_POS = ["noun", "verb", "adj", "adv", "prep", "conj", "pron", "other"] as const;
export type LexPos = (typeof LEX_POS)[number];

/**
 * Stable id of an entry inside one data version: "Tisch:noun", homographs "Band:noun:1", "Band:noun:2".
 * Lemmas never contain ":" or whitespace (the pipeline skips such entries).
 */
export function lemmaId(lemma: string, pos: LexPos, homograph: number): string {
  return homograph > 0 ? `${lemma}:${pos}:${homograph}` : `${lemma}:${pos}`;
}

export function parseLemmaId(id: string): { lemma: string; pos: LexPos; homograph: number } | null {
  const parts = id.split(":");
  const [lemma, pos, n] = parts;
  if (!lemma || !pos || parts.length > 3 || !(LEX_POS as readonly string[]).includes(pos)) return null;
  const homograph = n === undefined ? 0 : Number(n);
  if (!Number.isInteger(homograph) || homograph < 0) return null;
  return { lemma, pos: pos as LexPos, homograph };
}

/**
 * A form points at its lemmas. A plain string is an unconditional reference. A pair [id, particle] is a finite
 * verb form in split position ("fängt" + "an" → anfangen): it only applies when the particle appears later in
 * the clause, which the client checks against the sentence.
 */
export const FormRefSchema = z.union([z.string().min(1), z.tuple([z.string().min(1), z.string().min(1)])]);
export type FormRef = z.infer<typeof FormRefSchema>;

export function refId(ref: FormRef): string {
  return typeof ref === "string" ? ref : ref[0];
}
export function refParticle(ref: FormRef): string | undefined {
  return typeof ref === "string" ? undefined : ref[1];
}

// ---------------------------------------------------------------------------------------------------------------
// Entry data (LexEntry without `source`, which the index supplies once for all entries)

export const HELPER_LANGS = ["en", "ar", "tr", "uk", "ru", "fa", "fr", "es", "pl", "ro", "it", "pt"] as const;
export const LEVEL_VALUES = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

// Compile-time parity with @dt/core (frozen contract): these fail to typecheck if the contract changes.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const helperLangParity: Same<(typeof HELPER_LANGS)[number], HelperLang> = true;
const levelParity: Same<(typeof LEVEL_VALUES)[number], Level> = true;
const posParity: Same<LexPos, LexEntry["pos"]> = true;
void helperLangParity;
void levelParity;
void posParity;

// Partial record keyed by helper language; infers Partial<Record<HelperLang, string[]>> like the contract.
const GlossesSchema = z.record(z.enum(HELPER_LANGS), z.array(z.string()));

export const LexEntryDataSchema = z
  .object({
    lemma: z.string().min(1),
    pos: z.enum(LEX_POS),
    gender: z.enum(["m", "f", "n"]).optional(),
    plural: z.string().nullable().optional(),
    genitive: z.string().optional(),
    verb: z
      .object({
        present3: z.string(),
        preterite: z.string(),
        participle: z.string(),
        aux: z.enum(["haben", "sein", "both"]),
        separable: z.string().optional(),
        reflexive: z.boolean().optional(),
      })
      .strict()
      .optional(),
    governs: z.array(z.string()).optional(),
    ipa: z.string().optional(),
    glosses: GlossesSchema,
    examples: z.array(z.object({ de: z.string(), en: z.string().optional() }).strict()).optional(),
    frequencyRank: z.number().int().positive().optional(),
    level: z.enum(LEVEL_VALUES).optional(),
  })
  .strict();
export type LexEntryData = Omit<LexEntry, "source">;

// Parity in both directions between the schema and the contract type (minus `source`).
const entryParity: Same<z.infer<typeof LexEntryDataSchema>, LexEntryData> = true;
void entryParity;

// ---------------------------------------------------------------------------------------------------------------
// Shard and index files

export const LexiconShardSchema = z
  .object({
    format: z.literal(SHARD_FORMAT),
    version: z.literal(LEXICON_FORMAT_VERSION),
    key: z.string().min(MIN_KEY_DEPTH),
    entries: z.record(z.string(), LexEntryDataSchema),
    forms: z.record(z.string(), z.array(FormRefSchema).min(1)),
  })
  .strict();
export type LexiconShard = z.infer<typeof LexiconShardSchema>;

export const ShardInfoSchema = z
  .object({
    key: z.string().min(MIN_KEY_DEPTH),
    entries: z.number().int().nonnegative(),
    forms: z.number().int().nonnegative(),
    bytes: z.number().int().nonnegative(),
    gzipBytes: z.number().int().nonnegative(),
  })
  .strict();
export type ShardInfo = z.infer<typeof ShardInfoSchema>;

export const DataSourceSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    url: z.string(),
    license: z.string(),
    attribution: z.string(),
    retrieved: z.string().optional(),
    sha256: z.string().optional(),
  })
  .strict();
export type DataSource = z.infer<typeof DataSourceSchema>;

export const LexiconIndexSchema = z
  .object({
    format: z.literal(INDEX_FORMAT),
    version: z.literal(LEXICON_FORMAT_VERSION),
    /** Changes whenever any shard changes; clients key their cache on it. */
    dataVersion: z.string().min(1),
    builtAt: z.string(),
    license: z.literal("CC-BY-SA-4.0"),
    /** Short attribution shown with every entry (LexEntry.source.attribution). */
    attribution: z.string().min(1),
    /** Per-entry source URL; "{lemma}" is replaced by the URI-encoded lemma. */
    entryUrlTemplate: z.string().min(1),
    sources: z.array(DataSourceSchema),
    maxKeyDepth: z.number().int().min(MIN_KEY_DEPTH),
    shards: z.array(ShardInfoSchema),
    /** Shard keys that cover the most running text, most useful first. */
    prefetch: z.array(z.string()),
    counts: z.object({ entries: z.number().int().nonnegative(), forms: z.number().int().nonnegative() }).strict(),
  })
  .strict();
export type LexiconIndex = z.infer<typeof LexiconIndexSchema>;

export function shardPath(key: string): string {
  return `shards/${key}.json`;
}

/** Rebuild the full contract entry from shard data and the index's attribution. */
export function toLexEntry(
  data: LexEntryData,
  index: Pick<LexiconIndex, "attribution" | "entryUrlTemplate">,
): LexEntry {
  return {
    ...data,
    source: {
      kind: "external",
      license: "CC-BY-SA",
      attribution: index.attribution,
      sourceUrl: index.entryUrlTemplate.replace("{lemma}", encodeURIComponent(data.lemma)),
    },
  };
}
