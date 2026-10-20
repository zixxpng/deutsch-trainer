// Reading legacy progress: the backup text ("Statistik und Einstellungen → Sicherung erstellen"), a raw dump of the
// `kt*` localStorage keys, or the claude.ai artifact's sync document. Every value is validated; malformed input is
// rejected with a German message the Profil view can show as is.

import type { z } from "zod";
import {
  LEGACY_KEY_SCHEMAS,
  LegacyBackupSchema,
  type LegacyKey,
  LegacySyncPayloadSchema,
  type LegacyValues,
} from "./schemas.js";

export type LegacyFormat = "backup" | "keys" | "sync";

/** Rejected input; `message` is German UI copy. */
export class LegacyImportError extends Error {
  readonly code: "not-json" | "not-ours" | "new-format" | "empty" | "malformed-key";
  readonly key?: string | undefined;

  constructor(code: LegacyImportError["code"], message: string, key?: string) {
    super(message);
    this.name = "LegacyImportError";
    this.code = code;
    this.key = key;
  }
}

export interface ParsedLegacy {
  format: LegacyFormat;
  /** Backup date (ISO) of a backup text, sync time of a sync document. */
  createdAt: string | null;
  values: LegacyValues;
  /** `kt*` keys present but not read (sync bookkeeping, today's plan, exam draw counts). */
  ignoredKeys: string[];
}

const MSG = {
  notJson: "Das ist kein gültiger Sicherungstext. Bitte den ganzen Text einfügen.",
  notOurs: "Dieser Text stammt nicht aus dem Deutsch-Trainer.",
  newFormat: "Das ist eine Sicherung der neuen Version. Lade sie unter „Sicherung laden“, nicht hier.",
  empty: "In diesem Text ist kein Lernstand enthalten.",
  unreadable: (key: string) => `Die Sicherung ist beschädigt: Der Eintrag „${key}“ lässt sich nicht lesen.`,
  malformed: (key: string, where: string) =>
    `Die Sicherung ist beschädigt: Der Eintrag „${key}“ hat ein unerwartetes Format${where ? ` (bei „${where}“)` : ""}.`,
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A raw localStorage value: the string legacy wrote, or (in hand-made dumps) the value itself. */
function decode(key: string, raw: unknown): unknown {
  if (typeof raw !== "string") return raw;
  if (raw === "") return undefined; // legacy store.get: empty → default
  try {
    return JSON.parse(raw);
  } catch {
    throw new LegacyImportError("malformed-key", MSG.unreadable(key), key);
  }
}

function validate(entries: Record<string, unknown>): { values: LegacyValues; ignoredKeys: string[] } {
  const values: Record<string, unknown> = {};
  const ignoredKeys: string[] = [];
  for (const [key, raw] of Object.entries(entries)) {
    if (!/^kt/.test(key)) continue;
    const schema = (LEGACY_KEY_SCHEMAS as Record<string, z.ZodTypeAny>)[key];
    if (!schema) {
      ignoredKeys.push(key);
      continue;
    }
    const value = decode(key, raw);
    // "null" is how legacy stores "nothing yet" (kt6-place after a reset, kt3-stats before the first answer)
    if (value === undefined || value === null) continue;
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new LegacyImportError("malformed-key", MSG.malformed(key, issue?.path.join(".") ?? ""), key);
    }
    values[key] = parsed.data;
  }
  return { values: values as LegacyValues, ignoredKeys };
}

/** Sync document → the localStorage keys it stands for (legacy `syncPayload` / `mergeAdapt`). */
function syncToKeys(doc: z.infer<typeof LegacySyncPayloadSchema>): Record<string, unknown> {
  const part = (key: string, s: string | undefined): unknown => (s === undefined ? undefined : decode(key, s));
  const out: Record<string, unknown> = { "kt3-stats": part("stats", doc.stats) };
  if (doc.settings) out["kt3-settings"] = part("settings", doc.settings);
  if (doc.stars) out["kt4-stars"] = part("stars", doc.stars);
  const hist = part("hist", doc.hist);
  if (isRecord(hist)) for (const [k, v] of Object.entries(hist)) out[k] = v;
  const adapt = part("adapt", doc.adapt);
  if (isRecord(adapt)) {
    if (adapt.rt !== undefined) out["kt6-rating"] = adapt.rt;
    if (adapt.it !== undefined) out["kt6-items"] = adapt.it;
    if (adapt.pl != null) out["kt6-place"] = adapt.pl;
    if (adapt.pr != null) out["kt6-place-res"] = adapt.pr;
  }
  const extra = part("extra", doc.extra);
  if (isRecord(extra)) {
    if (isRecord(extra.sz)) out["kt6-sz"] = { drafts: {}, tf: {}, ...extra.sz };
    if (extra.read !== undefined) out["kt6-read"] = extra.read;
  }
  return out;
}

/** Parses legacy progress text in any of the three formats. Throws `LegacyImportError`. */
export function parseLegacyProgress(text: string): ParsedLegacy {
  let data: unknown;
  try {
    data = JSON.parse(text.trim());
  } catch {
    throw new LegacyImportError("not-json", MSG.notJson);
  }
  if (!isRecord(data)) throw new LegacyImportError("not-json", MSG.notJson);
  let format: LegacyFormat;
  let entries: Record<string, unknown>;
  let createdAt: string | null = null;
  if (data.app === "deutsch-trainer" && data.version === 2) throw new LegacyImportError("new-format", MSG.newFormat);
  if (data.app !== undefined) {
    const backup = LegacyBackupSchema.safeParse(data);
    if (!backup.success) throw new LegacyImportError("not-ours", MSG.notOurs);
    format = "backup";
    entries = backup.data.keys;
    createdAt = backup.data.d ?? null;
  } else if (Object.keys(data).some((k) => /^kt/.test(k))) {
    format = "keys";
    entries = data;
  } else {
    const sync = LegacySyncPayloadSchema.safeParse(data);
    if (!sync.success) throw new LegacyImportError("not-ours", MSG.notOurs);
    format = "sync";
    entries = syncToKeys(sync.data);
    createdAt = sync.data.at ? new Date(sync.data.at).toISOString() : null;
  }
  const { values, ignoredKeys } = validate(entries);
  if (!Object.keys(values).length) throw new LegacyImportError("empty", MSG.empty);
  return { format, createdAt, values, ignoredKeys };
}

export type { LegacyKey };
