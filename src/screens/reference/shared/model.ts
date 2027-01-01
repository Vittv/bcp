import { resolve } from "../../../lib/calendar/dol";
import {
  holyDayForTraditionDate,
  upcomingHolyDayForTradition,
  upcomingLesserFeastForTradition,
} from "../../../lib/calendar/feastsByTradition";
import { SANCTORALE_ENTRIES } from "../../../lib/calendar/sanctorale";
import type { CalendarTradition } from "../../../lib/calendar/tradition";
import type {
  CalendarDate,
  CalendarEdition,
} from "../../../lib/calendar/types";
import { bcp1662CollectNameForDate } from "../../../lib/content/bcp1662/date";
import { bcp1662ieCollectNameForDate } from "../../../lib/content/bcp1662ie";
import { bcp1928CollectName } from "../../../lib/content/bcp1928/office";
import {
  bcp1962SundayCollectName,
  composeBcp1962ForDate,
  findBcp1962Collect,
} from "../../../lib/content/bcp1962/date";
import {
  collectFromVendorName,
  firstCollectForEdition,
} from "../../../lib/content/collectsEdition";
import type { CollectSection, OfficeId } from "../../../lib/content/types";
import { collectForDate } from "../../../lib/office/compose/collects";
import type { OfficeRite } from "../../../lib/office/types";
import { searchCollects } from "../../../lib/reference/search";

export type { OfficeRite };

// the collect the desktop pane shows before anything is picked: the
// first hit of the full list, i.e. traditional · church-year
export const FIRST_COLLECT = searchCollects("")[0];

