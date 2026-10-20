import type { BackupFile, CardState, Note } from "@dt/core";
import { BackupFileSchema } from "@dt/core";
import { strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  BACKUP_ERROR_MESSAGES,
  type BackupErrorCode,
  encodeBackup,
  guessMediaType,
  isBackupError,
  readBackupFile,
  sanitizeBackup,
} from "../src/backup/format.js";
import { cardStatesToTake, isNewerCardState } from "../src/backup/merge.js";
import { contractEvent as ev } from "../src/contract/index.js";
import type { WebPlatform } from "../src/web-platform.js";
import { asFile, openTestPlatform } from "./helpers.js";

const card = (over: Partial<CardState> = {}): CardState => ({
  due: 2000,
  stability: 2,
  difficulty: 5,
  elapsedDays: 1,
  scheduledDays: 2,
  reps: 2,
  lapses: 0,
  state: "review",
  last: 1000,
  ...over,
});

const note = (id: string): Note => ({
  id,
  deckId: "anki-1",
  fields: { lemma: "Stuhl", article: "der", audio: "stuhl.mp3" },
  templates: ["article"],
  tags: ["möbel"],
  source: { kind: "user", license: "user-owned" },
});

const backupFile = (over: Partial<BackupFile> = {}): BackupFile => ({
  app: "deutsch-trainer",
  version: 2,
  createdAt: "2026-10-19T10:00:00.000Z",
  device: "web-test",
  events: [ev(1)],
  cards: { notes: [], states: {} },
  settings: {},
  history: { listening: [], articlesRead: [], scenarios: {} },
  ...over,
});

const fileOf = (text: string | Uint8Array, name = "backup.json") => new File([text as BlobPart], name);

async function expectRejected(p: Promise<unknown>, code: BackupErrorCode) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(isBackupError(err, code)).toBe(true);
  expect((err as Error).message).toBe(BACKUP_ERROR_MESSAGES[code]);
}

/** Everything that makes up the learner's state on one device. */
async function snapshot(p: WebPlatform) {
  return {
    state: await p.store.state(),
    events: await p.store.query({}),
    notes: (await p.store.cards.notes()).sort((a, b) => a.id.localeCompare(b.id)),
    states: await p.store.cards.states(),
    settings: await p.store.settings.all(),
    listening: await p.store.history.listening(),
    articles: (await p.store.history.articlesRead()).sort(),
    scenarios: await p.store.history.scenarios(),
    media: (await p.media.list()).map(({ id, bytes, type }) => ({ id, bytes, type })),
  };
}

async function fillDevice(p: WebPlatform) {
  await p.store.append(Array.from({ length: 50 }, (_, i) => ev(i + 1, { topicId: `t${i % 4}` })));
  await p.store.cards.putNotes([note("n1"), note("n2")]);
  await p.store.cards.putStates({ "n1:article": card(), "n2:article": card({ due: 9000, reps: 5 }) });
  await p.store.settings.set("level", "B1");
  await p.store.settings.set("helperLang", "en");
  await p.store.history.addListening({
    videoId: "v1",
    date: "2026-10-18",
    comprehension: 4,
    difficulty: "passt",
    minutes: 9,
  });
  await p.store.history.markArticleRead("article-1");
  await p.store.history.setScenario("baeckerei", { goalsDone: ["g1"] });
  await p.media.put("stuhl.mp3", new Blob(["ID3-audio-bytes"], { type: "audio/mpeg" }));
}

