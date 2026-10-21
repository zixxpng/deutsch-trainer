import type { LearnerState } from "@dt/core";
import type { Validator } from "@dt/platform";
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { PlatformLoader, type PlatformSnapshot, type WebPlatform, appPlatform } from "./platform.js";
import { onSettingsChanged, writeSetting } from "./settings.js";

const PlatformContext = createContext<PlatformLoader>(appPlatform);

/**
 * Optional: the app works without it (the default is the app-wide platform). Tests and previews wrap a subtree to
 * give it another platform, e.g. one on fake-indexeddb: `<PlatformProvider open={() => createWebPlatform(…)}>`.
 */
export function PlatformProvider({ open, children }: { open: () => Promise<WebPlatform>; children: ReactNode }) {
  const [loader] = useState(() => new PlatformLoader(open));
  return <PlatformContext.Provider value={loader}>{children}</PlatformContext.Provider>;
}

/**
 * The device platform for components. Opens it on first use (lazy chunk) and re-renders when it is ready:
 * `const p = usePlatform(); if (p.status !== "ready") return <Loading />; p.platform.store.append(…)`.
 * On "error" show `p.error.message` (German: the browser does not allow storage here).
 */
export function usePlatform(): PlatformSnapshot {
  const loader = useContext(PlatformContext);
  const snapshot = useSyncExternalStore(loader.subscribe, loader.getSnapshot, loader.getSnapshot);
  useEffect(() => {
    void loader.load().catch(() => undefined);
  }, [loader]);
  return snapshot;
}

/** The platform once it is ready, else null. */
export function usePlatformReady(): WebPlatform | null {
  const p = usePlatform();
  return p.status === "ready" ? p.platform : null;
}

export interface SettingHandle<T> {
  value: T;
  /** False until the stored value has been read. */
  loaded: boolean;
  set: (next: T) => Promise<void>;
}

/**
 * One learner setting, validated with `schema` (an invalid or missing value reads as `fallback`), kept in sync with
 * every other reader. Writes go to IndexedDB, so they are part of backups.
 */
export function useSetting<T>(key: string, schema: Validator<T>, fallback: T): SettingHandle<T> {
  const platform = usePlatformReady();
  const [state, setState] = useState<{ value: T; loaded: boolean }>({ value: fallback, loaded: false });
  // fallback and schema are usually module constants; keep the first ones so effects don't loop on inline objects.
  const [initial] = useState(() => ({ fallback, schema }));

  useEffect(() => {
    if (!platform) return;
    let alive = true;
    const read = () =>
      platform.store.settings.get(key, initial.schema).then((v) => {
        if (alive) setState({ value: v ?? initial.fallback, loaded: true });
      });
    void read();
    const off = onSettingsChanged((changed) => {
      if (changed === null || changed === key) void read();
    });
    return () => {
      alive = false;
      off();
    };
  }, [platform, key, initial]);

  const set = useCallback(
    async (next: T) => {
      setState({ value: next, loaded: true });
      if (platform) await writeSetting(platform, key, next);
    },
    [platform, key],
  );

  return { ...state, set };
}

/** The derived learner state, updated after every append, restore or delete. null while loading. */
export function useLearnerState(): LearnerState | null {
  const platform = usePlatformReady();
  const [state, setState] = useState<LearnerState | null>(null);
  useEffect(() => {
    if (!platform) return;
    let alive = true;
    void platform.store.state().then((s) => alive && setState(s));
    const off = platform.store.subscribe((s) => setState(s));
    return () => {
      alive = false;
      off();
    };
  }, [platform]);
  return state;
}
