import type { OfficeLectionarySource } from "../../office/lectionarySource";
import type { DolEntry, DolLessonGroup } from "../types";
import { composeBcp1662ForDate, getBcp1662LessonsForDate } from "./date";

type LessonRef =
  | string
  | { first?: string | null; second?: string | null }
  | undefined;

function toGroup(lessons: LessonRef): DolLessonGroup | undefined {
  if (!lessons) return undefined;
  if (typeof lessons === "string") return { first: lessons };
  const first = lessons.first ?? undefined;
  const second = lessons.second ?? undefined;
  if (!first && !second) return undefined;
  return { first, second };
}

/** the 1662 daily calendar as a lectionary entry for the shared composer. */
export const officeSource: OfficeLectionarySource = {
  label: "1662",
  isDefault: false,
  entry({ date }): DolEntry {
    const composed = composeBcp1662ForDate(date);
    const morning = getBcp1662LessonsForDate(date, "morning");
    const evening = getBcp1662LessonsForDate(date, "evening");
    const morningPsalms =
      composed.properPsalms?.mattins ?? composed.monthlyPsalms?.morning;
    const eveningPsalms =
      composed.properPsalms?.evensong ?? composed.monthlyPsalms?.evening;
    return {
      day: "Lect",
      psalms: {
        morning: morningPsalms?.map(String),
        evening: eveningPsalms?.map(String),
      },
      lessons: {
        morning: toGroup(morning?.lessons),
        evening: toGroup(evening?.lessons),
      },
    };
  },
};
