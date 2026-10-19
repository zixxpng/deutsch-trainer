import {
  describeBackupServiceContract,
  describeNativeBridgeContract,
  describeProgressStoreContract,
} from "../src/contract/index.js";
import {
  MemoryBackupService,
  MemoryProgressStore,
  createStubNativeBridge,
  createWebNativeBridge,
} from "../src/index.js";

describeProgressStoreContract("MemoryProgressStore", () => new MemoryProgressStore());

describeBackupServiceContract("MemoryBackupService", () => {
  const store = new MemoryProgressStore();
  return { service: new MemoryBackupService(store), store };
});

describeNativeBridgeContract("web bridge", () => createWebNativeBridge("web"));
describeNativeBridgeContract("single-file bridge", () => createWebNativeBridge("single-file"));
describeNativeBridgeContract("stub bridge", () => createStubNativeBridge());
