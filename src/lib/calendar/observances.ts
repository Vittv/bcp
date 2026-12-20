import { toDays } from "./date";
import { feastsForEasterYear } from "./feasts";
import { feastsForDate } from "./feastsByTradition";
import { easterYear, seasonFor } from "./season";
import { sundayName } from "./sundays";
import { type CalendarTradition, traditionForEdition } from "./tradition";
import {
  type CalendarDate,
  type CalendarEdition,
  DEFAULT_EDITION,
  type Season,
} from "./types";

// how a day's observance ranks for ordering and display. the Sunday name is
// the day's baseline title and always closes the list.
export type ObservanceRank = "principal" | "holy-day" | "lesser" | "sunday";

// a single named observance on a calendar day: a principal feast, a major
// or holy day, a feast of our Lord, a fast, or a fixed-date saint.
export interface DayObservance {
  name: string;
  /** set when the observance is a saint with a page to link to. */
  slug?: string;
  /** set when the observance is a lesser feast with a page to link to. */
  lesserSlug?: string;
  rank: ObservanceRank;
  /** a lesser feast the Prayer Book does not require. */
  optional?: boolean;
}

export interface DayInfo {
  season: Season;
  /** this day is the first day of its season. */
  seasonStart: boolean;
  /** this day is the last day of its season. */
  seasonEnd: boolean;
  observances: DayObservance[];
}

// how the strip reads a day: its own proper first (a principal or holy day
// before the baseline Sunday name), then lesser commemorations. equal ranks
// keep the calendar's own order.
const RANK_PRIORITY: Record<ObservanceRank, number> = {
  principal: 0,
  "holy-day": 1,
  sunday: 2,
  lesser: 3,
};

/** The day's observances in display priority, without mutating the list. */
export function observancesByPriority(
  observances: readonly DayObservance[],
): DayObservance[] {
  return [...observances].sort(
    (a, b) => RANK_PRIORITY[a.rank] - RANK_PRIORITY[b.rank],
  );
}

const SEASON_LABELS: Record<CalendarTradition, Record<Season, string>> = {
  tec: {
    advent: "Advent",
    christmas: "Christmas",
    epiphany: "Epiphany",
    lent: "Lent",
    "holy-week": "Holy Week",
    easter: "Easter",
    pentecost: "Pentecost",
    "after-pentecost": "After Pentecost",
  },
  coe: {
    advent: "Advent",
    christmas: "Christmas",
    epiphany: "Epiphany",
    lent: "Lent",
    "holy-week": "Holy Week",
    easter: "Easter",
    pentecost: "Whitsunday",
    "after-pentecost": "After Trinity",
  },
  acc: {
    advent: "Advent",
    christmas: "Christmas",
    epiphany: "Epiphany",
    lent: "Lent",
    "holy-week": "Holy Week",
    easter: "Easter",
    pentecost: "Whitsunday",
    "after-pentecost": "After Trinity",
  },
};

// the moveable days that carry a named observance, keyed by the day offset
// from the liturgical year's start (the First Sunday of Advent). this
// builds on FeastDays, which already computes all the moveable dates.
function moveableDays(year: number): Map<string, DayObservance> {
  const f = feastsForEasterYear(year);
  const dates: [number, string][] = [
    [f.advent1, "First Sunday of Advent"],
    [f.christmasEve, "Christmas Eve"],
    [f.christmas, "Christmas Day"],
    [f.firstSundayAfterChristmas, "First Sunday after Christmas"],
    [f.epiphany, "The Epiphany"],
    [f.baptism, "The Baptism of our Lord"],
    [f.lastEpiphany, "Last Sunday after the Epiphany"],
    [f.ashWednesday, "Ash Wednesday"],
    [f.palmSunday, "Sunday of the Passion: Palm Sunday"],
    [f.maundyThursday, "Maundy Thursday"],
    [f.goodFriday, "Good Friday"],
    [f.holySaturday, "Holy Saturday"],
    [f.easter, "Easter Day"],
    [f.ascension, "Ascension Day"],
    [f.pentecost, "The Day of Pentecost"],
    [f.trinity, "Trinity Sunday"],
    [f.advent1Next, "First Sunday of Advent"],
  ];
  if (f.secondSundayAfterChristmas !== null) {
    dates.push([f.secondSundayAfterChristmas, "Second Sunday after Christmas"]);
  }
  const map = new Map<string, DayObservance>();
  for (const [day, name] of dates) {
    map.set(String(day), { name, rank: "principal" });
  }
  return map;
}

