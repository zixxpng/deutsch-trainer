/// <reference types="vite/client" />

// Course content for Üben, Kurs, Grammatik and Heute (WS-02): the compiled chunks of @dt/content.
// The web app fetches the hashed chunk files next to the app (the service worker precaches them); the single file
// cannot fetch from file:// and embeds the whole bundle instead (see packages/content/README.md).

import { type ContentSource, createFetchContentSource, createInlineContentSource } from "@dt/content/source";

/** Set per build by vite.config.ts and vite.singlefile.config.ts (see src/target.ts). */
declare const __BUILD_TARGET__: string | undefined;

let source: ContentSource | null = null;

export function contentSource(): ContentSource {
  if (source) return source;
  source =
    typeof __BUILD_TARGET__ !== "undefined" && __BUILD_TARGET__ === "single-file"
      ? createInlineContentSource(() => import("@dt/content/bundle"))
      : createFetchContentSource(`${import.meta.env.BASE_URL}content/`, async (url) => {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`content ${url}: ${res.status}`);
          return res.text();
        });
  return source;
}
