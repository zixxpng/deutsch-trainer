import type { MediaRow, TrainerDB } from "./db.js";

/** Where media bytes live. The index (id, type, size) is always in IndexedDB. */
export interface BlobBackend {
  readonly kind: "opfs" | "idb";
  write(id: string, data: Blob): Promise<void>;
  read(id: string): Promise<Blob | null>;
  remove(id: string): Promise<void>;
}

/** Minimal shapes of the Origin Private File System API, so tests can pass a fake. */
export interface FileHandleLike {
  getFile(): Promise<Blob>;
  createWritable?: () => Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>;
}
export interface DirectoryHandleLike {
  getDirectoryHandle(name: string, opts?: { create?: boolean }): Promise<DirectoryHandleLike>;
  getFileHandle(name: string, opts?: { create?: boolean }): Promise<FileHandleLike>;
  removeEntry(name: string): Promise<void>;
}
export interface OpfsStorageLike {
  getDirectory?: () => Promise<DirectoryHandleLike>;
}

/** OPFS file names can't contain "/" and must not be "." or "..": encode and prefix. */
const fileName = (id: string) => `m-${encodeURIComponent(id)}`;

const isNotFound = (e: unknown) => (e as { name?: string } | null)?.name === "NotFoundError";

export function opfsBackend(dir: DirectoryHandleLike): BlobBackend {
  return {
    kind: "opfs",
    async write(id, data) {
      const handle = await dir.getFileHandle(fileName(id), { create: true });
      if (!handle.createWritable) throw new Error("OPFS writable streams are not supported");
      const w = await handle.createWritable();
      await w.write(data);
      await w.close();
    },
    async read(id) {
      try {
        return await (await dir.getFileHandle(fileName(id))).getFile();
      } catch (e) {
        if (isNotFound(e)) return null;
        throw e;
      }
    },
    async remove(id) {
      try {
        await dir.removeEntry(fileName(id));
      } catch (e) {
        if (!isNotFound(e)) throw e;
      }
    },
  };
}

/** Fallback for browsers without writable OPFS files: bytes as ArrayBuffers in IndexedDB. */
export function idbBackend(db: TrainerDB): BlobBackend {
  return {
    kind: "idb",
    async write(id, data) {
      await db.mediaData.put({ id, data: await data.arrayBuffer() });
    },
    async read(id) {
      const row = await db.mediaData.get(id);
      return row ? new Blob([row.data]) : null;
    },
    async remove(id) {
      await db.mediaData.delete(id);
    },
  };
}

/** Media of imported decks and audio packs (Anki audio and images). Never leaves the device except in backups. */
export class MediaStore {
  constructor(
    private readonly db: TrainerDB,
    private readonly blobs: BlobBackend,
    private readonly now: () => number = Date.now,
  ) {}

  get backend(): BlobBackend["kind"] {
    return this.blobs.kind;
  }

  async put(id: string, data: Blob): Promise<void> {
    await this.blobs.write(id, data);
    await this.db.media.put({ id, type: data.type, bytes: data.size, storedAt: this.now() });
  }

  async get(id: string): Promise<Blob | null> {
    const row = await this.db.media.get(id);
    if (!row) return null;
    const raw = await this.blobs.read(id);
    return raw ? new Blob([raw], { type: row.type }) : null;
  }

  async has(id: string): Promise<boolean> {
    return (await this.db.media.get(id)) !== undefined;
  }

  async remove(id: string): Promise<void> {
    await this.blobs.remove(id);
    await this.db.media.delete(id);
  }

  async list(): Promise<MediaRow[]> {
    return this.db.media.toArray();
  }

  /** Bytes used by media, from the index. */
  async usage(): Promise<number> {
    let total = 0;
    await this.db.media.each((row) => {
      total += row.bytes;
    });
    return total;
  }

  async clear(): Promise<void> {
    for (const row of await this.db.media.toArray()) await this.blobs.remove(row.id);
    await this.db.media.clear();
  }
}

function defaultOpfs(): OpfsStorageLike | undefined {
  return typeof navigator === "undefined" ? undefined : (navigator.storage as OpfsStorageLike | undefined);
}

/**
 * Uses the Origin Private File System when the browser can write files there, IndexedDB otherwise
 * (older Safari has OPFS without writable streams on the main thread).
 */
export async function createMediaStore(
  db: TrainerDB,
  opts: { storage?: OpfsStorageLike | undefined; now?: () => number } = {},
): Promise<MediaStore> {
  const storage = "storage" in opts ? opts.storage : defaultOpfs();
  let backend: BlobBackend = idbBackend(db);
  try {
    if (storage?.getDirectory) {
      const root = await storage.getDirectory();
      const dir = await root.getDirectoryHandle("media", { create: true });
      const probe = await dir.getFileHandle(".probe", { create: true });
      const writable = typeof probe.createWritable === "function";
      await dir.removeEntry(".probe");
      if (writable) backend = opfsBackend(dir);
    }
  } catch {
    // OPFS blocked (private mode, file:// pages): stay on IndexedDB.
  }
  return new MediaStore(db, backend, opts.now);
}
