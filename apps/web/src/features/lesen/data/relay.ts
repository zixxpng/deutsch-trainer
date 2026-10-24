// Deutsch-Lesen.com sends no CORS headers, so a browser cannot read it directly. When the app runs on the local Vite
// server (`pnpm dev` or `vite preview`), that server forwards it (vite.config.ts); on a static host the path does not
// exist, and Lesen leaves the source out.

import { DEUTSCH_LESEN_ORIGIN } from "@dt/daily";
import type { LesenStore } from "./store.js";

type Bridge = LesenStore["bridge"];

const RELAY = `${import.meta.env.BASE_URL}_sources/deutsch-lesen`;

/** True when the local server forwards the site: its robots.txt comes back, not the app's own page. */
async function relayAvailable(bridge: Bridge): Promise<boolean> {
  try {
    const res = await bridge.fetch(`${RELAY}/robots.txt`, { timeoutMs: 5_000 });
    return res.status === 200 && /user-agent/i.test(await res.text());
  } catch {
    return false;
  }
}

let relay: Promise<boolean> | undefined;

/** The bridge, reading Deutsch-Lesen.com through the local server where the platform cannot read it itself. */
export async function withLocalRelay(bridge: Bridge): Promise<Bridge> {
  if (bridge.canFetchCrossOrigin(DEUTSCH_LESEN_ORIGIN)) return bridge;
  relay ??= relayAvailable(bridge);
  if (!(await relay)) return bridge;
  const local = (url: string) =>
    url.startsWith(`${DEUTSCH_LESEN_ORIGIN}/`) ? RELAY + url.slice(DEUTSCH_LESEN_ORIGIN.length) : url;
  return {
    canFetchCrossOrigin: (url) => url.startsWith(DEUTSCH_LESEN_ORIGIN) || bridge.canFetchCrossOrigin(url),
    fetch: (url, init) => bridge.fetch(local(url), init),
  };
}
