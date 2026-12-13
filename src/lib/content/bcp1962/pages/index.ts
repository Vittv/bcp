import type { Bcp1962Office } from "../../vendor/bcp1962";
import { complinePage } from "./compline";
import { eveningPage } from "./evening";
import { familyPrayerPage } from "./familyPrayer";
import { litanyPage } from "./litany";
import { morningPage } from "./morning";
import { noondayPage } from "./noonday";
import type { DailyOfficePage } from "./types";

// the daily office pages, one file each.
export const DAILY_OFFICE_PAGES: Record<Bcp1962Office, DailyOfficePage> = {
  morning: morningPage,
  evening: eveningPage,
};

// the edition's table of contents: every office page in one place.
export const OFFICE_PAGES = {
  morning: morningPage,
  evening: eveningPage,
  noonday: noondayPage,
  compline: complinePage,
  "family-prayer": familyPrayerPage,
  litany: litanyPage,
};

export type { DailyOfficePage } from "./types";
