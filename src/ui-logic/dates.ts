const MS_PER_DAY = 86_400_000;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses a strict YYYY-MM-DD string into a UTC day number (days since 1970-01-01). */
function toDayNumber(iso: string): number {
  const m = ISO_RE.exec(iso);
  if (!m) throw new RangeError(`Invalid ISO date: ${iso}`);
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new RangeError(`Invalid ISO date: ${iso}`);
  }
  return Math.round(ms / MS_PER_DAY);
}

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0");
}

/** Converts a UTC day number back to YYYY-MM-DD. */
function fromDayNumber(days: number): string {
  const d = new Date(days * MS_PER_DAY);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1, 2)}-${pad(d.getUTCDate(), 2)}`;
}

/** The only place "now" is read. Returns today's UTC date as YYYY-MM-DD. */
export function todayUtcIso(now: Date = new Date()): string {
  return fromDayNumber(Math.floor(now.getTime() / MS_PER_DAY));
}

/** "28 Nov 2026" by default, or "28 Nov" when withYear is false. */
export function formatDay(iso: string, withYear: boolean = true): string {
  const d = new Date(toDayNumber(iso) * MS_PER_DAY);
  const base = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return withYear ? `${base} ${d.getUTCFullYear()}` : base;
}

/** Signed whole days from `fromIso` to `toIso`. */
export function daysBetween(fromIso: string, toIso: string): number {
  return toDayNumber(toIso) - toDayNumber(fromIso);
}

/** Adds a whole number of days (may be negative) to an ISO date. */
export function addDays(iso: string, days: number): string {
  return fromDayNumber(toDayNumber(iso) + days);
}
