import { COMFORT_SETTINGS_KEY, COMFORT_STORAGE_KEY, type ComfortPrefs, DEFAULT_COMFORT, prepaintScript } from "@dt/ui";
import { describe, expect, it, vi } from "vitest";
import { PREPAINT_PLACEHOLDER, injectPrepaint } from "../prepaint.js";
import { type ComfortSettingsRepo, type StorageLike, createComfortStore } from "../src/app/comfort.js";

class FakeRoot {
  attrs = new Map<string, string>();
  setAttribute(name: string, value: string) {
    this.attrs.set(name, value);
  }
  removeAttribute(name: string) {
    this.attrs.delete(name);
  }
}

class FakeStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

class FakeRepo implements ComfortSettingsRepo {
  rows = new Map<string, unknown>();
  gate: Promise<void> = Promise.resolve();
  async get(key: string, schema: { safeParse(v: unknown): { success: boolean; data?: ComfortPrefs } }) {
    await this.gate;
    if (!this.rows.has(key)) return undefined;
    const r = schema.safeParse(this.rows.get(key));
    return r.success ? r.data : undefined;
  }
  async set(key: string, value: unknown) {
    this.rows.set(key, value);
  }
  async remove(key: string) {
    this.rows.delete(key);
  }
}

const dark: ComfortPrefs = { ...DEFAULT_COMFORT, theme: "dark", fontSize: "xl" };

function setup(opts: { mirror?: unknown; stored?: unknown; repo?: FakeRepo | null; storage?: () => StorageLike } = {}) {
  const root = new FakeRoot();
  const storage = new FakeStorage();
  if (opts.mirror !== undefined) storage.setItem(COMFORT_STORAGE_KEY, JSON.stringify(opts.mirror));
  const repo = opts.repo === undefined ? new FakeRepo() : opts.repo;
  if (repo && opts.stored !== undefined) repo.rows.set(COMFORT_SETTINGS_KEY, opts.stored);
  const afterApply = vi.fn();
  const store = createComfortStore({
    root,
    storage: opts.storage ?? (() => storage),
    settings: async () => repo,
    afterApply,
  });
  return { root, storage, repo, store, afterApply };
}

describe("comfort store", () => {
  it("starts from the mirror, so the first render matches what the pre-paint script painted", () => {
    const { store, root } = setup({ mirror: dark });
    expect(store.get()).toEqual(dark);
    expect(root.attrs.get("data-theme")).toBe("dark");
    expect(root.attrs.get("data-font-size")).toBe("xl");
  });

  it("applies a change at once, mirrors it and saves it to the settings table", async () => {
    const { store, root, storage, repo, afterApply } = setup();
    const listener = vi.fn();
    store.subscribe(listener);
    const saving = store.set({ ...DEFAULT_COMFORT, contrast: "high" });
    expect(root.attrs.get("data-contrast")).toBe("high");
    expect(listener).toHaveBeenCalled();
    expect(afterApply).toHaveBeenLastCalledWith({ ...DEFAULT_COMFORT, contrast: "high" });
    expect(JSON.parse(storage.getItem(COMFORT_STORAGE_KEY) ?? "null")).toMatchObject({ contrast: "high" });
    await saving;
    expect(repo?.rows.get(COMFORT_SETTINGS_KEY)).toMatchObject({ contrast: "high" });
  });

  it("removes the mirror for the defaults, so the pre-paint script has nothing to do", async () => {
    const { store, storage } = setup({ mirror: dark });
    await store.set({ ...DEFAULT_COMFORT });
    expect(storage.getItem(COMFORT_STORAGE_KEY)).toBeNull();
  });

  it("treats the settings table as the source of truth on load", async () => {
    const { store, root, storage } = setup({ mirror: dark, stored: { ...DEFAULT_COMFORT, theme: "system" } });
    await store.load();
    expect(store.get().theme).toBe("system");
    expect(root.attrs.has("data-theme")).toBe(false);
    expect(root.attrs.has("data-font-size")).toBe(false);
    expect(JSON.parse(storage.getItem(COMFORT_STORAGE_KEY) ?? "null")).toMatchObject({ theme: "system" });
  });

  it("restores the settings when only the table has them (cleared site storage, another device's backup)", async () => {
    const { store, root } = setup({ stored: dark });
    await store.load();
    expect(root.attrs.get("data-theme")).toBe("dark");
  });

  it("writes the mirror back when the table has no value (a failed earlier write)", async () => {
    const { store, repo } = setup({ mirror: dark });
    await store.load();
    expect(repo?.rows.get(COMFORT_SETTINGS_KEY)).toEqual(dark);
  });

  it("never lets a slow load overwrite a choice made meanwhile", async () => {
    const repo = new FakeRepo();
    let release = () => {};
    repo.gate = new Promise((r) => {
      release = r;
    });
    const { store, root } = setup({ repo, stored: { ...DEFAULT_COMFORT, theme: "light" } });
    const loading = store.load();
    await store.set({ ...DEFAULT_COMFORT, theme: "dark" });
    release();
    await loading;
    expect(root.attrs.get("data-theme")).toBe("dark");
    expect(repo.rows.get(COMFORT_SETTINGS_KEY)).toMatchObject({ theme: "dark" });
  });

  it("works without IndexedDB (private window) and without localStorage", async () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    const { store, root } = setup({ repo: null, storage: blocked });
    await store.set(dark);
    await store.load();
    expect(root.attrs.get("data-theme")).toBe("dark");
    expect(store.get()).toEqual(dark);
  });

  it("ignores invalid stored values field by field", async () => {
    const { store } = setup({ mirror: { theme: "purple", spacing: "wide" } });
    expect(store.get()).toEqual({ ...DEFAULT_COMFORT, spacing: "wide" });
  });

  it("resets everything for 'Alle Daten löschen'", async () => {
    const { store, root, storage, repo } = setup({ mirror: dark, stored: dark });
    await store.reset();
    // Back to the defaults: only the light theme's attribute stays.
    expect([...root.attrs]).toEqual([["data-theme", "light"]]);
    expect(storage.getItem(COMFORT_STORAGE_KEY)).toBeNull();
    expect(repo?.rows.has(COMFORT_SETTINGS_KEY)).toBe(false);
  });

  it("follows a change made in another tab", () => {
    const { store, storage, root } = setup();
    storage.setItem(COMFORT_STORAGE_KEY, JSON.stringify(dark));
    store.syncFromMirror();
    expect(root.attrs.get("data-theme")).toBe("dark");
  });
});

describe("pre-paint injection", () => {
  it("replaces the placeholder in index.html with the inline script", () => {
    const html = `<head><meta charset="UTF-8" />${PREPAINT_PLACEHOLDER}</head>`;
    expect(injectPrepaint(html)).toBe(`<head><meta charset="UTF-8" /><script>${prepaintScript()}</script></head>`);
  });

  it("fails the build when the placeholder is missing", () => {
    expect(() => injectPrepaint("<head></head>")).toThrow(/comfort-prepaint/);
  });
});
