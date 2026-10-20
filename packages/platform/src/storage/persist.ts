/** The parts of `navigator.storage` the helpers use; injectable for tests and absent in old browsers. */
export interface StorageManagerLike {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
  estimate?: () => Promise<{ usage?: number; quota?: number }>;
}

function defaultStorage(): StorageManagerLike | undefined {
  return typeof navigator === "undefined" ? undefined : (navigator.storage as StorageManagerLike | undefined);
}

export type PersistResult = "granted" | "denied" | "unsupported";

/**
 * Asks the browser not to evict the learner's data under storage pressure (`navigator.storage.persist()`).
 * Call it after a user action (the Profil screen explains why first); browsers may decide silently.
 */
export async function requestPersistentStorage(storage = defaultStorage()): Promise<PersistResult> {
  if (!storage?.persist) return "unsupported";
  try {
    if (storage.persisted && (await storage.persisted())) return "granted";
    return (await storage.persist()) ? "granted" : "denied";
  } catch {
    return "denied";
  }
}

/** true/false when the browser can tell, null when it can't. */
export async function isStoragePersisted(storage = defaultStorage()): Promise<boolean | null> {
  if (!storage?.persisted) return null;
  try {
    return await storage.persisted();
  } catch {
    return null;
  }
}

export interface StorageEstimate {
  usage: number;
  quota: number;
  /** usage / quota, 0..1 (0 when the quota is unknown). */
  share: number;
}

/** How much this origin stores and may store; null when the browser doesn't say. Figures are estimates. */
export async function estimateStorage(storage = defaultStorage()): Promise<StorageEstimate | null> {
  if (!storage?.estimate) return null;
  try {
    const { usage = 0, quota = 0 } = await storage.estimate();
    return { usage, quota, share: quota > 0 ? Math.min(1, usage / quota) : 0 };
  } catch {
    return null;
  }
}

const UNITS = ["B", "KB", "MB", "GB", "TB"];

/** German byte sizes for the storage display: "0 B", "1,5 KB", "12 MB", "2,1 GB" (1 KB = 1024 B). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  let unit = 0;
  let value = bytes;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 10 ? 0 : 1;
  const text = new Intl.NumberFormat("de-DE", { maximumFractionDigits: digits }).format(value);
  return `${text} ${UNITS[unit]}`;
}