function seasonStartEnd(date: CalendarDate, year: number) {
  const f = feastsForEasterYear(year);
  const season = seasonFor(date);
  switch (season) {
    case "advent":
      return [f.advent1, f.christmas - 1] as const;
    case "christmas":
      return [f.christmas, f.epiphany - 1] as const;
    case "epiphany":
      return [f.epiphany, f.ashWednesday - 1] as const;
    case "lent":
      return [f.ashWednesday, f.palmSunday - 1] as const;
    case "holy-week":
      return [f.palmSunday, f.easter - 1] as const;
    case "easter":
      return [f.easter, f.pentecost - 1] as const;
    case "pentecost":
      return [f.pentecost, f.pentecost] as const;
    case "after-pentecost":
      return [f.pentecost + 1, f.advent1Next - 1] as const;
  }
}

/** the named observances and season boundaries for a calendar date, by tradition. */
export function dayInfoForTradition(
  date: CalendarDate,
  tradition: CalendarTradition,
): DayInfo {
  const season = seasonFor(date);
  const ey = easterYear(date);
  const d = toDays(date);
  const [start, end] = seasonStartEnd(date, ey);

  const observances: DayObservance[] = [];

  // moveable feasts of the current liturgical year (whose Easter falls in
  // `ey`); this already covers the First Sunday of Advent that opens the
  // year as well as the one that closes it next year.
  for (const [day, obs] of moveableDays(ey)) {
    if (Number(day) === d) {
      const whitsunday =
        tradition !== "tec" && obs.name === "The Day of Pentecost";
      observances.push(whitsunday ? { ...obs, name: "Whitsunday" } : obs);
    }
  }

  const moveableNames = new Set(observances.map((o) => o.name));
  for (const feast of feastsForDate(date, tradition)) {
    if (
      feast.canonical === "christmas" ||
      feast.canonical === "epiphany" ||
      moveableNames.has(feast.name)
    ) {
      continue;
    }
    observances.push({
      name: feast.name,
      slug: feast.rank === "lesser" ? undefined : feast.slug,
      lesserSlug: feast.rank === "lesser" ? feast.slug : undefined,
      rank: feast.rank,
      optional: feast.optional,
    });
  }

  // the Sunday name is the day's baseline title and always closes the list,
  // so it never outranks a special day or an optional commemoration.
  const sunday = sundayName(date, tradition);
  if (sunday) {
    observances.push({ name: sunday, rank: "sunday" });
  }

  return {
    season,
    seasonStart: d === start,
    seasonEnd: d === end,
    observances,
  };
}

/** the named observances and season boundaries for a calendar date. */
export function dayInfo(
  date: CalendarDate,
  edition: CalendarEdition = DEFAULT_EDITION,
): DayInfo {
  return dayInfoForTradition(date, traditionForEdition(edition));
}

/** the display label for a season in a tradition, e.g. "After Trinity". */
export function seasonLabelForTradition(
  season: Season,
  tradition: CalendarTradition,
): string {
  return SEASON_LABELS[tradition][season];
}

/** the display label for a season, e.g. "Advent" or "After Trinity". */
export function seasonLabel(
  season: Season,
  edition: CalendarEdition = DEFAULT_EDITION,
): string {
  return seasonLabelForTradition(season, traditionForEdition(edition));
}
