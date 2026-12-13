import type { FeastIdentity } from "../../calendar/feastsByTradition";
import type { FeastLiturgy } from "../feast";
import type { CollectPassage } from "../types";
import {
  type Bcp1662DailyMonth,
  getBcp1662DailyLessons,
  getBcp1662HolyDayProperLessons,
  getBcp1662MonthlyPsalms,
  getBcp1662ProperCollect,
  getBcp1662ProperPsalms,
} from "../vendor/bcp1662";

export type ProperCollect = { name: string; text: string };

// the shared identity keeps the 1662 proper-lessons name; the proper-psalms
// table uses a shorter printed title for the same day.
const PSALM_NAME_ALIASES: Record<string, string> = {
  christmas: "Christmas Day",
};

const MONTH_NAMES: Bcp1662DailyMonth[] = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

function observation(feast: FeastIdentity) {
  return (
    feast.observations.find((o) => o.tradition === "coe") ??
    feast.observations[0]
  );
}

function collectPassage(
  collect: ProperCollect | undefined,
): CollectPassage | undefined {
  return collect
    ? {
        rite: "traditional",
        section: "holy-days",
        title: collect.name,
        text: collect.text,
      }
    : undefined;
}

function lessonRefs(
  value: string | { first?: string | null; second?: string | null } | undefined,
): string[] {
  if (!value) return [];
  if (typeof value === "string") return [value];
  return Object.values(value).filter((r): r is string => typeof r === "string");
}

/**
 * 1662 liturgy from the proper tables, with the daily calendar's second
 * lessons and the monthly course when no proper psalms are appointed. The
 * collect source is a parameter so the International Edition can supply its
 * own text without duplicating the table lookup.
 */
export function feastLiturgy(
  feast: FeastIdentity,
  properCollect: (
    name: string,
  ) => ProperCollect | undefined = getBcp1662ProperCollect,
): FeastLiturgy {
  const obs = observation(feast);
  const printedName = obs?.name ?? feast.name;
  const day = obs?.day ?? feast.day;
  const lessons = getBcp1662HolyDayProperLessons(printedName);
  const psalms = getBcp1662ProperPsalms(
    PSALM_NAME_ALIASES[feast.canonical ?? ""] ?? printedName,
  );
  const daily = getBcp1662DailyLessons(
    MONTH_NAMES[(obs?.month ?? feast.month) - 1],
    day,
  );
  const course = psalms ? undefined : getBcp1662MonthlyPsalms(day);
  return {
    psalms: {
      morning: psalms ? psalms.mattins.map(String) : (course?.morning ?? []),
      evening: psalms ? psalms.evensong.map(String) : (course?.evening ?? []),
    },
    psalmSource: psalms ? "proper" : "course",
    readings: {
      morning: [...lessonRefs(lessons?.mattins), daily?.morning.second].filter(
        (r): r is string => typeof r === "string",
      ),
      evening: [...lessonRefs(lessons?.evensong), daily?.evening.second].filter(
        (r): r is string => typeof r === "string",
      ),
    },
    collect: collectPassage(properCollect(printedName)),
  };
}
