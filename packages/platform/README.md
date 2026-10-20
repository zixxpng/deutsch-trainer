# @dt/platform

Device storage, backup and the native bridge (WS-09). Everything stays on the learner's device.

## Wiring (web and single-file builds)

```ts
import { createWebPlatform, StorageUnavailableError } from "@dt/platform";

const platform = await createWebPlatform({ target: BUILD_TARGET }); // opens IndexedDB "deutsch-trainer"
platform.store;   // DexieProgressStore: ProgressStore + cards, settings, cache, history
platform.backup;  // DexieBackupService: BackupService (backup.json or zip with media)
platform.bridge;  // NativeBridge (fetch with signal/headers/body stream, IndexedDB secure store)
platform.keys;    // KeyVault: AI keys (values only in the secure store)
platform.media;   // MediaStore: OPFS, or IndexedDB where OPFS can't write
platform.storage; // requestPersist(), isPersisted(), estimate()
```

`createWebPlatform` rejects with `StorageUnavailableError` (German message) when IndexedDB can't be opened.
Load it lazily from the app shell if the initial bundle gets tight: Dexie adds about 30 KB gzip, `fflate` is only
loaded when a zip backup is written or read.

## Storage (9.1)

- `DexieProgressStore`: append-only event log with a derived-state cache. `state()` reads one cached row; appends after
  the cached position update it in the same transaction; older events (merged backups) invalidate it and the next read
  rebuilds it once. The derivation is a `StateReducer`; WS-10 plugs in the learner model and bumps its `version`,
  which makes every store rebuild its cache.
- Schema: `SCHEMA` in `src/storage/db.ts`. Never edit a released step; append one with a higher version and an
  `upgrade` (see the migration test in `test/dexie-store.test.ts`).
- Measured in Node on fake-indexeddb with 100,000 events: loading the Heute data (cached state, today's events, last
  20 events, due cards) takes about 5–11 ms; a full rebuild without the cache about 1.4 s (`test/perf.test.ts`).
  The phone measurement comes with the Heute screen.

## Backup (9.2)

- `create({ includeKeys, includeMedia })`: BackupFile v2. AI keys only with `includeKeys` ("mit KI-Schlüsseln", off by
  default). With media, a zip with `backup.json` and `media/<id>`; otherwise plain `backup.json`.
- `restore(file, "replace" | "merge")`: validates everything first (`BackupError` with a German message per case:
  unreadable, not a backup, old-app backup, newer version, damaged) and changes nothing on failure. Merge rules are in
  `src/backup/merge.ts`: events as a set by id, newer card state wins, local settings and history stay, the backup
  fills gaps.
- Web helpers: `backupFileName`, `shareBackup` (Web Share with files, feature-detected), `saveBackup`,
  `pickBackupFile`, and the pure `isBackupReminderDue` (7 days).
- Device A to device B is covered in `test/backup.test.ts` (two databases). The Playwright version with two browser
  contexts comes with the Profil screens (9.5).
