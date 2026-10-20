import {
  describeBackupServiceContract,
  describeNativeBridgeContract,
  describeProgressStoreContract,
} from "../src/contract/index.js";
import { openTestPlatform, openTestStore } from "./helpers.js";

describeProgressStoreContract("DexieProgressStore (fake-indexeddb)", () => openTestStore());

describeBackupServiceContract("DexieBackupService (fake-indexeddb)", async () => {
  const p = await openTestPlatform();
  return { service: p.backup, store: p.store };
});

describeNativeBridgeContract(
  "web platform bridge (IndexedDB secure store)",
  async () => (await openTestPlatform()).bridge,
);
describeNativeBridgeContract(
  "single-file platform bridge",
  async () => (await openTestPlatform({ target: "single-file" })).bridge,
);
