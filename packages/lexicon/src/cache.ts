// Shard cache on the device. Shards are stored as validated JSON text keyed by data version, so a new lexicon
// version never mixes with an old one, and reading back is a string copy plus JSON.parse (no re-validation).

import type { LexiconIndex } from "./format.js";

export interface ShardCache {
  getIndex(): Promise<LexiconIndex | undefined>;
  putIndex(index: LexiconIndex): Promise<void>;
  /** Shard JSON text for a data version, or undefined. */
  get(version: string, key: string): Promise<string | undefined>;
  put(version: string, key: string, json: string): Promise<void>;
  /** Keys cached for a data version. */
  keys(version: string): Promise<string[]>;
  /** Delete shards of every other data version. */
  prune(keepVersion: string): Promise<void>;
}

export function memoryCache(): ShardCache {
  let index: LexiconIndex | undefined;
  const shards = new Map<string, string>();
  return {
    getIndex: async () => index,
    putIndex: async (i) => {
      index = i;
    },
    get: async (version, key) => shards.get(`${version}/${key}`),
    put: async (version, key, json) => {
      shards.set(`${version}/${key}`, json);
    },
    keys: async (version) =>
      [...shards.keys()].filter((k) => k.startsWith(`${version}/`)).map((k) => k.slice(version.length + 1)),
    prune: async (keep) => {
      for (const k of [...shards.keys()]) if (!k.startsWith(`${keep}/`)) shards.delete(k);
    },
  };
}

const META = "meta";
const SHARDS = "shards";

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/**
 * IndexedDB cache ("dt-lexicon" database). `factory` defaults to the global `indexedDB`; tests pass
 * fake-indexeddb. Data stays on the device like everything else in the app.
 */
export function indexedDbCache(options: { name?: string; factory?: IDBFactory } = {}): ShardCache {
  const factory = options.factory ?? globalThis.indexedDB;
  const name = options.name ?? "dt-lexicon";
  let db: Promise<IDBDatabase> | undefined;
  const open = () => {
    db ??= new Promise((resolve, reject) => {
      const req = factory.open(name, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(META);
        req.result.createObjectStore(SHARDS);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return db;
  };
  const store = async (s: string, mode: IDBTransactionMode) => (await open()).transaction(s, mode).objectStore(s);

  return {
    async getIndex() {
      return (await request((await store(META, "readonly")).get("index"))) as LexiconIndex | undefined;
    },
    async putIndex(index) {
      const s = await store(META, "readwrite");
      s.put(index, "index");
      await done(s.transaction);
    },
    async get(version, key) {
      const v = await request((await store(SHARDS, "readonly")).get(`${version}/${key}`));
      return typeof v === "string" ? v : undefined;
    },
    async put(version, key, json) {
      const s = await store(SHARDS, "readwrite");
      s.put(json, `${version}/${key}`);
      await done(s.transaction);
    },
    async keys(version) {
      const range = IDBKeyRange.bound(`${version}/`, `${version}/￿`);
      const all = await request((await store(SHARDS, "readonly")).getAllKeys(range));
      return all.map((k) => String(k).slice(version.length + 1));
    },
    async prune(keep) {
      const s = await store(SHARDS, "readwrite");
      const all = await request(s.getAllKeys());
      for (const k of all) if (!String(k).startsWith(`${keep}/`)) s.delete(k);
      await done(s.transaction);
    },
  };
}
