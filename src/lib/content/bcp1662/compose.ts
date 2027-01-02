import type { CalendarDate } from "../../calendar/types";
import type { Bcp1662Office } from "../vendor/bcp1662";
import { getBcp1662OfficeText } from "../vendor/bcp1662";
import { composeBcp1662ForDate } from "./date";
import { DAILY_OFFICE_PAGES } from "./pages";
import { DAILY_OFFICE_SECTIONS } from "./pages/sections";
import type {
  Bcp1662ComposedDate,
  Bcp1662ComposedOffice,
  Bcp1662ResolvedOffice,
} from "./types";

/** Build a sectioned 1662 office composition from resolved appointments/text-ready data. */
export function composeBcp1662Office(
  date: CalendarDate,
  office: Bcp1662Office,
  resolved: Bcp1662ResolvedOffice,
  composed?: Bcp1662ComposedDate,
  lordsPrayerStyle?: import("../lordPrayer").LordsPrayerStyle,
): Bcp1662ComposedOffice {
  const source = composed ?? composeBcp1662ForDate(date);
  const page = DAILY_OFFICE_PAGES[office];
  const officeDef = getBcp1662OfficeText(office);
  const officeName = officeDef?.name ?? page.name;
  const title =
    resolved.name ??
    source.observance.holyDay ??
    source.observance.properSundayName;
  return {
    edition: "1662",
    office,
    officeName,
    date,
    observance: source.observance,
    title,
    sections: DAILY_OFFICE_SECTIONS.map((build) =>
      build({
        date,
        office,
        page,
        source,
        resolved,
        officeDef,
        title,
        lordsPrayerStyle,
      }),
    ),
    notes: [...new Set([...source.notes, ...resolved.notes])],
  };
}

/** Resolve and compose a sectioned 1662 office for a date. */
