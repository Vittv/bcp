import { daysFromCivil, sundayOnOrBefore, toDays, weekday } from "./date";
import { feastsForEasterYear } from "./feasts";
import { eveForDate, SANCTORALE_SLUGS, sanctoraleForDate } from "./sanctorale";
import { easterYear, liturgicalYearStart } from "./season";
import type {
  CalendarDate,
  DolDay,
  DolSlot,
  DolWeek,
  LectionaryCycle,
} from "./types";

// the Daily Office Lectionary runs in a two-year cycle. Year One begins on
// the First Sunday of Advent preceding odd-numbered years; Year Two on the
// First Sunday of Advent preceding even-numbered years. (Advent 1 1976
// began Year One.)
export function dolYear(date: CalendarDate): 1 | 2 {
  return liturgicalYearStart(date).year % 2 === 0 ? 1 : 2;
}

// the fixed-date holy days (the sanctorale). full-day feasts only: the eve
// entries live beside them in the sanctorale slug table but are not feasts
// of the day in their own right.
export const HOLY_DAYS: Array<{ month: number; day: number; name: string }> =
  SANCTORALE_SLUGS.filter((h) => !h.eveOf).map((h) => ({
    month: h.month,
    day: h.day,
    name: h.slug,
  }));

export function holyDayFor(date: CalendarDate): string | undefined {
  return sanctoraleForDate(date)?.slug;
}

function wd(date: CalendarDate): DolDay {
  return { kind: "weekday", weekday: weekday(date) };
}

// resolve a calendar date to its place in the Daily Office Lectionary:
// which year, which week table, and which day (or named special day). the
// evening of an "Eve of ..." sanctorale date is overridden to that eve's
// appointed reading; the day itself and the feast's collect are unaffected.
export function resolve(
  date: CalendarDate,
  cycle: LectionaryCycle = "standard",
): DolSlot {
  const slot = resolveBase(date);
  const year = cycle === "shifted" ? (slot.year === 1 ? 2 : 1) : slot.year;
  const eve = eveForDate(date);
  if (eve) {
    return { ...slot, year, evening: { kind: "special", name: eve.slug } };
  }
  return { ...slot, year };
}

function resolveBase(date: CalendarDate): DolSlot {
  const f = feastsForEasterYear(easterYear(date));
  const d = toDays(date);
  const year = dolYear(date);
  const holyDay = holyDayFor(date);

  // Advent: [Advent 1, Christmas Eve]. Week of 4 Advent contains the
  // special entries for Dec 24 and Christmas Eve.
  if (d >= f.advent1 && d < f.christmas) {
    const sunday = toDays(sundayOnOrBefore(date));
    const n = Math.min(4, (sunday - f.advent1) / 7 + 1);
    // SAFETY: n is clamped to 1-4 by Math.min(4, ...) above.
    const week: DolWeek = { kind: "advent", week: n as 1 | 2 | 3 | 4 };
    if (d === f.christmasEve) {
      return {
        year,
        week,
        day: { kind: "special", name: "dec-24" },
        evening: { kind: "special", name: "christmas-eve" },
        holyDay,
      };
    }
    return { year, week, day: wd(date), holyDay };
  }

  // Christmas: [Christmas Day, the day before the Epiphany]. The table is
  // calendar-date based, running from Christmas Day through Jan 5.
  if (d >= f.christmas && d < f.epiphany) {
    const { day, evening } = christmasDay(date, f);
    return {
      year,
      week: { kind: "christmas-following" },
      day,
      evening,
      holyDay,
    };
  }

  // the Epiphany and following: [Jan 6, the Saturday before the Baptism].
  if (d >= f.epiphany && d < f.baptism) {
    const eve = f.baptism - 1;
    if (d === eve) {
      return {
        year,
        week: { kind: "epiphany-following" },
        day: { kind: "special", name: `jan-${date.day}` },
        evening: { kind: "special", name: "eve-of-1-epiphany" },
        holyDay,
      };
    }
    const name = d === f.epiphany ? "epiphany" : `jan-${date.day}`;
    return {
      year,
      week: { kind: "epiphany-following" },
      day: { kind: "special", name },
      holyDay,
    };
  }

  // weeks of the Epiphany: [Baptism, Ash Wednesday). The last week is the
  // Week of Last Epiphany, which also contains Ash Wednesday.
  if (d >= f.baptism && d < f.ashWednesday) {
    const sunday = toDays(sundayOnOrBefore(date));
    const week: DolWeek =
      sunday === f.lastEpiphany
        ? { kind: "last-epiphany" }
        : { kind: "epiphany", week: (sunday - f.baptism) / 7 + 1 };
    return { year, week, day: wd(date), holyDay };
  }

  // Lent: [Ash Wednesday, Palm Sunday). Ash Wednesday sits within the Week
  // of Last Epiphany; the weeks of Lent then run Lent 1-5.
  if (d >= f.ashWednesday && d < f.palmSunday) {
    if (d === f.ashWednesday) {
      return {
        year,
        week: { kind: "last-epiphany" },
        day: { kind: "special", name: "ash-wednesday" },
        holyDay,
      };
    }
    const sunday = toDays(sundayOnOrBefore(date));
    const week: DolWeek = { kind: "lent", week: (sunday - f.lent[0]) / 7 + 1 };
    return { year, week, day: wd(date), holyDay };
  }

  // Holy Week: [Palm Sunday, Easter Day).
  if (d >= f.palmSunday && d < f.easter) {
    const day: DolDay =
      d === f.palmSunday
        ? { kind: "special", name: "palm-sunday" }
        : d === f.maundyThursday
          ? { kind: "special", name: "maundy-thursday" }
          : d === f.goodFriday
            ? { kind: "special", name: "good-friday" }
            : d === f.holySaturday
              ? { kind: "special", name: "holy-saturday" }
              : wd(date);
    return { year, week: { kind: "holy-week" }, day, holyDay };
  }

  // Easter Week: [Easter Day, Easter Day + 7).
  if (d >= f.easter && d < f.easter + 7) {
    const day: DolDay =
      d === f.easter ? { kind: "special", name: "easter-day" } : wd(date);
    return { year, week: { kind: "easter-week" }, day, holyDay };
  }

  // weeks 2-7 of Easter. Ascension falls in week 6; the Eve of Pentecost
  // closes week 7.
  if (d >= f.easter + 7 && d < f.pentecost) {
    const sunday = toDays(sundayOnOrBefore(date));
    const n = (sunday - f.easter) / 7 + 1;
    const week: DolWeek = { kind: "easter", week: n };
    if (d === f.ascension) {
      return {
        year,
        week: { kind: "easter", week: 6 },
        day: { kind: "special", name: "ascension" },
        holyDay,
      };
    }
    if (d === f.eveOfPentecost) {
      return {
        year,
        week,
        day: { kind: "special", name: "eve-of-pentecost" },
        holyDay,
      };
    }
    const evening: DolDay | undefined =
      d === f.ascension - 1
        ? { kind: "special", name: "eve-of-ascension" }
        : undefined;
    return { year, week, day: wd(date), evening, holyDay };
  }

  // the Day of Pentecost.
  if (d === f.pentecost) {
    return {
      year,
      week: { kind: "pentecost" },
      day: { kind: "special", name: "pentecost" },
      holyDay,
    };
  }

  // season after Pentecost: the Eve of Trinity and Trinity Sunday are
  // special; everything else is a numbered Proper week.
  if (d > f.pentecost && d < f.advent1Next) {
    if (d === f.eveOfTrinity) {
      return {
        year,
        week: { kind: "pentecost" },
        day: { kind: "special", name: "eve-of-trinity" },
        holyDay,
      };
    }
    if (d === f.trinity) {
      return {
        year,
        week: { kind: "pentecost" },
        day: { kind: "special", name: "trinity" },
        holyDay,
      };
    }
    return {
      year,
      week: { kind: "after-pentecost", proper: properIndex(date) },
      day: wd(date),
      holyDay,
    };
  }

  throw new Error(
    `resolve: date ${date.year}-${date.month}-${date.day} is outside the liturgical year`,
  );
}

