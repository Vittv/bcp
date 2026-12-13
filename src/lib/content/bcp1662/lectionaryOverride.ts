import type { CalendarDate, CalendarEdition } from "../../calendar/types";
import { dolAppointmentFor } from "../bcp1979/lectionaryOverride";
import type { ScriptureSettings } from "../bible";
import type { Bcp1662Office } from "../vendor/bcp1662";
import { resolveBcp1662LessonPassages } from "./lessons";
import type { Bcp1662ComposedOffice, Bcp1662ResolvedOffice } from "./types";

export async function apply1662LectionaryOverride(
  date: CalendarDate,
  office: Bcp1662Office,
  resolved: Bcp1662ResolvedOffice,
  settings: ScriptureSettings,
  lectionaryEdition?: CalendarEdition,
): Promise<Bcp1662ResolvedOffice> {
  const source = lectionaryEdition ?? "1662";
  if (source === "1662" || source === "1662ie") return resolved;
  if (source === "1979") {
    const { lessons: lessonPair, psalms } = dolAppointmentFor(date, office);
    const resolvedLessons = lessonPair
      ? await resolveBcp1662LessonPassages(lessonPair, settings)
      : resolved.lessons;
    return {
      ...resolved,
      lessons: resolvedLessons,
      psalms: psalms ? undefined : resolved.psalms,
      monthlyPsalms: psalms ?? resolved.monthlyPsalms,
      psalmsSource: psalms ? "monthly" : resolved.psalmsSource,
    };
  }
  if (source === "1962") {
    const { composeBcp1962ForDate } = await import("../bcp1962/date");
    const composed1962 = composeBcp1962ForDate(date);
    const pair =
      office === "morning"
        ? composed1962.lessons?.morning
        : composed1962.lessons?.evening;
    const first = typeof pair?.first === "string" ? pair.first : undefined;
    const second = typeof pair?.second === "string" ? pair.second : undefined;
    const pairRef = first ? { first, second: second ?? null } : undefined;
    const psalmRef =
      office === "morning"
        ? (composed1962.psalms?.mattins ?? composed1962.weekdayPsalms?.mattins)
        : (composed1962.psalms?.evensong ??
          composed1962.weekdayPsalms?.evensong);
    const resolvedLessons = pairRef
      ? await resolveBcp1662LessonPassages(pairRef, settings)
      : resolved.lessons;
    return {
      ...resolved,
      lessons: resolvedLessons,
      psalms: undefined,
      monthlyPsalms: psalmRef ? [psalmRef] : resolved.monthlyPsalms,
      psalmsSource: "monthly",
    };
  }
  return resolved;
}

export function mark1662LectionarySource<
  T extends { sections: Bcp1662ComposedOffice["sections"] },
>(doc: T, lectionaryEdition?: CalendarEdition): T {
  const source = lectionaryEdition ?? "1662";
  if (source === "1662" || source === "1662ie") return doc;
  const label = source;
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
