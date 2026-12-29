import type { CalendarEdition } from "../../../lib/calendar/types";
import type { TabId } from "./officeTabUtils";

export function officeForHour(hour: number): TabId {
  if (hour < 12) return "morning";
  if (hour < 17) return "noonday";
  if (hour < 21) return "evening";
  return "compline";
}

export function officeForHour1662(hour: number): TabId {
  if (hour < 12) return "morning";
  return "evening";
}

// the full 1962 day: Morning and Evening Prayer with Prayers at Mid-day and
// Compline between them. devotions mode exposes only the two principal forms,
// so it keeps the older two-office mapping.
export function officeForHour1962(hour: number, devotions = false): TabId {
  if (hour < 12) return "morning";
  if (devotions) return "evening";
  if (hour < 17) return "noonday";
  if (hour < 21) return "evening";
  return "compline";
}

// the office to open for an edition's dayparts, the same mapping the
// sidebar's Today detail shows
export function officeForHourByEdition(
  edition: CalendarEdition,
  hour: number,
  devotions = false,
): TabId {
  if (edition === "1662ie" || edition === "1662" || edition === "1928")
    return officeForHour1662(hour);
  if (edition === "1962") return officeForHour1962(hour, devotions);
  return officeForHour(hour);
}

// the hours at which the office of the day changes, in order
export function officeBoundaryHours(
  edition: CalendarEdition,
  devotions = false,
): number[] {
  if (edition === "1662ie" || edition === "1662" || edition === "1928")
    return [0, 12];
  if (edition === "1962" && devotions) return [0, 12];
  return [0, 12, 17, 21];
}

// the next change after now: the boundary hour and the whole minutes left,
// rounded up so a scheduled roll never fires early
export function nextOfficeChange(
  now: Date,
  edition: CalendarEdition,
  devotions = false,
): { hour: number; minutes: number } {
  const elapsed =
    now.getHours() * 60 +
    now.getMinutes() +
    now.getSeconds() / 60 +
    now.getMilliseconds() / 60000;
  const boundaries = [
    ...officeBoundaryHours(edition, devotions).map((hour) => hour * 60),
    24 * 60,
  ];
  const next = boundaries.find((minute) => minute > elapsed) ?? 24 * 60;
  return {
    hour: Math.floor(next / 60) % 24,
    minutes: Math.ceil(next - elapsed),
  };
}
