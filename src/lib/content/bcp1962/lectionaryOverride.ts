import type { CalendarDate, CalendarEdition } from "../../calendar/types";
import { dolAppointmentFor } from "../bcp1979/lectionaryOverride";
import type { ScriptureSettings } from "../bible";
import type { Bcp1962Office } from "../vendor/bcp1962";
import type { Bcp1962ComposedOffice, Bcp1962ResolvedOffice } from "./types";

export async function apply1962LectionaryOverride(
  date: CalendarDate,
  office: Bcp1962Office,
  resolved: Bcp1962ResolvedOffice,
  settings: ScriptureSettings,
  lectionaryEdition?: CalendarEdition,
): Promise<Bcp1962ResolvedOffice> {
  const source = lectionaryEdition ?? "1962";
  if (source === "1962") return resolved;
  if (source === "1979") {
    const { lessons: lessonPair, psalms } = dolAppointmentFor(date, office);
    const { resolveBcp1962LessonPassages } = await import("./lessons");
    const resolvedLessons = lessonPair
      ? await resolveBcp1962LessonPassages(lessonPair, settings)
      : resolved.lessons;
    return {
      ...resolved,
      lessons: resolvedLessons,
      psalms: psalms ?? resolved.psalms,
      psalmsSource: psalms ? "proper" : resolved.psalmsSource,
    };
  }
  if (source === "1662" || source === "1662ie") {
    const { composeBcp1662ForDate, getBcp1662LessonsForDate } = await import(
      "../bcp1662"
    );
    const composed1662 = composeBcp1662ForDate(date);
    const picked = getBcp1662LessonsForDate(
      date,
      office === "morning" ? "morning" : "evening",
    );
    const lessons = picked?.lessons;
    const first = typeof lessons === "string" ? lessons : lessons?.first;
    const second =
      typeof lessons === "string" ? undefined : (lessons?.second ?? undefined);
    const lessonPair = first ? { first, second: second ?? null } : undefined;
    const { resolveBcp1962LessonPassages } = await import("./lessons");
    const resolvedLessons = lessonPair
      ? await resolveBcp1962LessonPassages(lessonPair, settings)
      : resolved.lessons;
    const psalms =
      office === "morning"
        ? (composed1662.properPsalms?.mattins?.map((n) => `Psalm ${n}`) ??
          composed1662.monthlyPsalms?.morning)
        : (composed1662.properPsalms?.evensong?.map((n) => `Psalm ${n}`) ??
          composed1662.monthlyPsalms?.evening);
    return {
      ...resolved,
      lessons: resolvedLessons,
      psalms: psalms?.length ? psalms : resolved.psalms,
      psalmsSource: psalms?.length ? "proper" : resolved.psalmsSource,
    };
  }
  return resolved;
}

export function mark1962LectionarySource(
  doc: Bcp1962ComposedOffice,
  lectionaryEdition?: CalendarEdition,
): Bcp1962ComposedOffice {
  const source = lectionaryEdition ?? "1962";
  if (source === "1962") return doc;
  const label = source === "1662ie" ? "1662 IE" : source;
  return {
    ...doc,
    sections: doc.sections.map((section) => {
      if (section.key !== "psalms" && section.key !== "lessons") return section;
      return {
        ...section,
        heading: section.heading
          ? `${section.heading} (${label})`
          : section.heading,
      };
    }),
  };
}
