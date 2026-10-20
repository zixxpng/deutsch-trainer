// Time as plain data, so every engine function stays pure. The app passes `clockAt(Date.now())`.

export interface Clock {
  /** ms epoch */
  now: number;
  /** `Date#getTimezoneOffset()` at `now`, in minutes (UTC minus local time). */
  tz: number;
}

/** A clock for `now` in the device's time zone (the only place the engine reads the environment). */
export const clockAt = (now: number): Clock => ({ now, tz: new Date(now).getTimezoneOffset() });

/** Local day number (legacy `today()`): days since the epoch in local time. */
export const dayNumber = (c: Clock): number => Math.floor((c.now - c.tz * 6e4) / 864e5);

/** Local date "YYYY-MM-DD" (legacy `dayKey(new Date())`). */
export function dayKey(c: Clock): string {
  const d = new Date(c.now - c.tz * 6e4);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** Local day number of a "YYYY-MM-DD" date. */
export function dayNumberOfKey(key: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 864e5);
}