describe("backup file format", () => {
  it("rejects a corrupted file with a clear German message", async () => {
    await expectRejected(readBackupFile(fileOf("{ not json")), "unreadable");
    await expectRejected(readBackupFile(fileOf(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]))), "unreadable");
    expect(BACKUP_ERROR_MESSAGES.unreadable).toContain("Es wurde nichts verändert.");
  });

  it("tells foreign files, old-app backups, newer versions and damaged backups apart", async () => {
    await expectRejected(readBackupFile(fileOf("[1,2]")), "not_a_backup");
    await expectRejected(readBackupFile(fileOf(JSON.stringify({ app: "anki", version: 2 }))), "not_a_backup");
    const legacy = { app: "deutsch-trainer", v: 1, d: "2026-01-01T00:00:00Z", keys: { "kt6-progress": "{}" } };
    await expectRejected(readBackupFile(fileOf(JSON.stringify(legacy))), "legacy_v1");
    await expectRejected(readBackupFile(fileOf(JSON.stringify({ ...backupFile(), version: 3 }))), "newer_version");
    const damaged = { ...backupFile(), events: [{ id: "x", ts: "gestern" }] };
    await expectRejected(readBackupFile(fileOf(JSON.stringify(damaged))), "invalid");
    const zipNoJson = zipSync({ "readme.txt": strToU8("hallo") });
    await expectRejected(readBackupFile(fileOf(zipNoJson, "backup.zip")), "not_a_backup");
  });

  it("reads JSON with a byte order mark", async () => {
    const parsed = await readBackupFile(fileOf(`﻿${JSON.stringify(backupFile())}`));
    expect(parsed.backup.events).toHaveLength(1);
    expect(parsed.zipped).toBe(false);
  });

  it("round-trips a zip with media and skips entries that are missing or damaged", async () => {
    const media = new Map([
      ["a.mp3", new Uint8Array([1, 2, 3])],
      ["b.png", new Uint8Array([4, 5])],
    ]);
    const backup = backupFile({
      mediaIndex: [
        { id: "a.mp3", bytes: 3 },
        { id: "b.png", bytes: 99 },
        { id: "c.ogg", bytes: 1 },
      ],
    });
    const blob = await encodeBackup(backup, media);
    expect(blob.type).toBe("application/zip");
    const names = Object.keys(unzipSync(new Uint8Array(await blob.arrayBuffer())));
    expect(names.sort()).toEqual(["backup.json", "media/a.mp3", "media/b.png"]);
    const parsed = await readBackupFile(await asFile(blob, "backup.zip"));
    expect(parsed.zipped).toBe(true);
    expect([...parsed.media.keys()]).toEqual(["a.mp3"]);
    expect(parsed.backup.mediaIndex).toHaveLength(3);
  });

  it("sanitizes records that would make the whole file fail validation", () => {
    const bad = backupFile({
      events: [ev(1), { ...ev(2), feature: "nirgendwo" } as never],
      cards: {
        notes: [note("n1"), { id: "kaputt" } as never],
        states: { ok: card(), bad: { due: "morgen" } as never },
      },
    });
    const { backup, dropped } = sanitizeBackup(bad);
    expect(dropped).toBe(3);
    expect(BackupFileSchema.safeParse(backup).success).toBe(true);
    expect(backup.events.map((e) => e.id)).toEqual([ev(1).id]);
  });

  it("guesses media types from Anki file names", () => {
    expect(guessMediaType("sound_123.MP3")).toBe("audio/mpeg");
    expect(guessMediaType("bild.webp")).toBe("image/webp");
    expect(guessMediaType("ohne-endung")).toBe("application/octet-stream");
  });
});

describe("card merge rule: newer state wins", () => {
  it("orders by last review, then reps, lapses and due", () => {
    expect(isNewerCardState(card({ last: 2000 }), card({ last: 1000, reps: 9 }))).toBe(true);
    expect(isNewerCardState(card({ reps: 3 }), card({ reps: 2 }))).toBe(true);
    expect(isNewerCardState(card({ last: undefined }), card())).toBe(false);
    expect(isNewerCardState(card(), card())).toBe(false);
    expect(
      cardStatesToTake(
        { a: card(), b: card({ reps: 9 }), c: undefined },
        { a: card({ reps: 3 }), b: card(), c: card() },
      ),
    ).toEqual(["a", "c"]);
  });
});

