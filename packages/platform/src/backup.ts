import type { BackupFile, BackupService, LearningEvent, ProgressStore } from "@dt/core";
import { BackupFileSchema } from "@dt/core";

export class MemoryBackupService implements BackupService {
  private store: ProgressStore;
  private lastBackup: number | null = null;

  constructor(store: ProgressStore) {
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

  async restore(file: File, _mode: "replace" | "merge"): Promise<{ events: number; cards: number }> {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const valid = BackupFileSchema.parse(parsed);

    await this.store.append(valid.events as LearningEvent[]);
    return {
      events: valid.events.length,
      cards: valid.cards.notes.length,
    };
  }

  async lastBackupAt(): Promise<number | null> {
    return this.lastBackup;
  }
}
