import { describe, expect, it } from "vitest";
import { isBackupReminderDue } from "../src/backup/reminder.js";
import {
  BACKUP_ACCEPT,
  backupFileName,
  canShareFiles,
  pickBackupFile,
  saveBackup,
  shareBackup,
} from "../src/backup/web.js";
import { createStubNativeBridge, createWebNativeBridge } from "../src/bridge.js";
import { contractEvent as ev } from "../src/contract/index.js";
import { StorageUnavailableError, createWebPlatform } from "../src/web-platform.js";
import { fakeIdb, openTestPlatform } from "./helpers.js";

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 9, 1);

describe("backup reminder", () => {
  it("is due 7 days after the last backup", () => {
    expect(isBackupReminderDue({ lastBackupAt: T0, firstActivityAt: T0 - DAY, now: T0 + 6 * DAY })).toBe(false);
    expect(isBackupReminderDue({ lastBackupAt: T0, firstActivityAt: T0 - DAY, now: T0 + 7 * DAY })).toBe(true);
  });

  it("counts from the first activity when there was never a backup; never for a new learner", () => {
    expect(isBackupReminderDue({ lastBackupAt: null, firstActivityAt: T0, now: T0 + 8 * DAY })).toBe(true);
    expect(isBackupReminderDue({ lastBackupAt: null, firstActivityAt: T0, now: T0 + 2 * DAY })).toBe(false);
    expect(isBackupReminderDue({ lastBackupAt: null, firstActivityAt: null, now: T0 + 100 * DAY })).toBe(false);
  });

  it("respects a snooze and a custom interval", () => {
    const base = { lastBackupAt: T0, firstActivityAt: T0, now: T0 + 10 * DAY };
    expect(isBackupReminderDue({ ...base, snoozedUntil: T0 + 11 * DAY })).toBe(false);
    expect(isBackupReminderDue({ ...base, snoozedUntil: T0 + 9 * DAY })).toBe(true);
    expect(isBackupReminderDue({ ...base, intervalDays: 14 })).toBe(false);
  });
});

describe("web backup helpers", () => {
  it("names backups by local date and kind", () => {
    expect(backupFileName(new Date(2026, 9, 9, 23, 30), false)).toBe("deutsch-trainer-sicherung-2026-10-09.json");
    expect(backupFileName(new Date(2026, 0, 1), true)).toBe("deutsch-trainer-sicherung-2026-01-01.zip");
  });

  it("shares through the system sheet when files can be shared", async () => {
    const shared: string[] = [];
    const nav = {
      canShare: () => true,
      share: async (d: { files: File[] }) => {
        shared.push(d.files[0]?.name ?? "");
      },
    };
    const blob = new Blob(["{}"], { type: "application/json" });
    expect(await shareBackup(blob, "b.json", nav)).toBe("shared");
    expect(shared).toEqual(["b.json"]);
  });

  it("reports cancel and missing support so the UI can offer the download", async () => {
    const blob = new Blob(["{}"]);
    const abort = Object.assign(new Error("cancel"), { name: "AbortError" });
    const cancelling = {
      canShare: () => true,
      share: async () => {
        throw abort;
      },
    };
    expect(await shareBackup(blob, "b.json", cancelling)).toBe("cancelled");
    const refusing = {
      canShare: () => true,
      share: async () => {
        throw new Error("NotAllowedError");
      },
    };
    expect(await shareBackup(blob, "b.json", refusing)).toBe("unsupported");
    expect(await shareBackup(blob, "b.json", { canShare: () => false, share: async () => {} })).toBe("unsupported");
    expect(await shareBackup(blob, "b.json", {})).toBe("unsupported");
    expect(await shareBackup(blob, "b.json", undefined)).toBe("unsupported");
    const throwing = {
      canShare: () => {
        throw new TypeError("bad");
      },
      share: async () => {},
    };
    expect(canShareFiles(new File([], "x"), throwing)).toBe(false);
  });

  it("downloads and picks files through the bridge", async () => {
    const bridge = createStubNativeBridge();
    expect(await saveBackup(bridge, new Blob(["x"]), "a.json")).toBe(true);
    expect(bridge.savedFiles.has("a.json")).toBe(true);
    let accepted: string[] = [];
    const picker = {
      pickFile: async (a: string[]) => {
        accepted = a;
        return null;
      },
    };
    expect(await pickBackupFile(picker)).toBeNull();
    expect(accepted).toEqual(BACKUP_ACCEPT);
  });
});

