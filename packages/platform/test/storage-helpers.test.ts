import { describe, expect, it } from "vitest";
import { KeyVault, createIdbSecureStore } from "../src/storage/keys.js";
import {
  type DirectoryHandleLike,
  type FileHandleLike,
  createMediaStore,
  idbBackend,
  opfsBackend,
} from "../src/storage/media.js";
import { estimateStorage, formatBytes, isStoragePersisted, requestPersistentStorage } from "../src/storage/persist.js";
import { openTestStore } from "./helpers.js";

/** In-memory stand-in for an OPFS directory (enough of the API for the media backend). */
function fakeOpfs(opts: { writable?: boolean } = {}) {
  const files = new Map<string, Blob>();
  const notFound = () => Object.assign(new Error("not found"), { name: "NotFoundError" });
  const dir: DirectoryHandleLike = {
    async getDirectoryHandle() {
      return dir;
    },
    async getFileHandle(name, o) {
      if (!files.has(name) && !o?.create) throw notFound();
      if (!files.has(name)) files.set(name, new Blob([]));
      const handle: FileHandleLike = { getFile: async () => files.get(name) as Blob };
      if (opts.writable !== false) {
        handle.createWritable = async () => {
          const parts: Blob[] = [];
          return {
            async write(data: Blob) {
              parts.push(data);
            },
            async close() {
              files.set(name, new Blob(parts));
            },
          };
        };
      }
      return handle;
    },
    async removeEntry(name) {
      if (!files.delete(name)) throw notFound();
    },
  };
  return { files, storage: { getDirectory: async () => dir } };
}

describe("persistent storage and quota helpers", () => {
  it("requests persistence once and reports the outcome", async () => {
    let asked = 0;
    const storage = {
      persisted: async () => asked > 0,
      persist: async () => {
        asked += 1;
        return true;
      },
    };
    expect(await requestPersistentStorage(storage)).toBe("granted");
    expect(await requestPersistentStorage(storage)).toBe("granted");
    expect(asked).toBe(1);
    expect(await requestPersistentStorage({ persist: async () => false })).toBe("denied");
    expect(await requestPersistentStorage({})).toBe("unsupported");
    expect(await requestPersistentStorage(undefined)).toBe("unsupported");
    expect(
      await requestPersistentStorage({
        persist: async () => {
          throw new Error("blocked");
        },
      }),
    ).toBe("denied");
  });

  it("reads persisted state and the quota estimate when the browser offers them", async () => {
    expect(await isStoragePersisted({ persisted: async () => true })).toBe(true);
    expect(await isStoragePersisted({})).toBeNull();
    expect(await estimateStorage({ estimate: async () => ({ usage: 25, quota: 100 }) })).toEqual({
      usage: 25,
      quota: 100,
      share: 0.25,
    });
    expect(await estimateStorage({ estimate: async () => ({}) })).toEqual({ usage: 0, quota: 0, share: 0 });
    expect(await estimateStorage(undefined)).toBeNull();
  });

  it("formats sizes in German", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1,5 KB");
    expect(formatBytes(12 * 1024 * 1024)).toBe("12 MB");
    expect(formatBytes(2.14 * 1024 ** 3)).toBe("2,1 GB");
    expect(formatBytes(Number.NaN)).toBe("0 B");
  });
});

describe("media store", () => {
  it("uses OPFS when files there are writable, IndexedDB otherwise", async () => {
    const store = await openTestStore();
    expect((await createMediaStore(store.db, { storage: fakeOpfs().storage })).backend).toBe("opfs");
    expect((await createMediaStore(store.db, { storage: fakeOpfs({ writable: false }).storage })).backend).toBe("idb");
    expect((await createMediaStore(store.db, { storage: undefined })).backend).toBe("idb");
    const blocked = {
      getDirectory: async (): Promise<DirectoryHandleLike> => {
        throw new Error("SecurityError");
      },
    };
    expect((await createMediaStore(store.db, { storage: blocked })).backend).toBe("idb");
  });

  for (const kind of ["opfs", "idb"] as const) {
    it(`${kind}: stores, lists, reads with type, removes and clears media`, async () => {
      const store = await openTestStore();
      const opfs = fakeOpfs();
      const media = await createMediaStore(store.db, { storage: kind === "opfs" ? opfs.storage : undefined });
      expect(media.backend).toBe(kind);
      await media.put("sound_tisch.mp3", new Blob(["abc"], { type: "audio/mpeg" }));
      await media.put("deck/bild 1.png", new Blob(["12345"], { type: "image/png" }));
      expect(await media.usage()).toBe(8);
      expect((await media.list()).map((m) => m.id).sort()).toEqual(["deck/bild 1.png", "sound_tisch.mp3"]);
      const blob = await media.get("sound_tisch.mp3");
      expect(blob?.type).toBe("audio/mpeg");
      expect(await blob?.text()).toBe("abc");
      expect(await media.get("missing")).toBeNull();
      await media.remove("sound_tisch.mp3");
      expect(await media.has("sound_tisch.mp3")).toBe(false);
      await media.clear();
      expect(await media.list()).toEqual([]);
      if (kind === "opfs") expect(opfs.files.size).toBe(0);
      else expect(await store.db.mediaData.count()).toBe(0);
    });
  }

  it("backends treat missing files as absent", async () => {
    const store = await openTestStore();
    const dir = await fakeOpfs().storage.getDirectory();
    for (const backend of [opfsBackend(dir), idbBackend(store.db)]) {
      expect(await backend.read("nope")).toBeNull();
      await expect(backend.remove("nope")).resolves.toBeUndefined();
    }
  });
});

describe("key vault", () => {
  it("keeps values in the secure store and only their names in the database", async () => {
    const store = await openTestStore();
    const secure = createIdbSecureStore(store.db);
    const vault = new KeyVault(secure, store.db);
    await vault.set("ai.gemini", "AIza-test-value");
    await vault.set("ai.openrouter", "sk-or-test");
    await vault.set("ai.gemini", "AIza-replaced");
    expect(await vault.refs()).toEqual(["ai.gemini", "ai.openrouter"]);
    expect(await vault.get("ai.gemini")).toBe("AIza-replaced");
    expect(JSON.stringify(await store.db.meta.toArray())).not.toContain("AIza");
    expect(await vault.exportAll()).toEqual({ "ai.gemini": "AIza-replaced", "ai.openrouter": "sk-or-test" });
    await vault.remove("ai.gemini");
    expect(await secure.get("ai.gemini")).toBeNull();
    expect(await vault.refs()).toEqual(["ai.openrouter"]);
  });

  it("imports keys without overwriting local ones unless asked", async () => {
    const store = await openTestStore();
    const vault = new KeyVault(createIdbSecureStore(store.db), store.db);
    await vault.set("ai.groq", "local");
    expect(await vault.importAll({ "ai.groq": "backup", "ai.mistral": "backup" }, { overwrite: false })).toBe(1);
    expect(await vault.get("ai.groq")).toBe("local");
    expect(await vault.importAll({ "ai.groq": "backup" }, { overwrite: true })).toBe(1);
    expect(await vault.get("ai.groq")).toBe("backup");
    await vault.removeAll();
    expect(await vault.exportAll()).toEqual({});
  });
});
