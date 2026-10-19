import type { BackupFile, BackupService } from "@dt/core";
import { BackupFileSchema } from "@dt/core";
import type { MemoryProgressStore } from "./store.js";

/** In-memory BackupService over a MemoryProgressStore; WS-09 adds cards, settings, keys and media. */
export class MemoryBackupService implements BackupService {
  private store: MemoryProgressStore;
  private lastBackup: number | null = null;

  constructor(store: MemoryProgressStore) {
    this.store = store;
  }

  async create(opts: {
    includeKeys: boolean;
    includeMedia: boolean;
  }): Promise<Blob> {
    const events = await this.store.query({});
    const backup: BackupFile = {
      app: "deutsch-trainer",
      version: 2,
      createdAt: new Date().toISOString(),
      device: "browser",
      events,
      cards: { notes: [], states: {} },
      settings: {},
      history: { listening: [], articlesRead: [], scenarios: {} },
    };
    if (opts.includeKeys) {
      backup.keys = {};
    }
    this.lastBackup = Date.now();
    return new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
  }

  async restore(file: File, mode: "replace" | "merge"): Promise<{ events: number; cards: number }> {
    // Validate everything before touching the store, so a bad file changes nothing.
    const valid = BackupFileSchema.parse(JSON.parse(await file.text()));

    if (mode === "replace") {
      await this.store.clear();
    }
    await this.store.append(valid.events);
    return {
      events: valid.events.length,
      cards: valid.cards.notes.length,
    };
  }

  async lastBackupAt(): Promise<number | null> {
    return this.lastBackup;
  }
}
