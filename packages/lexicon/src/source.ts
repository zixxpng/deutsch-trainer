// Where shards come from. The web build serves them as static files next to the app (same origin, no CORS);
// the apps can bundle them or fetch them through the platform bridge. The client validates whatever comes back.

import { shardPath } from "./format.js";

export interface LexiconSource {
  /** The parsed `index.json` (validated by the client). */
  index(): Promise<unknown>;
  /** The parsed `shards/<key>.json` (validated by the client). */
  shard(key: string): Promise<unknown>;
}

/** Minimal fetch shape; `globalThis.fetch` and `NativeBridge.fetch` from `@dt/platform` both fit. */
export type FetchLike = (url: string) => Promise<{ status: number; json(): Promise<unknown> }>;

/** Static files under `baseUrl` ("/lexicon/" → "/lexicon/index.json", "/lexicon/shards/ti.json"). */
export function httpSource(baseUrl: string, fetchFn: FetchLike = (url) => globalThis.fetch(url)): LexiconSource {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const get = async (path: string) => {
    const res = await fetchFn(`${base}${path}`);
    if (res.status < 200 || res.status >= 300) throw new Error(`lexicon: ${path} returned ${res.status}`);
    return res.json();
  };
  return { index: () => get("index.json"), shard: (key) => get(shardPath(key)) };
}

/** In-memory source, for tests and for data bundled into an app build. */
export function staticSource(files: { index: unknown; shards: Record<string, unknown> }): LexiconSource {
  return {
    index: async () => files.index,
    shard: async (key) => {
      const s = files.shards[key];
      if (s === undefined) throw new Error(`lexicon: no shard ${key}`);
      return s;
    },
  };
}
