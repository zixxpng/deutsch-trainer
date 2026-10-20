// The app's one WebPlatform (IndexedDB store, backup, keys, bridge), opened lazily: `@dt/platform` and Dexie are
// loaded on the first call, so they never count against the initial bundle. See README.md in this folder.

import type { WebPlatform } from "@dt/platform";
import { buildTarget } from "../target.js";

export type { WebPlatform } from "@dt/platform";

export type PlatformSnapshot =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; platform: WebPlatform }
  | { status: "error"; error: Error };

/** Opens the platform once and lets React subscribe to the result. */
export class PlatformLoader {
  private snapshot: PlatformSnapshot = { status: "idle" };
  private pending: Promise<WebPlatform> | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly open: () => Promise<WebPlatform>) {}

  /** Starts opening (once) and resolves with the platform; rejects with the German StorageUnavailableError. */
  load(): Promise<WebPlatform> {
    if (!this.pending) {
      this.set({ status: "loading" });
      this.pending = this.open().then(
        (platform) => {
          this.set({ status: "ready", platform });
          return platform;
        },
        (e: unknown) => {
          this.set({ status: "error", error: e instanceof Error ? e : new Error(String(e)) });
          throw e;
        },
      );
      // The snapshot carries the error; callers that only render it must not see an unhandled rejection.
      this.pending.catch(() => undefined);
    }
    return this.pending;
  }

  getSnapshot = (): PlatformSnapshot => this.snapshot;

  subscribe = (onChange: () => void): (() => void) => {
    this.listeners.add(onChange);
    return () => this.listeners.delete(onChange);
  };

  private set(next: PlatformSnapshot) {
    this.snapshot = next;
    for (const l of this.listeners) l();
  }
}

async function openWebPlatform(): Promise<WebPlatform> {
  const { createWebPlatform } = await import("@dt/platform");
  return createWebPlatform({ target: buildTarget });
}

/** The app-wide loader. */
export const appPlatform = new PlatformLoader(openWebPlatform);

/** The platform outside React (event recording, route loaders): `const p = await getPlatform()`. */
export function getPlatform(): Promise<WebPlatform> {
  return appPlatform.load();
}
