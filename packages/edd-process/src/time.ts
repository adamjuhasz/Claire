/** Calendar helpers for workflow code. Pure: they never read the clock, so a workflow may use them. */

export const DAY_MS = 86_400_000;
export const HOUR_MS = 3_600_000;

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoDate(text: unknown): text is string {
  if (typeof text !== "string") return false;
  const parts = DATE.exec(text);
  if (!parts) return false;
  const date = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])));
  return date.getUTCMonth() === Number(parts[2]) - 1 && date.getUTCDate() === Number(parts[3]);
}

/** The calendar date at `instant`, in a time zone, as YYYY-MM-DD. */
export function localDate(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(instant);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** The instant at which clocks in `timeZone` read `hour`:00 on the calendar date `date`. */
export function atLocal(date: string, hour: number, timeZone: string): Date {
  const [, year = "1970", month = "01", day = "01"] = DATE.exec(date) ?? [];
  const guess = Date.UTC(Number(year), Number(month) - 1, Number(day), hour, 0, 0);
  const shown = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess));
  const part = (type: string) => Number(shown.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"));
  return new Date(guess - (asUtc - guess));
}

export function addDaysTo(date: string, days: number): string {
  const [, year = "1970", month = "01", day = "01"] = DATE.exec(date) ?? [];
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + days)).toISOString().slice(0, 10);
}

/** A date as a person or a form writes it (`2026-10-26`, `10/26/2026`), as YYYY-MM-DD. Undefined when the text is neither. */
export function dateFrom(text: unknown): string | undefined {
  if (isIsoDate(text)) return text;
  const us = typeof text === "string" ? /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim()) : null;
  if (!us) return undefined;
  const iso = `${us[3]}-${us[1]!.padStart(2, "0")}-${us[2]!.padStart(2, "0")}`;
  return isIsoDate(iso) ? iso : undefined;
}

/** Whole days from one calendar date to another. */
export function daysFrom(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** `2026-10-26` as `October 26, 2026`. */
export function longDate(date: string | undefined): string {
  if (!date || !isIsoDate(date)) return date ?? "";
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }).format(new Date(`${date}T00:00:00Z`));
}

export function dollars(amount: number | undefined): string {
  if (amount === undefined || !Number.isFinite(amount)) return "";
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
