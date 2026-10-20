import type {
  BackupFile,
  BackupService,
  BuildTarget,
  CardState,
  LearningEvent,
  ListeningFeedback,
  Note,
} from "@dt/core";
import { createUuid } from "@dt/core";
import type { IndexableType, Table } from "dexie";
import type { TrainerDB } from "../storage/db.js";
import type { DexieProgressStore } from "../storage/dexie-store.js";
import type { KeyVault } from "../storage/keys.js";
import type { MediaStore } from "../storage/media.js";
import { fromCardStateRow, toCardStateRow } from "../storage/repositories.js";
import { encodeBackup, guessMediaType, readBackupFile, sanitizeBackup } from "./format.js";
import { cardStatesToTake } from "./merge.js";

const LAST_BACKUP_KEY = "backup.lastAt";
const DEVICE_KEY = "device.id";

export interface RestoreResult {
  events: number;
  cards: number;
  /** Media files written to this device. */
  media: number;
  /** Media listed in the backup but missing or damaged in the file (the rest of the restore still happened). */
  mediaMissing: number;
  /** AI keys restored (only when the backup was made with "mit KI-Schlüsseln"). */
  keys: number;
}

export interface CreateReport {
  /** Records left out because they no longer validate (see sanitizeBackup). */
  dropped: number;
  zipped: boolean;
}

export interface DexieBackupServiceOptions {
  store: DexieProgressStore;
  vault: KeyVault;
  media: MediaStore;
  target: BuildTarget;
  now?: () => number;
}

const cardCount = (b: BackupFile) => {
  const ids = new Set(Object.keys(b.cards.states));
  for (const n of b.cards.notes) for (const t of n.templates) ids.add(`${n.id}:${t}`);
  return ids.size;
};

/** BackupService over the Dexie store: BackupFile v2 as backup.json, or a zip when media are included. */
export class DexieBackupService implements BackupService {
  private readonly db: TrainerDB;
  private readonly store: DexieProgressStore;
  private readonly vault: KeyVault;
  private readonly media: MediaStore;
  private readonly target: BuildTarget;
  private readonly now: () => number;
  /** What the last create() left out or produced; for the Profil screen. */
  lastCreate: CreateReport | null = null;

  constructor(opts: DexieBackupServiceOptions) {
    this.store = opts.store;
    this.db = opts.store.db;
    this.vault = opts.vault;
    this.media = opts.media;
    this.target = opts.target;
    this.now = opts.now ?? Date.now;
  }

  /** A random id per installation, so backups say which device they came from without naming it. */
  private async deviceLabel(): Promise<string> {
    let id = (await this.db.meta.get(DEVICE_KEY))?.value;
    if (typeof id !== "string") {
      id = createUuid();
      await this.db.meta.put({ key: DEVICE_KEY, value: id });
    }
    return `${this.target}-${(id as string).slice(-8)}`;
  }

  async create(opts: { includeKeys: boolean; includeMedia: boolean }): Promise<Blob> {
    const { db } = this;
    const tables = [db.events, db.notes, db.cardStates, db.settings, db.listening, db.articlesRead, db.scenarios];
    const data = await db.transaction("r", tables, async () => ({
      events: await db.events.orderBy("[ts+id]").toArray(),
      notes: await db.notes.toArray(),
      states: await db.cardStates.toArray(),
      settings: await db.settings.toArray(),
      listening: await db.listening.toArray(),
      articles: await db.articlesRead.toArray(),
      scenarios: await db.scenarios.toArray(),
    }));

    const states: Record<string, CardState> = {};
    for (const row of data.states) states[row.id] = fromCardStateRow(row);
    const settings: Record<string, unknown> = {};
    for (const row of data.settings) settings[row.key] = row.value;
    const scenarios: Record<string, unknown> = {};
    for (const row of data.scenarios) scenarios[row.id] = row.value;

    const draft: BackupFile = {
      app: "deutsch-trainer",
      version: 2,
      createdAt: new Date(this.now()).toISOString(),
      device: await this.deviceLabel(),
      events: data.events,
      cards: { notes: data.notes, states },
      settings,
      history: { listening: data.listening, articlesRead: data.articles.map((a) => a.id), scenarios },
    };
    // Keys only when the learner ticked "mit KI-Schlüsseln"; never otherwise.
    if (opts.includeKeys) draft.keys = await this.vault.exportAll();

    const media = new Map<string, Uint8Array>();
    if (opts.includeMedia) {
      const index: { id: string; bytes: number }[] = [];
      for (const row of await this.media.list()) {
        const blob = await this.media.get(row.id);
        if (!blob) continue;
        media.set(row.id, new Uint8Array(await blob.arrayBuffer()));
        index.push({ id: row.id, bytes: blob.size });
      }
      if (index.length > 0) draft.mediaIndex = index;
    }

    const { backup, dropped } = sanitizeBackup(draft);
    const blob = await encodeBackup(backup, media);
    await db.meta.put({ key: LAST_BACKUP_KEY, value: this.now() });
    this.lastCreate = { dropped, zipped: media.size > 0 };
    return blob;
  }

