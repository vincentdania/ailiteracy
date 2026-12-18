/** Every date and time on the platform is shown in West Africa Time. */
export const PLATFORM_TIME_ZONE = "Africa/Lagos";

const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: PLATFORM_TIME_ZONE, weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: PLATFORM_TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true });
const shortDateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: PLATFORM_TIME_ZONE, day: "numeric", month: "long", year: "numeric" });

export function formatDate(date: Date) {
  return shortDateFormat.format(date);
}

export function formatDateTimeWat(date: Date) {
  return `${dateFormat.format(date)}, ${timeFormat.format(date).replace(" ", " ")} WAT`;
}

/**
 * Converts a wall-clock value typed by an admin in WAT ("2026-12-20T19:00")
 * to a UTC Date. Lagos has no daylight saving time and is always UTC+1.
 */
export function watInputToDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [y = 0, m = 1, d = 1, h = 0, min = 0] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, h - 1, min));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The reverse of watInputToDate, for <input type="datetime-local"> defaults. */
export function dateToWatInput(date: Date) {
  const shifted = new Date(date.getTime() + 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}
