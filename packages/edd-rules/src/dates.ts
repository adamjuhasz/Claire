/**
 * Calendar-date helpers. A CalDate is a plain `YYYY-MM-DD` string. All math is
 * done in UTC so the host time zone never shifts a date.
 */

export type CalDate = string;

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const US_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const DAY_MS = 86_400_000;

export function isCalDate(value: unknown): value is CalDate {
  if (typeof value !== "string") return false;
  const m = ISO_RE.exec(value);
  if (!m) return false;
  return isRealDate(Number(m[1]), Number(m[2]), Number(m[3]));
}

export function isRealDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

export function calDate(year: number, month: number, day: number): CalDate {
  if (!isRealDate(year, month, day)) throw new RangeError(`not a real date: ${year}-${month}-${day}`);
  return `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
}

/** Parse the `MM/DD/YYYY` form the site uses. Returns undefined if it is not a real date. */
export function parseUsDate(text: string): CalDate | undefined {
  const m = US_RE.exec(text.trim());
  if (!m) return undefined;
  const month = Number(m[1]);
  const day = Number(m[2]);
  const year = Number(m[3]);
  return isRealDate(year, month, day) ? calDate(year, month, day) : undefined;
}

export function formatUsDate(date: CalDate): string {
  const { year, month, day } = parts(date);
  return `${pad(month)}/${pad(day)}/${year}`;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** `March 4, 2026` */
export function formatLongDate(date: CalDate): string {
  const { year, month, day } = parts(date);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function parts(date: CalDate): { year: number; month: number; day: number } {
  const m = ISO_RE.exec(date);
  if (!m) throw new RangeError(`not a calendar date: ${date}`);
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

function toMs(date: CalDate): number {
  const { year, month, day } = parts(date);
  return Date.UTC(year, month - 1, day);
}

function fromMs(ms: number): CalDate {
  const d = new Date(ms);
  return calDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function addDays(date: CalDate, days: number): CalDate {
  return fromMs(toMs(date) + days * DAY_MS);
}

/** Calendar months, clamped to the end of the month (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(date: CalDate, months: number): CalDate {
  const { year, month, day } = parts(date);
  const index = year * 12 + (month - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return calDate(y, m, Math.min(day, last));
}

/** `b - a` in whole days. */
export function daysBetween(a: CalDate, b: CalDate): number {
  return Math.round((toMs(b) - toMs(a)) / DAY_MS);
}

export function compareDates(a: CalDate, b: CalDate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function maxDate(a: CalDate, b: CalDate): CalDate {
  return a >= b ? a : b;
}

export function minDate(a: CalDate, b: CalDate): CalDate {
  return a <= b ? a : b;
}

/** 0 = Sunday ... 6 = Saturday */
export function dayOfWeek(date: CalDate): number {
  return new Date(toMs(date)).getUTCDay();
}

/** Calendar date of an instant in the Pacific time zone, where EDD operates. */
export function pacificDate(instant: Date): CalDate {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(instant);
}

/** Whole years between two dates, the way an age is counted. */
export function yearsBetween(from: CalDate, to: CalDate): number {
  const a = parts(from);
  const b = parts(to);
  let years = b.year - a.year;
  if (b.month < a.month || (b.month === a.month && b.day < a.day)) years -= 1;
  return years;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}