function addDays(date: CalendarDate, days: number): CalendarDate {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

function collectForOlderEdition(
  edition: Exclude<CalendarEdition, "1979">,
  date: CalendarDate,
): CollectSel | undefined {
  if (edition === "1928") {
    const name = bcp1928CollectName(date);
    return collectFromVendorName("1928", name);
  }
  if (edition === "1962") {
    const composed = composeBcp1962ForDate(date);
    const christmasFallback =
      composed.observance.season === "christmastide" &&
      date.month === 12 &&
      date.day >= 26
        ? "THE SUNDAY AFTER CHRISTMAS DAY"
        : composed.observance.season === "christmastide" &&
            date.month === 1 &&
            date.day >= 2 &&
            date.day <= 5
          ? "THE SECOND SUNDAY AFTER CHRISTMAS DAY"
          : null;
    const found = findBcp1962Collect([
      bcp1962SundayCollectName(composed.observance),
      christmasFallback,
    ]);
    return collectFromVendorName("1962", found?.name);
  }
  if (edition === "1662") {
    return collectFromVendorName("1662", bcp1662CollectNameForDate(date));
  }
  if (edition === "1662ie") {
    return collectFromVendorName("1662ie", bcp1662ieCollectNameForDate(date));
  }
  return undefined;
}

// open on today's proper collect when one can be resolved, otherwise the
// nearest upcoming collect for the edition
export function defaultCollect(edition: CalendarEdition): CollectSel {
  const d = today();
  if (edition === "1979") {
    const found = collectForDate(d, resolve(d));
    if (found) return { section: found.section, title: found.title };
    return FIRST_COLLECT;
  }
  if (
    edition === "1662" ||
    edition === "1662ie" ||
    edition === "1928" ||
    edition === "1962"
  ) {
    for (let i = 0; i < 8; i++) {
      const found = collectForOlderEdition(edition, addDays(d, i));
      if (found) return found;
    }
    return firstCollectForEdition(edition);
  }
  return FIRST_COLLECT;
}

// the saint the desktop pane shows before anything is picked: the first
// entry of the calendar, i.e. the Confession of Saint Peter the Apostle, Jan 18
export const FIRST_SAINT = SANCTORALE_ENTRIES[0].slug;

export function today(): CalendarDate {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

// the holy days page opens on today's feast when the day has one, so a
// reader arriving on Saint Luke finds Saint Luke, not the top of the list
export function defaultSaint(tradition: CalendarTradition = "tec"): string {
  return (
    holyDayForTraditionDate(today(), tradition)?.slug ??
    upcomingHolyDayForTradition(today(), tradition).slug
  );
}

// the lesser feasts page opens on the next commemoration at or after today,
// wrapping to the start of the year, so every church opens on a date-relevant
// entry even when today itself has none.
export function defaultLesserFeast(
  tradition: CalendarTradition = "tec",
): string {
  return upcomingLesserFeastForTradition(today(), tradition).slug;
}

export const noSelect = {
  userSelect: "none" as const,
  WebkitUserSelect: "none" as const,
};

// the offices reference page browses the seven printed offices;
// devotions are reachable from the Today view instead.
export type RefOfficeId = Exclude<OfficeId, `devotions-${string}`> | "litany";

// morning and evening exist in both rites; the rite is a toggle in the
// bar rather than separate tabs, so selection tracks the base office
export type RefOfficeBase =
  | "morning"
  | "evening"
  | "noonday"
  | "owe"
  | "compline"
  | "litany";

export const BASE_OFFICES: {
  id: RefOfficeBase;
  label: string;
  name: string;
}[] = [
  { id: "morning", label: "Morning", name: "Morning Prayer" },
  { id: "noonday", label: "Noonday", name: "Noonday Prayer" },
  {
    id: "owe",
    label: "Order",
    name: "Order of Worship for the Evening",
  },
  { id: "evening", label: "Evening", name: "Evening Prayer" },
  { id: "compline", label: "Compline", name: "Compline" },
  { id: "litany", label: "The Litany", name: "The Great Litany" },
];

export const BCP1662_BASE_OFFICES: {
  id: RefOfficeBase;
  label: string;
  name: string;
}[] = [
  { id: "morning", label: "Matins", name: "Matins" },
  { id: "evening", label: "Evensong", name: "Evensong" },
  { id: "litany", label: "The Litany", name: "The Litany" },
];

// the IE prints Morning and Evening Prayer and the Litany
export const BCP1662IE_BASE_OFFICES: typeof BCP1662_BASE_OFFICES = [
  { id: "morning", label: "Morning", name: "Morning Prayer" },
  { id: "evening", label: "Evening", name: "Evening Prayer" },
  { id: "litany", label: "The Litany", name: "The Litany" },
];

export const BCP1962_BASE_OFFICES: typeof BCP1662_BASE_OFFICES = [
  { id: "morning", label: "Morning", name: "Morning Prayer" },
  { id: "noonday", label: "Mid-day", name: "Prayers at Mid-day" },
  { id: "litany", label: "The Litany", name: "The Litany" },
  { id: "evening", label: "Evening", name: "Evening Prayer" },
  { id: "compline", label: "Compline", name: "Compline" },
];

export function refOfficeId(
  base: RefOfficeBase,
  rite: OfficeRite,
): RefOfficeId {
  switch (base) {
    case "morning":
      return `morning-rite-${rite === "One" ? "one" : "two"}`;
    case "evening":
      return `evening-rite-${rite === "One" ? "one" : "two"}`;
    default:
      return base;
  }
}

export const OFFICE_NAMES: Record<RefOfficeId, string> = {
  "morning-rite-one": "Morning Prayer, Rite One",
  "morning-rite-two": "Morning Prayer, Rite Two",
  "evening-rite-one": "Evening Prayer, Rite One",
  "evening-rite-two": "Evening Prayer, Rite Two",
  noonday: "Noonday Prayer",
  owe: "Order of Worship for the Evening",
  compline: "Compline",
  litany: "The Litany",
};

// a collect picked in the index; both rites render together in the
// detail pane, so a selection needs no rite of its own
export type CollectSel = {
  section: CollectSection;
  title: string;
};
