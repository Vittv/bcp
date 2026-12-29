import type { OfficeLectionarySource } from "../../office/lectionarySource";
import type { DolEntry, DolLessonGroup } from "../types";
import {
  getBcp1928DailyLessons,
  getBcp1928MonthlyPsalms,
} from "../vendor/bcp1928";

function toGroup(
  lessons: { first?: string; second?: string } | undefined,
): DolLessonGroup | undefined {
  if (!lessons) return undefined;
  const first = lessons.first || undefined;
  const second = lessons.second || undefined;
  if (!first && !second) return undefined;
  return { first, second };
}

export const officeSource: OfficeLectionarySource = {
  label: "1945",
  isDefault: false,
  entry({ date }): DolEntry | undefined {
    const day = getBcp1928DailyLessons(date.month, date.day);
    const monthly = getBcp1928MonthlyPsalms(date.day);
    if (!day) {
      return {
        day: "Lect",
        psalms: {
          morning: monthly.morning.map(String),
          evening: monthly.evening.map(String),
        },
        lessons: {},
      };
    }
    return {
      day: "Lect",
      psalms: {
        morning: monthly.morning.map(String),
        evening: monthly.evening.map(String),
      },
      lessons: {
        morning: toGroup(day.morning),
        evening: toGroup(day.evening),
      },
    };
  },
};