describe("DexieBackupService", () => {
  it("device A to device B: restoring into a fresh database gives identical learner state", async () => {
    const a = await openTestPlatform({ now: () => Date.UTC(2026, 9, 19) });
    await fillDevice(a);
    const blob = await a.backup.create({ includeKeys: false, includeMedia: true });
    expect(blob.type).toBe("application/zip");

    const b = await openTestPlatform();
    const result = await b.backup.restore(await asFile(blob, "backup.zip"), "replace");
    expect(result).toEqual({ events: 50, cards: 2, media: 1, mediaMissing: 0, keys: 0 });
    expect(await snapshot(b)).toEqual(await snapshot(a));
    expect(await (await b.media.get("stuhl.mp3"))?.text()).toBe("ID3-audio-bytes");
  });

  it("a JSON backup without media restores the same learner data", async () => {
    const a = await openTestPlatform();
    await fillDevice(a);
    const blob = await a.backup.create({ includeKeys: false, includeMedia: false });
    expect(blob.type).toBe("application/json");
    const file = BackupFileSchema.parse(JSON.parse(await blob.text()));
    expect(file.mediaIndex).toBeUndefined();
    expect(file.device).toMatch(/^web-[0-9a-f]{8}$/);

    const b = await openTestPlatform();
    await b.backup.restore(await asFile(blob), "merge");
    const { media: _ma, ...sa } = await snapshot(a);
    const { media: mb, ...sb } = await snapshot(b);
    expect(sb).toEqual(sa);
    expect(mb).toEqual([]);
  });

  it("includes AI keys only when the learner opts in", async () => {
    const a = await openTestPlatform();
    await a.keys.set("ai.gemini", "AIza-secret-test");
    const without = await a.backup.create({ includeKeys: false, includeMedia: false });
    expect(await without.text()).not.toContain("AIza-secret-test");
    const withKeys = await a.backup.create({ includeKeys: true, includeMedia: false });
    expect(JSON.parse(await withKeys.text()).keys).toEqual({ "ai.gemini": "AIza-secret-test" });

    const b = await openTestPlatform();
    await b.keys.set("ai.gemini", "AIza-on-b");
    expect((await b.backup.restore(await asFile(withKeys), "merge")).keys).toBe(0);
    expect(await b.keys.get("ai.gemini")).toBe("AIza-on-b");
    await b.backup.restore(await asFile(withKeys), "replace");
    expect(await b.keys.get("ai.gemini")).toBe("AIza-secret-test");
    expect(await b.bridge.secureStore.get("ai.gemini")).toBe("AIza-secret-test");
  });

  it("merge: events as a set, newer card states win, local settings and history stay", async () => {
    const a = await openTestPlatform();
    await a.store.append([ev(1), ev(2)]);
    await a.store.cards.putNotes([{ ...note("n1"), tags: ["von-a"] }]);
    await a.store.cards.putStates({ "n1:article": card({ last: 5000, reps: 6 }), "n2:article": card({ last: 100 }) });
    await a.store.settings.set("level", "C1");
    await a.store.settings.set("minutes", 20);
    await a.store.history.setScenario("arzt", "von-a");
    const blob = await a.backup.create({ includeKeys: false, includeMedia: false });

    const b = await openTestPlatform();
    await b.store.append([ev(2), ev(3)]);
    await b.store.cards.putNotes([{ ...note("n1"), tags: ["von-b"] }]);
    await b.store.cards.putStates({ "n1:article": card({ last: 1000 }), "n2:article": card({ last: 900 }) });
    await b.store.settings.set("level", "B2");
    await b.store.history.setScenario("arzt", "von-b");
    await b.backup.restore(await asFile(blob), "merge");

    expect((await b.store.query({})).map((e) => e.id)).toEqual([ev(1).id, ev(2).id, ev(3).id]);
    expect((await b.store.state()).skills.grammatik.n).toBe(3);
    expect((await b.store.cards.state("n1:article"))?.reps).toBe(6);
    expect((await b.store.cards.state("n2:article"))?.last).toBe(900);
    expect((await b.store.cards.notes())[0]?.tags).toEqual(["von-b"]);
    expect(await b.store.settings.all()).toEqual({ level: "B2", minutes: 20 });
    expect(await b.store.history.scenarios()).toEqual({ arzt: "von-b" });
  });

  it("replace keeps this device's media when the backup has none, and notifies subscribers", async () => {
    const a = await openTestPlatform();
    await a.store.append(ev(7));
    const blob = await a.backup.create({ includeKeys: false, includeMedia: true });
    expect(blob.type).toBe("application/json");

    const b = await openTestPlatform();
    await b.media.put("own.mp3", new Blob(["x"]));
    await b.store.append([ev(1), ev(2)]);
    const seen: number[] = [];
    b.store.subscribe((s) => seen.push(s.skills.grammatik.n));
    await b.backup.restore(await asFile(blob), "replace");
    expect((await b.store.query({})).map((e) => e.id)).toEqual([ev(7).id]);
    expect(await b.media.has("own.mp3")).toBe(true);
    expect(seen).toEqual([1]);
  });

  it("a damaged file changes nothing", async () => {
    const b = await openTestPlatform();
    await b.store.append(ev(1));
    await b.store.settings.set("level", "A2");
    const before = await snapshot(b);
    for (const text of ["", "{", JSON.stringify({ app: "deutsch-trainer", version: 2, events: "viele" })]) {
      await expect(b.backup.restore(fileOf(text), "replace")).rejects.toSatisfy((e: unknown) => isBackupError(e));
    }
    expect(await snapshot(b)).toEqual(before);
  });

  it("remembers the last backup across app starts", async () => {
    const opts = { now: () => 1_760_000_000_000 };
    const a = await openTestPlatform(opts);
    expect(await a.backup.lastBackupAt()).toBeNull();
    await a.backup.create({ includeKeys: false, includeMedia: false });
    expect(await a.backup.lastBackupAt()).toBe(1_760_000_000_000);
    expect(a.backup.lastCreate).toEqual({ dropped: 0, zipped: false });
  });
});
