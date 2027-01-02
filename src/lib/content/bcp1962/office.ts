import type { CalendarDate } from "../../calendar/types";

import type { ScriptureSettings } from "../bible";
import type { LordsPrayerStyle } from "../lordPrayer";
import type { Bcp1962Office } from "../vendor/bcp1962";
import {
  BCP1962_OFFICE_TEXT,
  getBcp1962OfficeText,
  parseBcp1962PsalmAppointment,
} from "../vendor/bcp1962";
import { composeBcp1962ForDate } from "./date";
import {
  apply1962LectionaryOverride,
  mark1962LectionarySource,
} from "./lectionaryOverride";
import {
  DEFAULT_BCP1962_SCRIPTURE_SETTINGS,
  resolveBcp1962LessonPassages,
} from "./lessons";
import { DAILY_OFFICE_PAGES } from "./pages";
import { DAILY_OFFICE_SECTIONS } from "./pages/sections";
import type {
  Bcp1962ComposedDate,
  Bcp1962ComposedOffice,
  Bcp1962OfficeSectionKey,
  Bcp1962ResolvedOffice,
  Bcp1962ResolvedPassage,
} from "./types";

export async function resolveBcp1962OfficeForDate(
  date: CalendarDate,
  office: Bcp1962Office,
  settings: ScriptureSettings = DEFAULT_BCP1962_SCRIPTURE_SETTINGS,
): Promise<Bcp1962ResolvedOffice> {
  const composed = composeBcp1962ForDate(date);
  const ref = composed.lessons?.[office] ?? null;
  const lessonRefs: string[] = [];
  if (ref?.first) lessonRefs.push(ref.first);
  if (ref?.second) lessonRefs.push(ref.second);
  const lessons: Bcp1962ResolvedPassage[] = [];
  for (const lessonRef of lessonRefs) {
    lessons.push(...(await resolveBcp1962LessonPassages(lessonRef, settings)));
  }
  const raw =
    office === "morning" ? composed.psalms?.mattins : composed.psalms?.evensong;
  const weekday =
    office === "morning"
      ? composed.weekdayPsalms?.mattins
      : composed.weekdayPsalms?.evensong;
  const psalms = raw ? parseBcp1962PsalmAppointment(raw) : undefined;
  return {
    date,
    office,
    source: composed.source,
    name: composed.name,
    lessons,
    psalms:
      psalms ?? (weekday ? parseBcp1962PsalmAppointment(weekday) : undefined),
    psalmsSource: composed.psalmsSource,
    notes: composed.notes,
  };
}

/**
 * Compose a full 1962 Morning or Evening Prayer from the vendored fixed texts,
 * canticles and collects together with the date's lessons and psalms.
 */
export function composeBcp1962Office(
  date: CalendarDate,
  office: Bcp1962Office,
  resolved: Bcp1962ResolvedOffice,
  composed?: Bcp1962ComposedDate,
  lordsPrayerStyle?: LordsPrayerStyle,
): Bcp1962ComposedOffice {
  const source = composed ?? composeBcp1962ForDate(date);
  const page = DAILY_OFFICE_PAGES[office];
  const officeDef = getBcp1962OfficeText(office);
  const common = BCP1962_OFFICE_TEXT.common;
  const officeName = officeDef?.name ?? page.name;
  const title = source.holyDay ?? resolved.name ?? source.name;
  return {
    edition: "1962",
    office,
    officeName,
    date,
    title,
    sections: DAILY_OFFICE_SECTIONS.map((build) =>
      build({
        date,
        office,
        page,
        source,
        resolved,
        officeDef,
        common,
        officeName,
        title,
        lordsPrayerStyle,
      }),
    ),
    notes: [...new Set([...source.notes, ...resolved.notes])],
  };
}
/** Resolve and compose a sectioned 1962 office for a date. */
export async function composeBcp1962OfficeForDate(
  date: CalendarDate,
  office: Bcp1962Office,
  settings: ScriptureSettings = DEFAULT_BCP1962_SCRIPTURE_SETTINGS,
  lectionaryEdition?: import("../../calendar/types").CalendarEdition,
  lordsPrayerStyle?: LordsPrayerStyle,
): Promise<Bcp1962ComposedOffice> {
  const composed = composeBcp1962ForDate(date);
  const resolved = await resolveBcp1962OfficeForDate(date, office, settings);
  const overridden = await apply1962LectionaryOverride(
    date,
    office,
    resolved,
    settings,
    lectionaryEdition,
  );
  const doc = composeBcp1962Office(
    date,
    office,
    overridden,
    composed,
    lordsPrayerStyle,
  );
  return mark1962LectionarySource(doc, lectionaryEdition);
}

export const BCP1962_OFFICE_SECTION_ORDER: Bcp1962OfficeSectionKey[] = [
  "opening",
  "psalms",
  "lessons",
  "creed",
  "prayers",
  "suffrages",
  "collects",
  "closing",
];

/** Compose one of the 1962 book's fixed short offices from vendored lines. */
// the Compline alternatives are printed as "Or" headings
