import { resolve } from "../../calendar/dol";
import type { CalendarDate } from "../../calendar/types";
import { entryForDay } from "./lectionary";

/** the DOL lessons and psalms one office of a date appoints. */
export type DolOfficeAppointment = {
  lessons?: { first: string; second: string | null };
  psalms?: string[];
};

/**
 * Another edition's office can read the 1979 lectionary instead of its own.
 * This is the shared part of that override: the DOL entry for the office,
 * reduced to the lessons and psalms the caller resolves in its own way.
 */
export function dolAppointmentFor(
  date: CalendarDate,
  office: "morning" | "evening",
): DolOfficeAppointment {
  const entry = entryForDay(resolve(date));
  const group =
    (office === "morning" ? entry?.lessons.morning : entry?.lessons.evening) ??
    (entry?.lessons.first || entry?.lessons.second
      ? { first: entry?.lessons.first, second: entry?.lessons.second }
      : undefined);
  const psalms =
    office === "morning" ? entry?.psalms.morning : entry?.psalms.evening;
  const first = typeof group?.first === "string" ? group.first : undefined;
  const second = typeof group?.second === "string" ? group.second : undefined;
  return {
    lessons: first ? { first, second: second ?? null } : undefined,
    psalms: psalms?.length ? psalms : undefined,
  };
}
