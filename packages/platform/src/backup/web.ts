import type { NativeBridge } from "@dt/core";

/** What the restore file picker accepts. */
export const BACKUP_ACCEPT = [".json", ".zip", "application/json", "application/zip"];

/** "deutsch-trainer-sicherung-2026-10-19.json" (or .zip with media), in the learner's local date. */
export function backupFileName(date: Date, zipped: boolean): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `deutsch-trainer-sicherung-${day}.${zipped ? "zip" : "json"}`;
}

export const isZipBlob = (blob: Blob) => blob.type === "application/zip";

/** The parts of `navigator` the Web Share helpers use. */
export interface ShareNavigatorLike {
  canShare?: (data: { files: File[] }) => boolean;
  share?: (data: { files: File[]; title?: string }) => Promise<void>;
}

function defaultNavigator(): ShareNavigatorLike | undefined {
  return typeof navigator === "undefined" ? undefined : (navigator as ShareNavigatorLike);
}

/** True when this browser can share files (phones: AirDrop, Dateien, mail …). */
export function canShareFiles(file: File, nav = defaultNavigator()): boolean {
  if (!nav?.share || !nav.canShare) return false;
  try {
    return nav.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export type ShareResult = "shared" | "cancelled" | "unsupported";

/** Opens the system share sheet; "unsupported" means: offer the download instead. */
export async function shareBackup(blob: Blob, name: string, nav = defaultNavigator()): Promise<ShareResult> {
  const file = new File([blob], name, { type: blob.type });
  if (!nav?.share || !canShareFiles(file, nav)) return "unsupported";
  try {
    await nav.share({ files: [file], title: "Deutsch-Trainer: Sicherung" });
    return "shared";
  } catch (e) {
    return (e as { name?: string } | null)?.name === "AbortError" ? "cancelled" : "unsupported";
  }
}

/** Saves the backup as a download (web) or through the app's save dialog. */
export function saveBackup(bridge: Pick<NativeBridge, "saveFile">, blob: Blob, name: string): Promise<boolean> {
  return bridge.saveFile(name, blob);
}

export function pickBackupFile(bridge: Pick<NativeBridge, "pickFile">): Promise<File | null> {
  return bridge.pickFile(BACKUP_ACCEPT);
}
