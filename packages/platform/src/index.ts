// @dt/platform — Platform adapters, storage, and bridge

export {
  createWebNativeBridge,
  createStubNativeBridge,
  type StubNativeBridge,
  type WebNativeBridge,
  type WebNativeBridgeOptions,
  type BridgeFetchInit,
  type BridgeResponse,
} from "./bridge.js";
export { MemoryProgressStore } from "./store.js";
export { MemoryBackupService } from "./backup.js";
export { type StateReducer, basicStateReducer, compareEvents, deriveState } from "./derive.js";

// Storage (9.1)
export { DB_NAME, SCHEMA, TrainerDB, type SchemaStep, type TrainerDBOptions } from "./storage/db.js";
export {
  DexieProgressStore,
  STATE_CACHE_KEY,
  type DexieProgressStoreOptions,
  type StateCache,
} from "./storage/dexie-store.js";
export {
  CardRepository,
  ContentCache,
  HistoryRepository,
  SettingsRepository,
  type Validator,
} from "./storage/repositories.js";
export {
  type PersistResult,
  type StorageEstimate,
  type StorageManagerLike,
  estimateStorage,
  formatBytes,
  isStoragePersisted,
  requestPersistentStorage,
} from "./storage/persist.js";
export {
  MediaStore,
  createMediaStore,
  idbBackend,
  opfsBackend,
  type BlobBackend,
  type DirectoryHandleLike,
  type FileHandleLike,
  type OpfsStorageLike,
} from "./storage/media.js";
export { KeyVault, createIdbSecureStore, type SecureStore } from "./storage/keys.js";

// Backup (9.2)
export {
  BACKUP_ERROR_MESSAGES,
  BackupError,
  type BackupErrorCode,
  isBackupError,
  isLegacyV1Backup,
  readBackupFile,
  encodeBackup,
  sanitizeBackup,
  validateBackup,
  type ParsedBackup,
} from "./backup/format.js";
export { isNewerCardState, cardStatesToTake } from "./backup/merge.js";
export {
  DexieBackupService,
  type CreateReport,
  type DexieBackupServiceOptions,
  type RestoreResult,
} from "./backup/dexie-backup.js";
export { BACKUP_REMINDER_DAYS, isBackupReminderDue, type BackupReminderInput } from "./backup/reminder.js";
export {
  BACKUP_ACCEPT,
  backupFileName,
  canShareFiles,
  isZipBlob,
  pickBackupFile,
  saveBackup,
  shareBackup,
  type ShareNavigatorLike,
  type ShareResult,
} from "./backup/web.js";

// Factory for the web and single-file builds
export {
  StorageUnavailableError,
  createWebPlatform,
  type WebPlatform,
  type WebPlatformOptions,
} from "./web-platform.js";
