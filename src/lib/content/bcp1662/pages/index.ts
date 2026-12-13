import type { Bcp1662Office } from "../../vendor/bcp1662";
import { eveningPage } from "./evening";
import { litanyPage } from "./litany";
import { morningPage } from "./morning";
import type { DailyOfficePage } from "./types";

// the daily office pages, one file each.
export const DAILY_OFFICE_PAGES: Record<Bcp1662Office, DailyOfficePage> = {
  morning: morningPage,
  evening: eveningPage,
};

// the edition's table of contents: every office page in one place.
export const OFFICE_PAGES = { ...DAILY_OFFICE_PAGES, litany: litanyPage };

export type { DailyOfficePage } from "./types";