// the numbered Proper whose anchor date is closest. the DOL notes govern
// the transition weeks: weekdays after Pentecost use the Proper closest
// to Pentecost, and the Trinity week (Trinity Sunday through the
// following Saturday) uses the Proper closest to Trinity. every other
// date belongs to the week of the Sunday on or before it, because each
// printed Proper block runs Sunday through Saturday.
export function properIndex(date: CalendarDate): number {
  const y = easterYear(date);
  const f = feastsForEasterYear(y);
  const d = toDays(date);
  const may11 = daysFromCivil(y, 5, 11);
  let ref: number;
  if (d <= f.trinity + 6) {
    ref = d < f.trinity ? f.pentecost : f.trinity;
  } else {
    ref = toDays(sundayOnOrBefore(date));
  }
  const n = 1 + Math.round((ref - may11) / 7);
  return Math.min(29, Math.max(1, n));
}

type Feasts = ReturnType<typeof feastsForEasterYear>;

function christmasDay(
  date: CalendarDate,
  f: Feasts,
): { day: DolDay; evening?: DolDay } {
  const d = toDays(date);
  if (d === f.christmas)
    return { day: { kind: "special", name: "christmas-day" } };
  if (d === f.firstSundayAfterChristmas)
    return {
      day: { kind: "special", name: "first-sunday-after-christmas" },
    };
  const eveOfEpiphany: DolDay | undefined =
    d === f.epiphany - 1
      ? { kind: "special", name: "eve-of-epiphany" }
      : undefined;
  if (
    f.secondSundayAfterChristmas !== null &&
    d === f.secondSundayAfterChristmas
  ) {
    return {
      day: { kind: "special", name: "second-sunday-after-christmas" },
      evening: eveOfEpiphany,
    };
  }
  if (eveOfEpiphany) {
    return { day: { kind: "special", name: "jan-5" }, evening: eveOfEpiphany };
  }
  if (date.month === 12) {
    if (date.day === 31) {
      return {
        day: { kind: "special", name: "dec-31" },
        evening: { kind: "special", name: "eve-of-holy-name" },
      };
    }
    const specials: Record<number, string> = {
      26: "st-stephen",
      27: "st-john",
      28: "holy-innocents",
    };
    return {
      day: { kind: "special", name: specials[date.day] ?? `dec-${date.day}` },
    };
  }
  if (date.day === 1) return { day: { kind: "special", name: "holy-name" } };
  return { day: { kind: "special", name: `jan-${date.day}` } };
}
