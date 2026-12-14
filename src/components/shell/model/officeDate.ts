import type { CalendarDate } from "../../../lib/calendar/types";

export function sameCalendarDay(a: CalendarDate, b: CalendarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/**
 * the office date after a clock rollover: follow the new day only when the
 * shown date was the old one, so a date the reader picked stays put.
 */
export function rollOfficeDate(
  current: CalendarDate,
  previousToday: CalendarDate,
  nextToday: CalendarDate,
): CalendarDate {
  return sameCalendarDay(current, previousToday) ? nextToday : current;
}
