/**
 * 1662 BCP composition helpers: resolve a civil date to 1662 appointments
 * (daily calendar, Sunday/holy-day propers, proper psalms) and optionally
 * resolve lesson references to scripture passages using existing loaders.
 *
 * This composes 1662 Daily Offices (Matins/Evensong) from vendored texts,
 * lectionary/psalm appointments, canticles, collects, and resolved scripture.
 */
import { bcp1662MoveableDays } from "../calendar/bcp1662";
import type { CalendarDate } from "../calendar/types";
import type {
  Bcp1662ComposedOffice,
  Bcp1662ComposedSection,
  Bcp1662OfficeSectionKey,
  Bcp1662ResolvedOffice,
} from "./bcp1662.types";
import type { ScriptureSettings } from "./bible";
import {
  type Bcp1662Office,
  normalizeBcp1662LessonRef,
} from "./vendor/bcp1662";

export type {
  Bcp1662ComposedDate,
  Bcp1662ComposedOffice,
  Bcp1662ComposedSection,
  Bcp1662Observance,
  Bcp1662OfficeNode,
  Bcp1662OfficeSectionKey,
  Bcp1662ResolvedLessons,
  Bcp1662ResolvedOffice,
  Bcp1662ResolvedPassage,
} from "./bcp1662.types";

import {
  composeBcp1662ForDate,
  getBcp1662LessonsForDate,
} from "./bcp1662.date";

export {
  composeBcp1662ForDate,
  getBcp1662LessonsForDate,
} from "./bcp1662.date";

import {
  DEFAULT_BCP1662_SCRIPTURE_SETTINGS,
  resolveBcp1662LessonPassages,
} from "./bcp1662.lessons";

export {
  DEFAULT_BCP1662_SCRIPTURE_SETTINGS,
  resolveBcp1662LessonPassages,
  resolveBcp1662LessonToPassages,
} from "./bcp1662.lessons";

export async function resolveBcp1662OfficeForDate(
  date: CalendarDate,
  office: Bcp1662Office,
  settings: ScriptureSettings = DEFAULT_BCP1662_SCRIPTURE_SETTINGS,
): Promise<Bcp1662ResolvedOffice> {
  const composed = composeBcp1662ForDate(date);
  const picked = getBcp1662LessonsForDate(date, office);
  const lessons = await resolveBcp1662LessonPassages(picked?.lessons, settings);
  const proper =
    composed.properPsalms?.[office === "morning" ? "mattins" : "evensong"];
  const monthly =
    composed.monthlyPsalms?.[office === "morning" ? "morning" : "evening"];
  return {
    date,
    office,
    source: picked?.source ?? "unknown",
    name: picked?.name,
    lessons,
    psalms: proper,
    monthlyPsalms: proper ? undefined : monthly,
    psalmsSource: proper ? "proper" : "monthly",
    notes: composed.notes,
  };
}

import { composeBcp1662Office } from "./bcp1662.compose";

export { composeBcp1662Office } from "./bcp1662.compose";

export async function composeBcp1662OfficeForDate(
  date: CalendarDate,
  office: Bcp1662Office,
  settings: ScriptureSettings = DEFAULT_BCP1662_SCRIPTURE_SETTINGS,
): Promise<Bcp1662ComposedOffice> {
  const composed = composeBcp1662ForDate(date);
  const resolved = await resolveBcp1662OfficeForDate(date, office, settings);
  return composeBcp1662Office(date, office, resolved, composed);
}

/** Compose the 1662 Litany. It has no lessons, psalms or creed, so it is a
 * single section of rubrics, spoken lines and app-aid subheadings. */
export { composeBcp1662Litany } from "./bcp1662.litany";

export const BCP1662_OFFICE_SECTION_ORDER: Bcp1662OfficeSectionKey[] = [
  "opening",
  "psalms",
  "lessons",
  "creed",
  "prayers",
  "collects",
  "closing",
  "litany",
];

export function getBcp1662OfficeSection(
  doc: Bcp1662ComposedOffice,
  key: Bcp1662OfficeSectionKey,
): Bcp1662ComposedSection | undefined {
  return doc.sections.find((s) => s.key === key);
}

export { bcp1662MoveableDays, normalizeBcp1662LessonRef };
