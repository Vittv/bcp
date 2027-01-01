import type { Bcp1962Observance } from "../../calendar/bcp1962";
import {
  bcp1962YearForDate,
  resolveBcp1962Observance,
} from "../../calendar/bcp1962";
import type { CalendarDate } from "../../calendar/types";
import { normalizeFeastKey } from "../vendor/bcp1662";
import {
  BCP1962_FIXED_CALENDAR,
  BCP1962_PROPER_COLLECTS,
  type Bcp1962LessonPair,
  type Bcp1962LessonSet,
  type Bcp1962Office,
  getBcp1962AlternativeFirstLesson,
  getBcp1962ProperCollect,
  getBcp1962ProperPsalms,
  getBcp1962Section,
  getBcp1962WeekdayPsalms,
} from "../vendor/bcp1962";
import type { Bcp1962ComposedDate, Bcp1962LessonSource } from "./types";

const trinityAlternativeSections = new Set([
  "trinity-21",
  "trinity-22",
  "trinity-23",
  "trinity-24",
  "trinity-25",
  "trinity-26",
]);

function properPsalmId(observance: Bcp1962Observance): string | undefined {
  const { sectionId, dayKey, marks } = observance;
  if (marks.includes("Ember Day")) {
    if (sectionId.startsWith("advent-")) return "advent-ember-days";
    if (sectionId.startsWith("lent-")) return "lent-ember-days";
    if (sectionId.startsWith("trinity-")) return "trinity-ember-days";
    if (sectionId === "whitsunday") {
      if (dayKey === "wednesday") return "whitsunday-ember-wednesday";
      if (dayKey === "friday") return "whitsunday-ember-friday";
      if (dayKey === "saturday") return "whitsunday-ember-saturday";
    }
  }
  if (sectionId === "whitsunday")
    return dayKey === "whitsunday" ? "pentecost" : undefined;
  if (sectionId === "ascension-sunday") return "ascension-1";
  if (sectionId === "christmastide") {
    if (dayKey === "sunday-after-christmas") return "sundays-after-christmas";
    if (dayKey === "christmas-eve") return "christmas-first-evensong";
    if (getBcp1962ProperPsalms(dayKey)) return dayKey;
  }
  if (sectionId === "after-christmas-2" && dayKey === "sunday") {
    return "sundays-after-christmas";
  }
  if (sectionId === "easter-week") return `easter-week-${dayKey}`;
  if (sectionId === "holy-week") {
    if (dayKey === "easter-even") return "holy-saturday";
    if (dayKey === "monday" || dayKey === "tuesday" || dayKey === "wednesday") {
      return `holy-week-${dayKey}`;
    }
  }
  if (sectionId === "lent-5" && dayKey === "sunday") return "passion-sunday";
  if (getBcp1962ProperPsalms(sectionId)) return sectionId;
  return undefined;
}

const COLLECT_ORDINALS = [
  "",
  "First",
  "Second",
  "Third",
  "Fourth",
  "Fifth",
  "Sixth",
  "Seventh",
  "Eighth",
  "Ninth",
  "Tenth",
  "Eleventh",
  "Twelfth",
  "Thirteenth",
  "Fourteenth",
  "Fifteenth",
  "Sixteenth",
  "Seventeenth",
  "Eighteenth",
  "Nineteenth",
  "Twentieth",
  "Twenty-first",
  "Twenty-second",
  "Twenty-third",
  "Twenty-fourth",
  "Twenty-fifth",
  "Twenty-sixth",
];

// the lectionary calls a Sunday "Trinity 24", while the collect table prints
// "THE TWENTY-FOURTH SUNDAY AFTER TRINITY"; bridge the two naming schemes
export function bcp1962SundayCollectName(
  observance: Bcp1962Observance,
): string | null {
  if (observance.sectionId.startsWith("after-christmas")) {
    return "THE SUNDAY AFTER CHRISTMAS DAY";
  }
  const numbered = /^(advent|epiphany|lent|easter|trinity)-(\d+)$/.exec(
    observance.sectionId,
  );
  if (!numbered) return null;
  if (numbered[1] === "easter" && numbered[2] === "1") {
    return "THE OCTAVE DAY OF EASTER BEING THE SUNDAY AFTER EASTER DAY";
  }
  const ordinal = COLLECT_ORDINALS[Number(numbered[2])] ?? numbered[2];
  const seasons: Record<string, string> = {
    advent: "IN ADVENT",
    epiphany: "AFTER THE EPIPHANY",
    lent: "IN LENT",
    easter: "AFTER EASTER",
    trinity: "AFTER TRINITY",
  };
  return `${ordinal.toUpperCase()} SUNDAY ${seasons[numbered[1]]}`;
}

