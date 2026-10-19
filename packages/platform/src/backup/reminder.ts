export const BACKUP_REMINDER_DAYS = 7;
const DAY = 86_400_000;

export interface BackupReminderInput {
  /** From BackupService.lastBackupAt(). */
  lastBackupAt: number | null;
  /** When the learner first practised (first event), null for a new learner. */
  firstActivityAt: number | null;
  now: number;
  /** "Später erinnern": no reminder before this time. */
  snoozedUntil?: number | null | undefined;
  intervalDays?: number | undefined;
}

/**
 * True when the learner should be reminded to make a backup: 7 days (by default) after the last backup, or after the
 * first activity when there has never been one. A new learner without progress is never reminded.
 */
export function isBackupReminderDue(input: BackupReminderInput): boolean {
  const { lastBackupAt, firstActivityAt, now, snoozedUntil } = input;
  if (firstActivityAt === null) return false;
  if (snoozedUntil != null && now < snoozedUntil) return false;
  const since = lastBackupAt ?? firstActivityAt;
  return now - since >= (input.intervalDays ?? BACKUP_REMINDER_DAYS) * DAY;
}
