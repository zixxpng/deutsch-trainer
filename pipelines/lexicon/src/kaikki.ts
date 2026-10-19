// Stream reader and input schema for the kaikki.org German extract of the English Wiktionary (wiktextract JSONL).
//
// One JSON object per line, about 1 GB uncompressed: the reader streams line by line (optionally through gunzip)
// and never holds the file in memory. Only the fields the lexicon uses are validated; everything else is dropped.
// Field reference: wiktextract README ("Format of the extracted word entries") and
// src/wiktextract/extractor/en/type_utils.py.

import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { z } from "zod";

const Str = z.string();
const Tags = z.array(Str).optional();

export const KaikkiFormSchema = z.object({
  form: Str,
  tags: Tags,
  source: Str.optional(),
});

const KaikkiExampleSchema = z.object({
  text: Str.optional(),
  translation: Str.optional(),
  english: Str.optional(),
  type: Str.optional(),
});

const KaikkiTranslationSchema = z.object({
  lang_code: Str.optional(),
  code: Str.optional(),
  word: Str.optional(),
});

const KaikkiLinkSchema = z.object({ word: Str });

export const KaikkiSenseSchema = z.object({
  glosses: z.array(Str).optional(),
  raw_glosses: z.array(Str).optional(),
  tags: Tags,
  form_of: z.array(KaikkiLinkSchema).optional(),
  alt_of: z.array(KaikkiLinkSchema).optional(),
  examples: z.array(KaikkiExampleSchema).optional(),
  translations: z.array(KaikkiTranslationSchema).optional(),
});

const KaikkiTemplateSchema = z.object({
  name: Str,
  args: z.record(Str, z.unknown()).optional(),
  expansion: Str.optional(),
  extra_data: z.object({ tags: Tags }).optional(),
});

export const KaikkiEntrySchema = z.object({
  word: Str.min(1),
  pos: Str,
  lang_code: Str.optional(),
  senses: z.array(KaikkiSenseSchema).default([]),
  forms: z.array(KaikkiFormSchema).optional(),
  sounds: z.array(z.object({ ipa: Str.optional(), tags: Tags })).optional(),
  head_templates: z.array(KaikkiTemplateSchema).optional(),
  info_templates: z.array(KaikkiTemplateSchema).optional(),
  categories: z.array(Str).optional(),
  translations: z.array(KaikkiTranslationSchema).optional(),
  // A string since May 2026, a number before.
  etymology_number: z.union([Str, z.number()]).optional(),
});
export type KaikkiEntry = z.infer<typeof KaikkiEntrySchema>;
export type KaikkiForm = z.infer<typeof KaikkiFormSchema>;
export type KaikkiSense = z.infer<typeof KaikkiSenseSchema>;

export interface ReadStats {
  lines: number;
  parsed: number;
  invalidJson: number;
  invalidShape: number;
  skippedByFilter: number;
}

export interface ReadOptions {
  /** Cheap pre-filter on the raw object before Zod validation (e.g. by part of speech). */
  keep?: (raw: { pos?: unknown; lang_code?: unknown }) => boolean;
  /** Called for the first few rejected lines, for the build report. */
  onReject?: (lineNo: number, reason: string) => void;
}

/** Lines of a text file, gunzipped when the path ends in ".gz". */
export function readLines(path: string): AsyncIterable<string> {
  const file = createReadStream(path);
  const input = path.endsWith(".gz") ? file.pipe(createGunzip()) : file;
  return createInterface({ input, crlfDelay: Number.POSITIVE_INFINITY });
}

/** Validated entries from wiktextract JSONL lines; malformed lines are counted, not fatal. */
export async function* readKaikki(
  lines: AsyncIterable<string> | Iterable<string>,
  stats: ReadStats,
  options: ReadOptions = {},
): AsyncGenerator<KaikkiEntry> {
  for await (const line of lines) {
    stats.lines++;
    const text = line.trim();
    if (text === "") continue;
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      stats.invalidJson++;
      options.onReject?.(stats.lines, "invalid JSON");
      continue;
    }
    if (typeof raw !== "object" || raw === null) {
      stats.invalidShape++;
      options.onReject?.(stats.lines, "not an object");
      continue;
    }
    if (options.keep && !options.keep(raw as { pos?: unknown; lang_code?: unknown })) {
      stats.skippedByFilter++;
      continue;
    }
    const result = KaikkiEntrySchema.safeParse(raw);
    if (!result.success) {
      stats.invalidShape++;
      options.onReject?.(stats.lines, result.error.issues[0]?.message ?? "invalid entry");
      continue;
    }
    stats.parsed++;
    yield result.data;
  }
}

export function emptyReadStats(): ReadStats {
  return { lines: 0, parsed: 0, invalidJson: 0, invalidShape: 0, skippedByFilter: 0 };
}
