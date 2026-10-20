import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { DexieProgressStore, type DexieProgressStoreOptions } from "../src/storage/dexie-store.js";
import { type WebPlatformOptions, createWebPlatform } from "../src/web-platform.js";

let n = 0;
const nextName = () => {
  n += 1;
  return `test-${n}`;
};

/** A fresh, isolated fake IndexedDB per call (no state shared between tests). */
export function fakeIdb() {
  return { indexedDB: new IDBFactory(), IDBKeyRange };
}

/** Opens a DexieProgressStore on its own fake IndexedDB. */
export async function openTestStore(opts: DexieProgressStoreOptions = {}, idb = fakeIdb(), name = nextName()) {
  return DexieProgressStore.open(name, { ...idb, ...opts });
}

/** A web platform on its own fake IndexedDB, without navigator.storage (media fall back to IndexedDB). */
export async function openTestPlatform(opts: WebPlatformOptions = {}) {
  return createWebPlatform({ ...fakeIdb(), storage: undefined, dbName: nextName(), ...opts });
}

export const asFile = async (blob: Blob, name = "backup.json") => new File([await blob.arrayBuffer()], name);
