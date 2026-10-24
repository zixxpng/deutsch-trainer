// The 7-day backup reminder. Shown on the Profil screen; Heute (WS-10) can place the same card:
// `import { BackupReminder } from "../profil/BackupReminder.js"` (renders nothing when no reminder is due).

import { isBackupReminderDue } from "@dt/platform";
import { Button, Card } from "@dt/ui";
import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-aria-components";
import { z } from "zod";
import { usePlatformReady, useSetting } from "../../platform/PlatformProvider.js";
import { T } from "./texts.js";

export const REMINDER_SNOOZE_KEY = "backup.reminder.snoozedUntil";
const SNOOZE_DAYS = 3;
const DAY = 86_400_000;
const SnoozeSchema = z.number().nullable();

export interface ReminderInfo {
  due: boolean;
  /** Days since the last backup; null when there has never been one. */
  days: number | null;
}

export function useBackupReminder(now: () => number = Date.now): ReminderInfo & { snooze: () => Promise<void> } {
  const platform = usePlatformReady();
  const snoozed = useSetting(REMINDER_SNOOZE_KEY, SnoozeSchema, null);
  const [info, setInfo] = useState<ReminderInfo>({ due: false, days: null });

  useEffect(() => {
    if (!platform || !snoozed.loaded) return;
    let alive = true;
    void (async () => {
      const [lastBackupAt, firstActivityAt] = await Promise.all([
        platform.backup.lastBackupAt(),
        platform.store.firstEventAt(),
      ]);
      const t = now();
      const due = isBackupReminderDue({ lastBackupAt, firstActivityAt, now: t, snoozedUntil: snoozed.value });
      if (alive) setInfo({ due, days: lastBackupAt === null ? null : Math.floor((t - lastBackupAt) / DAY) });
    })();
    return () => {
      alive = false;
    };
  }, [platform, snoozed.loaded, snoozed.value, now]);

  return { ...info, snooze: () => snoozed.set(now() + SNOOZE_DAYS * DAY) };
}

export function BackupReminder({ level = 2, onBackup }: { level?: 2 | 3; onBackup?: () => void }) {
  const { due, days, snooze } = useBackupReminder();
  if (!due) return null;
  const H = level === 2 ? "h2" : "h3";
  return (
    <Card as="section" tone="highlight" aria-label={T.reminder.title}>
      <div className="flex items-start gap-3">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div className="flex min-w-0 flex-col gap-3">
          <H className="type-subheading">{T.reminder.title}</H>
          <p className="text-sm">{days === null ? T.reminder.never : T.reminder.since(days)}</p>
          <div className="flex flex-wrap gap-2">
            {onBackup ? (
              <Button onPress={onBackup}>{T.reminder.now}</Button>
            ) : (
              <Link
                href="/profil/daten"
                className="inline-flex min-h-touch items-center rounded-full bg-brand px-5 font-semibold text-on-brand data-hovered:bg-brand/90 data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2"
              >
                {T.reminder.now}
              </Link>
            )}
            <Button variant="raised" onPress={() => void snooze()}>
              {T.reminder.later}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