export function findBcp1962Collect(names: Array<string | null | undefined>) {
  for (const name of names) {
    if (!name) continue;
    const direct = getBcp1962ProperCollect(name);
    if (direct) return direct;
    const key = normalizeFeastKey(name);
    const saintKey = /^st\.?\s/i.test(name) ? key.replace(/^st/, "saint") : key;
    const match = BCP1962_PROPER_COLLECTS.collects.find((c) => {
      const cn = normalizeFeastKey(c.name);
      return cn.includes(key) || cn.includes(saintKey);
    });
    if (match) return match;
  }
  return undefined;
}

/**
 * Compose a dated 1962 observance: lessons from the daily table with Sunday
 * year and alternative-lesson rules, psalms from the proper table or the
 * alternating weekday table.
 */
export function composeBcp1962ForDate(date: CalendarDate): Bcp1962ComposedDate {
  const observance = resolveBcp1962Observance(date, BCP1962_FIXED_CALENDAR);
  const notes = [...observance.notes];
  if (observance.marks.length > 0) {
    notes.push(`appointed marks: ${observance.marks.join(", ")}`);
  }
  if (observance.transferred) {
    notes.push(`transferred to ${observance.transferred}`);
  }

  let lessons = getLessonSet(observance);
  const ordinaryKeys = new Set([
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ]);
  let source: Bcp1962LessonSource = "feria";
  if (observance.dayKey === "sunday" || observance.dayKey.endsWith("sunday")) {
    source = "sunday";
  } else if (!ordinaryKeys.has(observance.dayKey)) {
    source = "holy-day-proper";
  }
  // a fixed holy day names an ordinary weekday; Sundays and named feasts
  // keep their own title
  const holyDay = ordinaryKeys.has(observance.dayKey)
    ? BCP1962_FIXED_CALENDAR.find(
        (c) =>
          c.month === date.month && c.day === date.day && c.bracketed !== true,
      )?.name
    : undefined;

  const alternative = trinityAlternativeSections.has(observance.sectionId)
    ? getBcp1962AlternativeFirstLesson(
        observance.sectionId,
        bcp1962YearForDate(date),
      )
    : undefined;
  if (alternative && lessons) {
    lessons = {
      ...lessons,
      morning: { ...lessons.morning, first: alternative.morning },
      evening: { ...lessons.evening, first: alternative.evening },
    };
    notes.push(
      "canonical alternative first lessons appointed at the minister's discretion",
    );
  }

  if (!lessons) {
    source = "unknown";
    notes.push(
      `no lesson row for ${observance.sectionId}/${observance.dayKey}`,
    );
  }

  const properId = properPsalmId(observance);
  const proper = properId ? getBcp1962ProperPsalms(properId) : undefined;
  const weekday = getBcp1962WeekdayPsalms(date.month, date.day);
  const psalms = proper
    ? {
        mattins: proper.mattins ?? undefined,
        evensong: proper.evensong ?? undefined,
      }
    : undefined;

  if (date.day === 31 && !proper) {
    notes.push(
      "on the thirty-first day use the thirtieth day's psalms or one of the twenty-four selections",
    );
  }

  return {
    date,
    observance,
    lessons,
    source,
    name: proper?.name,
    holyDay,
    psalms,
    weekdayPsalms: weekday,
    psalmsSource: proper ? "proper" : weekday ? "weekday" : "none",
    notes,
  };
}

function getLessonSet(
  observance: Bcp1962Observance,
): Bcp1962LessonSet | undefined {
  const section = getBcp1962Section(observance.sectionId);
  const entry = section?.days?.[observance.dayKey];
  if (!entry) return undefined;
  if (entry.years) return entry.years[observance.year === 1 ? "1" : "2"];
  return entry.common;
}

export function getBcp1962LessonsForDate(
  date: CalendarDate,
  office: Bcp1962Office,
): { lessons?: Bcp1962LessonPair; source: Bcp1962LessonSource; name?: string } {
  const composed = composeBcp1962ForDate(date);
  const set = composed.lessons?.[office];
  const pair = set ? { first: set.first, second: set.second } : undefined;
  return { lessons: pair, source: composed.source, name: composed.name };
}