describe("web bridge fetch", () => {
  it("passes headers, body stream and status through", async () => {
    let seen: RequestInit | undefined;
    const fetchImpl = async (_url: RequestInfo | URL, init?: RequestInit) => {
      seen = init;
      return new Response("data: hallo\n\n", { status: 429, headers: { "retry-after": "12" } });
    };
    const bridge = createWebNativeBridge("web", { fetchImpl });
    const res = await bridge.fetch("https://example.org/x", { method: "POST", headers: { a: "b" }, body: "{}" });
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("12");
    expect(res.body).not.toBeNull();
    expect(await res.text()).toBe("data: hallo\n\n");
    expect(seen).toMatchObject({ method: "POST", headers: { a: "b" }, body: "{}" });
  });

  it("aborts on the caller's signal and on timeout", async () => {
    const fetchImpl = (_url: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    const bridge = createWebNativeBridge("web", { fetchImpl });
    await expect(bridge.fetch("https://example.org", { timeoutMs: 10 })).rejects.toMatchObject({
      name: "TimeoutError",
    });
    const controller = new AbortController();
    const pending = bridge.fetch("https://example.org", { signal: controller.signal });
    controller.abort(new DOMException("stop", "AbortError"));
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("createWebPlatform", () => {
  it("keeps keys in IndexedDB across app starts", async () => {
    const idb = fakeIdb();
    const first = await createWebPlatform({ ...idb, storage: undefined, dbName: "keys" });
    await first.keys.set("ai.gemini", "AIza-test");
    first.close();
    const second = await createWebPlatform({ ...idb, storage: undefined, dbName: "keys" });
    expect(await second.bridge.secureStore.get("ai.gemini")).toBe("AIza-test");
    expect(second.target).toBe("web");
  });

  it("deleteAllData removes progress, media, keys and caches", async () => {
    const p = await openTestPlatform();
    await p.store.append(ev(1));
    await p.store.settings.set("level", "B1");
    await p.store.cache.put("feed", {}, { kind: "feed" });
    await p.media.put("a.mp3", new Blob(["a"]));
    await p.keys.set("ai.groq", "gsk-test");
    await p.backup.create({ includeKeys: false, includeMedia: false });
    await p.deleteAllData();
    expect(await p.store.query({})).toEqual([]);
    expect(await p.store.settings.all()).toEqual({});
    expect(await p.store.cache.get("feed")).toBeUndefined();
    expect(await p.media.list()).toEqual([]);
    expect(await p.bridge.secureStore.get("ai.groq")).toBeNull();
    expect(await p.backup.lastBackupAt()).toBeNull();
    expect((await p.store.state()).skills.grammatik.n).toBe(0);
  });

  it("exposes the storage helpers with the injected navigator.storage", async () => {
    const storage = { persist: async () => true, estimate: async () => ({ usage: 1, quota: 4 }) };
    const p = await openTestPlatform({ storage });
    expect(await p.storage.requestPersist()).toBe("granted");
    expect(await p.storage.isPersisted()).toBeNull();
    expect((await p.storage.estimate())?.share).toBe(0.25);
    expect(p.media.backend).toBe("idb");
  });

  it("rejects with a German message when IndexedDB can't be opened", async () => {
    const broken = {
      open() {
        throw new Error("blocked");
      },
    };
    const err = await createWebPlatform({ indexedDB: broken, storage: undefined }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(StorageUnavailableError);
    expect((err as Error).message).toMatch(/^Dein Browser erlaubt hier keine Speicherung/);
  });
});
