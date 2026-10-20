import type { NativeBridge } from "@dt/core";
import type { TrainerDB } from "./db.js";

export type SecureStore = NativeBridge["secureStore"];

/**
 * Secure store of the web build: IndexedDB of this origin. Anyone using this browser profile can read it; the setup
 * screen says so. The apps use the operating system's key store instead (WS-09b).
 */
export function createIdbSecureStore(db: TrainerDB): SecureStore {
  return {
    async get(key) {
      return (await db.secrets.get(key))?.value ?? null;
    },
    async set(key, value) {
      await db.secrets.put({ key, value });
    },
    async remove(key) {
      await db.secrets.delete(key);
    },
  };
}

const INDEX_KEY = "keys.index";

/**
 * The learner's AI keys. Values live only in the secure store; the vault keeps the list of key names (never values)
 * in the database, because secure stores can't be listed. Nothing here logs or returns a key except `get` and
 * `exportAll` (backups with "mit KI-Schlüsseln" ticked).
 */
export class KeyVault {
  constructor(
    private readonly secure: SecureStore,
    private readonly db: TrainerDB,
  ) {}

  async refs(): Promise<string[]> {
    const row = await this.db.meta.get(INDEX_KEY);
    return Array.isArray(row?.value) ? (row.value as unknown[]).filter((v): v is string => typeof v === "string") : [];
  }

  private async setRefs(refs: string[]): Promise<void> {
    await this.db.meta.put({ key: INDEX_KEY, value: [...new Set(refs)].sort() });
  }

  async get(ref: string): Promise<string | null> {
    return this.secure.get(ref);
  }

  async set(ref: string, value: string): Promise<void> {
    await this.secure.set(ref, value);
    await this.setRefs([...(await this.refs()), ref]);
  }

  /** "Schlüssel entfernen": deletes the key immediately. */
  async remove(ref: string): Promise<void> {
    await this.secure.remove(ref);
    await this.setRefs((await this.refs()).filter((r) => r !== ref));
  }

  async removeAll(): Promise<void> {
    for (const ref of await this.refs()) await this.secure.remove(ref);
    await this.setRefs([]);
  }

  /** Only for backups the learner explicitly asked to include keys in. */
  async exportAll(): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    for (const ref of await this.refs()) {
      const value = await this.secure.get(ref);
      if (value !== null) out[ref] = value;
    }
    return out;
  }

  /** Restores keys from a backup; with overwrite false, keys already on this device stay. Returns how many changed. */
  async importAll(keys: Record<string, string>, opts: { overwrite: boolean }): Promise<number> {
    let changed = 0;
    for (const [ref, value] of Object.entries(keys)) {
      if (!opts.overwrite && (await this.secure.get(ref)) !== null) continue;
      await this.set(ref, value);
      changed += 1;
    }
    return changed;
  }
}
