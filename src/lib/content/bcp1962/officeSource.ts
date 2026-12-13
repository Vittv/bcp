import type { OfficeLectionarySource } from "../../office/lectionarySource";
import type { ComposedNode } from "../../office/types";
import type { DolEntry, DolLessonGroup } from "../types";
import {
  getBcp1962PsalmPassages,
  parseBcp1962PsalmAppointment,
} from "../vendor/bcp1962";
import { composeBcp1962ForDate } from "./date";

type LessonPair = { first?: string | null; second?: string | null } | undefined;

function toGroup(lesson: LessonPair): DolLessonGroup | undefined {
  if (!lesson) return undefined;
  const first = lesson.first ?? undefined;
  const second = lesson.second ?? undefined;
  if (!first && !second) return undefined;
  return { first, second };
}

/** the 1962 daily table plus its appointed-psalm parser. */
export const officeSource: OfficeLectionarySource = {
  label: "1962",
  isDefault: false,
  entry({ date }): DolEntry {
    const composed = composeBcp1962ForDate(date);
    return {
      day: "Lect",
      psalms: {
        morning: composed.psalms?.mattins
          ? [composed.psalms.mattins]
          : composed.weekdayPsalms?.mattins
            ? [composed.weekdayPsalms.mattins]
            : undefined,
        evening: composed.psalms?.evensong
          ? [composed.psalms.evensong]
          : composed.weekdayPsalms?.evensong
            ? [composed.weekdayPsalms.evensong]
            : undefined,
      },
      lessons: {
        morning: toGroup(composed.lessons?.morning),
        evening: toGroup(composed.lessons?.evening),
      },
    };
  },
  psalmNodes({ date, morning }): ComposedNode[] | undefined {
    const composed = composeBcp1962ForDate(date);
    const raw = morning
      ? (composed.psalms?.mattins ?? composed.weekdayPsalms?.mattins)
      : (composed.psalms?.evensong ?? composed.weekdayPsalms?.evensong);
    const refs = raw ? parseBcp1962PsalmAppointment(raw) : undefined;
    const passages = getBcp1962PsalmPassages(refs ?? []);
    if (passages.length === 0) return undefined;
    return passages.map((passage) => ({
      kind: "psalm",
      passage,
      citation: String(passage.psalm),
      optional: false,
    }));
  },
};
