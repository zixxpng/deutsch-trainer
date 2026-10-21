import type { BackupFile } from "@dt/core";
import { BackupFileSchema, CardStateSchema, LearningEventSchema, NoteSchema } from "@dt/core";

export type BackupErrorCode = "unreadable" | "not_a_backup" | "legacy_v1" | "newer_version" | "invalid";

/** Shown to the learner as is (German, du, short). Every failed restore leaves the data unchanged. */
export const BACKUP_ERROR_MESSAGES: Record<BackupErrorCode, string> = {
  unreadable: "Die Datei ist beschädigt und lässt sich nicht lesen. Es wurde nichts verändert.",
  not_a_backup: "Diese Datei ist keine Sicherung des Deutsch-Trainers. Es wurde nichts verändert.",
  legacy_v1:
    "Diese Sicherung stammt aus der alten Version des Trainers. Übernimm sie weiter unten unter „Daten aus der alten Version übernehmen“. Es wurde nichts verändert.",
  newer_version:
    "Diese Sicherung stammt aus einer neueren Version der App. Aktualisiere die App und versuch es dann noch einmal. Es wurde nichts verändert.",
  invalid: "Die Sicherung ist unvollständig oder beschädigt und kann nicht geladen werden. Es wurde nichts verändert.",
};

export class BackupError extends Error {
  readonly code: BackupErrorCode;
  /** Technical detail for bug reports (never shown as the main message). */
  readonly detail: string | undefined;

  constructor(code: BackupErrorCode, detail?: string) {
    super(BACKUP_ERROR_MESSAGES[code]);
    this.name = "BackupError";
    this.code = code;
    this.detail = detail;
  }
}

export function isBackupError(e: unknown, code?: BackupErrorCode): e is BackupError {
  return e instanceof BackupError && (code === undefined || e.code === code);
}

export const BACKUP_JSON_NAME = "backup.json";
const MEDIA_DIR = "media/";
export const mediaEntryName = (id: string) => `${MEDIA_DIR}${encodeURIComponent(id)}`;

/** The current app's text backup ({ app, v: 1, d, keys: localStorage }); WS-02's legacy importer reads it. */
export function isLegacyV1Backup(v: unknown): boolean {
  const o = v as { app?: unknown; v?: unknown; keys?: unknown } | null;
  return typeof o === "object" && o !== null && o.app === "deutsch-trainer" && o.v === 1 && typeof o.keys === "object";
}

/** Validates parsed JSON as BackupFile v2 and classifies what is wrong with anything else. */
export function validateBackup(json: unknown): BackupFile {
  const o = json as { app?: unknown; version?: unknown } | null;
  if (typeof o !== "object" || o === null || Array.isArray(o)) throw new BackupError("not_a_backup");
  if (isLegacyV1Backup(o)) throw new BackupError("legacy_v1");
  if (o.app !== "deutsch-trainer") throw new BackupError("not_a_backup");
  if (typeof o.version === "number" && o.version > 2) throw new BackupError("newer_version", `version ${o.version}`);
  const parsed = BackupFileSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new BackupError("invalid", issue ? `${issue.path.join(".")}: ${issue.message}` : undefined);
  }
  return parsed.data;
}

export function parseBackupJson(text: string): BackupFile {
  let json: unknown;
  try {
    json = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new BackupError("unreadable", (e as Error).message);
  }
  return validateBackup(json);
}

export interface ParsedBackup {
  backup: BackupFile;
  /** Media bytes by id (only from zip backups). */
  media: Map<string, Uint8Array>;
  zipped: boolean;
}

const isZip = (b: Uint8Array) => b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;

/** Reads `backup.json` or a zip with `backup.json` and `media/…`; throws BackupError for anything unusable. */
export async function readBackupFile(file: Blob): Promise<ParsedBackup> {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch (e) {
    throw new BackupError("unreadable", (e as Error).message);
  }
  if (!isZip(bytes)) {
    return { backup: parseBackupJson(new TextDecoder().decode(bytes)), media: new Map(), zipped: false };
  }

  const { unzipSync } = await import("fflate");
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes, {
      filter: (f) => f.name === BACKUP_JSON_NAME || f.name.startsWith(MEDIA_DIR),
    });
  } catch (e) {
    throw new BackupError("unreadable", (e as Error).message);
  }
  const json = entries[BACKUP_JSON_NAME];
  if (!json) throw new BackupError("not_a_backup", "zip without backup.json");
  const backup = parseBackupJson(new TextDecoder().decode(json));
  const media = new Map<string, Uint8Array>();
  for (const { id, bytes: size } of backup.mediaIndex ?? []) {
    const data = entries[mediaEntryName(id)];
    if (data && data.length === size) media.set(id, data);
  }
  return { backup, media, zipped: true };
}

/** backup.json alone, or a zip with the media next to it when there are any. */
export async function encodeBackup(backup: BackupFile, media: Map<string, Uint8Array> = new Map()): Promise<Blob> {
  const json = JSON.stringify(backup);
  if (media.size === 0) return new Blob([json], { type: "application/json" });
  const { zipSync, strToU8 } = await import("fflate");
  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = { [BACKUP_JSON_NAME]: strToU8(json) };
  // Audio and images are already compressed; storing them saves time on phones.
  for (const [id, data] of media) files[mediaEntryName(id)] = [data, { level: 0 }];
  return new Blob([zipSync(files)], { type: "application/zip" });
}

const ListeningSchema = BackupFileSchema.shape.history.shape.listening.element;

/**
 * Drops records that would make the whole file fail validation on restore (e.g. an event written by a buggy
 * feature), so one bad record never makes the learner's backup unusable. Returns how many were dropped.
 */
export function sanitizeBackup(backup: BackupFile): { backup: BackupFile; dropped: number } {
  let dropped = 0;
  const keep = <T>(items: T[], schema: { safeParse(v: unknown): { success: boolean } }) =>
    items.filter((item) => {
      const ok = schema.safeParse(item).success;
      if (!ok) dropped += 1;
      return ok;
    });
  const states: BackupFile["cards"]["states"] = {};
  for (const [id, s] of Object.entries(backup.cards.states)) {
    if (CardStateSchema.safeParse(s).success) states[id] = s;
    else dropped += 1;
  }
  const clean: BackupFile = {
    ...backup,
    events: keep(backup.events, LearningEventSchema),
    cards: { notes: keep(backup.cards.notes, NoteSchema), states },
    history: { ...backup.history, listening: keep(backup.history.listening, ListeningSchema) },
  };
  return { backup: clean, dropped };
}

const MEDIA_TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  aac: "audio/aac",
  webm: "audio/webm",
  flac: "audio/flac",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  avif: "image/avif",
};

/** Media ids keep their file extension (Anki names); the backup index doesn't carry the type. */
export function guessMediaType(id: string): string {
  const ext = id.toLowerCase().split(".").pop() ?? "";
  return MEDIA_TYPES[ext] ?? "application/octet-stream";
}
