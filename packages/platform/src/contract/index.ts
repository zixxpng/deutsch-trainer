// Contract test suites for @dt/platform implementations. Import from "@dt/platform/contract" in tests only:
// these modules import vitest and must never reach an app bundle.

export { contractEvent } from "./events.js";
export { describeProgressStoreContract } from "./progress-store.js";
export { describeBackupServiceContract, type BackupFixture } from "./backup-service.js";
export { describeNativeBridgeContract } from "./native-bridge.js";