  async restore(file: File, mode: "replace" | "merge"): Promise<RestoreResult> {
    // Read and validate everything first: a bad file throws a BackupError and changes nothing.
    const { backup, media } = await readBackupFile(file);
    const { db } = this;
    const tables = [
      db.events,
      db.notes,
      db.cardStates,
      db.settings,
      db.listening,
      db.articlesRead,
      db.scenarios,
      db.meta,
    ];

    await db.transaction("rw", tables, async () => {
      if (mode === "replace") {
        for (const t of tables) if (t !== db.meta) await t.clear();
      }
      await addMissing(db.events, backup.events, (e: LearningEvent) => e.id);
      await addMissing(db.notes, backup.cards.notes, (n: Note) => n.id);
      await addMissing(
        db.settings,
        Object.entries(backup.settings).map(([key, value]) => ({ key, value })),
        (s) => s.key,
      );
      await addMissing(db.listening, backup.history.listening, (l: ListeningFeedback): [string, string] => [
        l.videoId,
        l.date,
      ]);
      await db.articlesRead.bulkPut(backup.history.articlesRead.map((id) => ({ id })));
      await addMissing(
        db.scenarios,
        Object.entries(backup.history.scenarios).map(([id, value]) => ({ id, value })),
        (s) => s.id,
      );

      const incoming = backup.cards.states;
      const ids = Object.keys(incoming);
      const localRows = await db.cardStates.bulkGet(ids);
      const local: Record<string, CardState | undefined> = {};
      ids.forEach((id, i) => {
        const row = localRows[i];
        local[id] = row ? fromCardStateRow(row) : undefined;
      });
      const take = cardStatesToTake(local, incoming);
      await db.cardStates.bulkPut(take.map((id) => toCardStateRow(id, incoming[id] as CardState)));
    });

    // Events from another device usually land between local ones: rebuild the derived state once.
    await this.store.rebuildState();
    await this.store.notify();

    const keys = backup.keys ? await this.vault.importAll(backup.keys, { overwrite: mode === "replace" }) : 0;

    let written = 0;
    const listed = backup.mediaIndex ?? [];
    if (media.size > 0) {
      // A backup without media leaves this device's media alone, even when replacing.
      if (mode === "replace") await this.media.clear();
      for (const [id, bytes] of media) {
        if (mode === "merge" && (await this.media.has(id))) continue;
        await this.media.put(id, new Blob([bytes as Uint8Array<ArrayBuffer>], { type: guessMediaType(id) }));
        written += 1;
      }
    }

    return {
      events: backup.events.length,
      cards: cardCount(backup),
      media: written,
      mediaMissing: listed.length - media.size,
      keys,
    };
  }

  async lastBackupAt(): Promise<number | null> {
    const v = (await this.db.meta.get(LAST_BACKUP_KEY))?.value;
    return typeof v === "number" ? v : null;
  }
}

/** Adds the rows whose key is not in the table yet (existing rows stay as they are). */
async function addMissing<T, K extends IndexableType>(
  table: Table<T, K>,
  rows: T[],
  key: (row: T) => K,
): Promise<void> {
  if (rows.length === 0) return;
  const unique = new Map<string, T>();
  for (const r of rows) unique.set(JSON.stringify(key(r)), r);
  const list = [...unique.values()];
  const found = await table.bulkGet(list.map(key));
  const missing = list.filter((_, i) => found[i] === undefined);
  if (missing.length > 0) await table.bulkAdd(missing);
}
