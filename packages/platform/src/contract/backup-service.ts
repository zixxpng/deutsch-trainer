import { BackupFileSchema, type BackupService, type ProgressStore } from "@dt/core";
import { describe, expect, it } from "vitest";
import { contractEvent as ev } from "./events.js";

export interface BackupFixture {
  service: BackupService;
  /** The store the service backs up from and restores into. */
  store: ProgressStore;
}

const asFile = async (blob: Blob) => new File([await blob.text()], "backup.json", { type: "application/json" });

/**
 * Behaviour every BackupService must have. `create` must return a service over an empty store;
 * it is called twice in some tests to model two devices.
 */
export function describeBackupServiceContract(
  name: string,
  create: () => BackupFixture | Promise<BackupFixture>,
): void {
  describe(`BackupService contract: ${name}`, () => {
    it("reports no backup until one is created", async () => {
      const { service } = await create();
      expect(await service.lastBackupAt()).toBeNull();
      await service.create({ includeKeys: false, includeMedia: false });
      expect(await service.lastBackupAt()).toEqual(expect.any(Number));
    });

    it("creates a valid BackupFile v2 without keys unless asked", async () => {
      const { service, store } = await create();
      await store.append([ev(1), ev(2)]);
      const blob = await service.create({ includeKeys: false, includeMedia: false });
      const file = BackupFileSchema.parse(JSON.parse(await blob.text()));
      expect(file.events.map((e) => e.id)).toEqual([ev(1).id, ev(2).id]);
      expect(file.keys).toBeUndefined();
    });

    it("restores events on another device (merge)", async () => {
      const a = await create();
      await a.store.append([ev(1), ev(2)]);
      const backup = await asFile(await a.service.create({ includeKeys: false, includeMedia: false }));

      const b = await create();
      await b.store.append(ev(3));
      const result = await b.service.restore(backup, "merge");
      expect(result.events).toBe(2);
      expect((await b.store.query({})).map((e) => e.id)).toEqual([ev(1).id, ev(2).id, ev(3).id]);
    });

    it("merging the same backup twice does not duplicate events", async () => {
      const a = await create();
      await a.store.append([ev(1), ev(2)]);
      const backup = await asFile(await a.service.create({ includeKeys: false, includeMedia: false }));

      const b = await create();
      await b.service.restore(backup, "merge");
      await b.service.restore(backup, "merge");
      expect(await b.store.query({})).toHaveLength(2);
    });

    it("replace drops events that are not in the backup", async () => {
      const a = await create();
      await a.store.append(ev(1));
      const backup = await asFile(await a.service.create({ includeKeys: false, includeMedia: false }));

      const b = await create();
      await b.store.append([ev(5), ev(6)]);
      await b.service.restore(backup, "replace");
      expect((await b.store.query({})).map((e) => e.id)).toEqual([ev(1).id]);
    });

    it("rejects corrupted or foreign files and leaves the store unchanged", async () => {
      const { service, store } = await create();
      await store.append(ev(1));
      const broken = new File(["{ not json"], "backup.json");
      const foreign = new File([JSON.stringify({ app: "other", version: 2 })], "backup.json");
      await expect(service.restore(broken, "replace")).rejects.toThrow();
      await expect(service.restore(foreign, "replace")).rejects.toThrow();
      expect((await store.query({})).map((e) => e.id)).toEqual([ev(1).id]);
    });
  });
}
