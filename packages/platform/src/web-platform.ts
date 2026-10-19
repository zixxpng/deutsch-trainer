import type { BuildTarget } from "@dt/core";
import { DexieBackupService } from "./backup/dexie-backup.js";
import { type WebNativeBridge, createWebNativeBridge } from "./bridge.js";
import type { StateReducer } from "./derive.js";
import { DB_NAME, type TrainerDBOptions } from "./storage/db.js";
import { DexieProgressStore } from "./storage/dexie-store.js";
import { KeyVault, createIdbSecureStore } from "./storage/keys.js";
import { type MediaStore, type OpfsStorageLike, createMediaStore } from "./storage/media.js";
import {
  type PersistResult,
  type StorageEstimate,
  type StorageManagerLike,
  estimateStorage,
  isStoragePersisted,
  requestPersistentStorage,
} from "./storage/persist.js";

/** Everything the web and single-file builds need from the device, wired together. */
export interface WebPlatform {
  target: BuildTarget;
  bridge: WebNativeBridge;
  store: DexieProgressStore;
  backup: DexieBackupService;
  media: MediaStore;
  keys: KeyVault;
  storage: {
    requestPersist(): Promise<PersistResult>;
    isPersisted(): Promise<boolean | null>;
    estimate(): Promise<StorageEstimate | null>;
  };
  /** "Alle Daten löschen": progress, cards, settings, history, media, keys and caches on this device. */
  deleteAllData(): Promise<void>;
  close(): void;
}

export interface WebPlatformOptions extends TrainerDBOptions {
  target?: BuildTarget;
  dbName?: string;
  reducer?: StateReducer;
  /** navigator.storage (persistence, quota, OPFS); injectable for tests. */
  storage?: (StorageManagerLike & OpfsStorageLike) | undefined;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export class StorageUnavailableError extends Error {
  constructor(cause: unknown) {
    super(
      "Dein Browser erlaubt hier keine Speicherung. Öffne die App in einem normalen Fenster, damit dein Fortschritt erhalten bleibt.",
    );
    this.name = "StorageUnavailableError";
    this.cause = cause;
  }
}

function defaultStorage(): (StorageManagerLike & OpfsStorageLike) | undefined {
  return typeof navigator === "undefined" ? undefined : (navigator.storage as StorageManagerLike & OpfsStorageLike);
}

/**
 * Opens the learner's database and builds the web platform. The app calls this once at start (WS-01/WS-10 wire it
 * into main.tsx). Rejects with StorageUnavailableError when IndexedDB can't be opened.
 */
export async function createWebPlatform(opts: WebPlatformOptions = {}): Promise<WebPlatform> {
  const target = opts.target ?? "web";
  const storage = "storage" in opts ? opts.storage : defaultStorage();
  const now = opts.now ?? Date.now;

  let store: DexieProgressStore;
  try {
    const dbOpts: TrainerDBOptions & { reducer?: StateReducer; now: () => number } = { now };
    if (opts.indexedDB) dbOpts.indexedDB = opts.indexedDB;
    if (opts.IDBKeyRange) dbOpts.IDBKeyRange = opts.IDBKeyRange;
    if (opts.schema) dbOpts.schema = opts.schema;
    if (opts.reducer) dbOpts.reducer = opts.reducer;
    store = await DexieProgressStore.open(opts.dbName ?? DB_NAME, dbOpts);
  } catch (e) {
    throw new StorageUnavailableError(e);
  }

  const secureStore = createIdbSecureStore(store.db);
  const bridge = createWebNativeBridge(target, { secureStore, fetchImpl: opts.fetchImpl });
  const keys = new KeyVault(secureStore, store.db);
  const media = await createMediaStore(store.db, { storage, now });
  const backup = new DexieBackupService({ store, vault: keys, media, target, now });

  return {
    target,
    bridge,
    store,
    backup,
    media,
    keys,
    storage: {
      requestPersist: () => requestPersistentStorage(storage),
      isPersisted: () => isStoragePersisted(storage),
      estimate: () => estimateStorage(storage),
    },
    async deleteAllData() {
      await media.clear();
      await keys.removeAll();
      await store.cache.clear();
      await store.db.meta.clear();
      await store.clearLearnerData();
    },
    close() {
      store.close();
    },
  };
}
