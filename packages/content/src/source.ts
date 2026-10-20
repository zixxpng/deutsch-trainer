// Runtime access to compiled content. Two interchangeable sources:
// - fetch: the web app and the native apps load `content/manifest.json` and hashed chunk files next to the app;
// - inline: the single-file build embeds the whole bundle in its JavaScript (fetch does not work from file://).
// No I/O of its own: the app passes the function that reads a URL (fetch or the platform bridge).

import {
  type ChunkData,
  type ChunkId,
  type ContentBundle,
  type ContentManifest,
  ContentManifestSchema,
  chunkSchema,
} from "./chunks.js";

export interface ContentSource {
  manifest(): Promise<ContentManifest>;
  load<I extends ChunkId>(chunkId: I): Promise<ChunkData<I>>;
}

export interface ContentSourceOptions {
  /** Validate every chunk against its schema (tests, development). Off by default: the compiler validated it. */
  validate?: boolean;
}

function checked<I extends ChunkId>(chunkId: I, data: unknown, options: ContentSourceOptions): ChunkData<I> {
  if (!options.validate) return data as ChunkData<I>;
  return chunkSchema(chunkId).parse(data) as ChunkData<I>;
}

function parseManifest(value: unknown): ContentManifest {
  const result = ContentManifestSchema.safeParse(value);
  if (!result.success)
    throw new Error(`content manifest is invalid or has an unsupported format: ${result.error.message}`);
  return result.data;
}

/**
 * Loads content over HTTP(S) relative to `baseUrl` (e.g. `${import.meta.env.BASE_URL}content/`).
 * `readText` returns the body of a same-origin URL; pass `(url) => fetch(url).then((r) => r.text())` or the bridge.
 */
export function createFetchContentSource(
  baseUrl: string,
  readText: (url: string) => Promise<string>,
  options: ContentSourceOptions = {},
): ContentSource {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  let manifest: Promise<ContentManifest> | null = null;
  const cache = new Map<string, Promise<unknown>>();
  const getManifest = (): Promise<ContentManifest> => {
    if (!manifest) {
      const pending = readText(`${base}manifest.json`).then((text) => parseManifest(JSON.parse(text)));
      // A failed load (offline, server error) is not cached: the next call retries.
      pending.catch(() => {
        if (manifest === pending) manifest = null;
      });
      manifest = pending;
    }
    return manifest;
  };
  return {
    manifest: getManifest,
    load<I extends ChunkId>(chunkId: I): Promise<ChunkData<I>> {
      let pending = cache.get(chunkId);
      if (!pending) {
        pending = getManifest().then(async (m) => {
          const entry = m.chunks[chunkId];
          if (!entry) throw new Error(`content chunk "${chunkId}" does not exist`);
          return checked(chunkId, JSON.parse(await readText(`${base}${entry.file}`)), options);
        });
        pending.catch(() => cache.delete(chunkId));
        cache.set(chunkId, pending);
      }
      return pending as Promise<ChunkData<I>>;
    },
  };
}

/** Serves a bundle that is already in memory, or loads it once (e.g. `() => import("@dt/content/bundle")`). */
export function createInlineContentSource(
  bundle: ContentBundle | (() => Promise<ContentBundle | { default: ContentBundle }>),
  options: ContentSourceOptions = {},
): ContentSource {
  let loaded: Promise<ContentBundle> | null = null;
  const get = (): Promise<ContentBundle> => {
    loaded ??=
      typeof bundle === "function" ? bundle().then((b) => ("default" in b ? b.default : b)) : Promise.resolve(bundle);
    return loaded;
  };
  return {
    manifest: async () => parseManifest((await get()).manifest),
    async load<I extends ChunkId>(chunkId: I): Promise<ChunkData<I>> {
      const b = await get();
      if (!(chunkId in b.chunks)) throw new Error(`content chunk "${chunkId}" does not exist`);
      return checked(chunkId, b.chunks[chunkId], options);
    },
  };
}
