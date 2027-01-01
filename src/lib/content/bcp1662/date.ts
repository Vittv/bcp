import { resolveBcp1662Observance } from "../../calendar/bcp1662";
import { sundayOnOrBefore } from "../../calendar/date";
import type { CalendarDate } from "../../calendar/types";
import type { Bcp1662LessonPair, Bcp1662Office } from "../vendor/bcp1662";
import {
  BCP1662_PROPER_LESSONS,
  bcp1662MonthFromNumber,
  composeBcp1662Day,
  getBcp1662HolyDayProperLessons,
  getBcp1662ProperCollect,
  getBcp1662ProperPsalms,
} from "../vendor/bcp1662";
import type { Bcp1662ComposedDate, Bcp1662ResolvedLessons } from "./types";

function findSundayProper(name: string) {
  for (const season of BCP1662_PROPER_LESSONS.sundays) {
    const entry = season.entries.find((e) => e.name === name);
    if (entry) return entry;
  }
  return undefined;
}

function sundayProperForObservance(obs: Bcp1662ComposedDate["observance"]) {
  if (!obs.properSundayName) return undefined;
  const direct = findSundayProper(obs.properSundayName);
  if (direct) return { entry: direct, note: undefined };
  // 1662: when there are more Sundays after Trinity, lessons from Sundays after
  // Epiphany may be used for later Sundays (e.g. Sunday next before Advent) per
  // tables/rules. This is a placeholder note until fully modeled.
  if (
    obs.sunday?.kind === "trinity-after" &&
    typeof obs.sundaysAfterTrinityInYear === "number"
  ) {
    return {
      entry: undefined,
      note: `No direct proper-lessons entry for ${obs.properSundayName}; 1662 overflow/adjustment rules may apply (Sundays after Trinity in year: ${obs.sundaysAfterTrinityInYear}).`,
    };
  }
  return { entry: undefined, note: undefined };
}

/** Resolve 1662 appointments for a civil date (daily + calendar/propers). */
export function composeBcp1662ForDate(date: CalendarDate): Bcp1662ComposedDate {
  const month = bcp1662MonthFromNumber(date.month);
  const daily = month ? composeBcp1662Day(month, date.day) : undefined;
  const observance = resolveBcp1662Observance(date);
  const notes: string[] = [...(daily?.notes ?? [])];

  const sundayResolved = sundayProperForObservance(observance);
  const sundayProper = sundayResolved?.entry;

  const holyDayName = observance.properHolyDayName ?? observance.holyDay;
  const holyDayProper =
    daily?.properLessons ??
    (holyDayName ? getBcp1662HolyDayProperLessons(holyDayName) : undefined);

  const psalmName =
    observance.properPsalmName ??
    (holyDayProper ? holyDayName : undefined) ??
    daily?.resolvedFeastName;
  const properPsalms = psalmName
    ? getBcp1662ProperPsalms(psalmName)
    : undefined;

  if (sundayProper) {
    notes.push(`Sunday proper lessons are appointed: ${sundayProper.name}.`);
  } else if (sundayResolved?.note) {
    notes.push(sundayResolved.note);
  }
  if (holyDayProper && !daily?.properLessons) {
    notes.push(`Proper lessons are appointed for ${holyDayProper.name}.`);
  }
  if (properPsalms) {
    notes.push(`Proper psalms are appointed for ${properPsalms.name}.`);
  }
  // 1662 rule (simplified): on 1st Advent/Easter/Whitsun/Trinity Sundays the
  // Sunday lessons take precedence over a coinciding holy day with proper
  // lessons; on other Sundays the minister may choose Sunday or holy-day lessons.
  if (observance.sunday && holyDayProper) {
    const dominant =
      (observance.sunday.kind === "advent" && observance.sunday.n === 1) ||
      observance.sunday.kind === "easter" ||
      observance.sunday.kind === "whitsunday" ||
      observance.sunday.kind === "trinity";
    notes.push(
      dominant
        ? "A holy day with proper lessons coincides with a principal Sunday; 1662 appoints the Sunday lessons in this case."
        : "A holy day with proper lessons falls on this Sunday; 1662 allows the minister to choose Sunday or holy-day lessons.",
    );
  }

  return {
    date,
    observance,
    daily,
    sundayProper,
    holyDayProper,
    properPsalms,
    monthlyPsalms: daily?.monthlyPsalms,
    notes,
  };
}

/** Pick effective lesson appointments for an office on a date (best-effort precedence). */
export function getBcp1662LessonsForDate(
  date: CalendarDate,
  office: Bcp1662Office,
):
  | {
      lessons: Bcp1662LessonPair | string;
      source: Bcp1662ResolvedLessons["source"];
      name?: string;
    }
  | undefined {
  const composed = composeBcp1662ForDate(date);
  const officeKey = office === "morning" ? "mattins" : "evensong";
  // propers usually appoint only the first lesson; the second follows the day's ordinary course
  const withDailySecond = (lessons: Bcp1662LessonPair | string) => {
    const second = composed.daily?.entry[office].second;
    if (!second) return lessons;
    if (typeof lessons === "string") return { first: lessons, second };
    return lessons.second ? lessons : { ...lessons, second };
  };

  // Precedence (simplified, 1662-informed): on 1st Advent/Easter/Whitsun/Trinity
  // Sundays the Sunday lessons take precedence over a coinciding holy day with
  // proper lessons; otherwise a coinciding holy day proper is preferred here,
  // noting that 1662 allows ministerial choice on other Sundays.
  const obs = composed.observance;
  const sundayDominant =
    obs.sunday?.kind === "advent" && obs.sunday.n === 1
      ? true
      : obs.sunday?.kind === "easter" ||
        obs.sunday?.kind === "whitsunday" ||
        obs.sunday?.kind === "trinity";
  if (composed.sundayProper && sundayDominant) {
    return {
      lessons: withDailySecond(composed.sundayProper[officeKey]),
      source: "sunday-proper",
      name: composed.sundayProper.name,
    };
  }
  if (composed.holyDayProper) {
    return {
      lessons: withDailySecond(composed.holyDayProper[officeKey]),
      source: "holy-day-proper",
      name: composed.holyDayProper.name,
    };
  }
  if (composed.sundayProper) {
    return {
      lessons: withDailySecond(composed.sundayProper[officeKey]),
      source: "sunday-proper",
      name: composed.sundayProper.name,
    };
  }
  if (composed.daily) {
    return { lessons: composed.daily.entry[office], source: "daily" };
  }
  return undefined;
}

export function bcp1662CollectNameForDate(
  date: CalendarDate,
): string | undefined {
  const observance = resolveBcp1662Observance(date);
  const candidates = [observance.holyDay, observance.properSundayName].filter(
    (n): n is string => typeof n === "string" && n.length > 0,
  );
  let collect = candidates
    .map((name) => {
      const c = getBcp1662ProperCollect(name);
      return c ? c.name : undefined;
    })
    .find((c) => c !== undefined);
  if (!collect) {
    const prevSunday = sundayOnOrBefore(date);
    const sundayObs = resolveBcp1662Observance(prevSunday);
    // prefer the Sunday collect when borrowing from a previous Sunday; a holy
    // day on that Sunday belonged to that day, not to the following weekdays
    const sundayCandidates = [
      sundayObs.properSundayName,
      sundayObs.holyDay,
    ].filter((n): n is string => typeof n === "string" && n.length > 0);
    collect = sundayCandidates
      .map((name) => {
        const c = getBcp1662ProperCollect(name);
        return c ? c.name : undefined;
      })
      .find((c) => c !== undefined);
  }
  return collect;
}
