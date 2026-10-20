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

// The extract is large and its details vary between pages: one odd item (a null field, a link without a word)
// must not cost the whole entry. Optional strings accept null; arrays drop the items that do not validate.
const Str = z.string();
const OptStr = z
  .string()
  .nullish()
  .transform((v) => v ?? undefined);

/** Array whose invalid items are dropped instead of failing the entry; absent stays absent. */
function lenient<T extends z.ZodTypeAny>(item: T) {
  return z
    .array(z.unknown())
    .nullish()
    .transform((items): z.output<T>[] | undefined => {
      if (items === null || items === undefined) return undefined;
      const out: z.output<T>[] = [];
      for (const i of items) {
        const r = item.safeParse(i);
        if (r.success) out.push(r.data);
      }
      return out;
    });
}

const Tags = lenient(Str);

export const KaikkiFormSchema = z.object({
  form: Str,
  tags: Tags,
  source: OptStr,
});

const KaikkiExampleSchema = z.object({
  text: OptStr,
  translation: OptStr,
  english: OptStr,
  type: OptStr,
});

const KaikkiTranslationSchema = z.object({
  lang_code: OptStr,
  code: OptStr,
  word: OptStr,
});

const KaikkiLinkSchema = z.object({ word: Str });

export const KaikkiSenseSchema = z.object({
  glosses: lenient(Str),
  raw_glosses: lenient(Str),
  tags: Tags,
  form_of: lenient(KaikkiLinkSchema),
  alt_of: lenient(KaikkiLinkSchema),
  examples: lenient(KaikkiExampleSchema),
  translations: lenient(KaikkiTranslationSchema),
});

const KaikkiTemplateSchema = z.object({
  name: Str,
  args: z
    .record(Str, z.unknown())
    .nullish()
    .transform((v) => v ?? undefined),
  expansion: OptStr,
  extra_data: z
    .object({ tags: Tags })
    .nullish()
    .transform((v) => v ?? undefined),
});

export const KaikkiEntrySchema = z.object({
  word: Str.min(1),
  pos: Str,
  lang_code: OptStr,
  senses: lenient(KaikkiSenseSchema).transform((s) => s ?? []),
  forms: lenient(KaikkiFormSchema),
  sounds: lenient(z.object({ ipa: OptStr, tags: Tags })),
  head_templates: lenient(KaikkiTemplateSchema),
  info_templates: lenient(KaikkiTemplateSchema),
  categories: lenient(Str),
  translations: lenient(KaikkiTranslationSchema),
  // A string since May 2026, a number before.
  etymology_number: z.union([Str, z.number()]).nullish(),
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
      const issue = result.error.issues[0];
      options.onReject?.(stats.lines, issue ? `${issue.path.join(".")}: ${issue.message}` : "invalid entry");
      continue;
    }
    stats.parsed++;
    yield result.data;
  }
}

export function emptyReadStats(): ReadStats {
  return { lines: 0, parsed: 0, invalidJson: 0, invalidShape: 0, skippedByFilter: 0 };
}
