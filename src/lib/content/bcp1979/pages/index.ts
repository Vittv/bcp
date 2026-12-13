import type { OfficeId } from "../../types";
import { complinePage } from "./compline";
import { devotionsClosePage } from "./devotionsClose";
import { devotionsEveningPage } from "./devotionsEvening";
import { devotionsMorningPage } from "./devotionsMorning";
import { devotionsNoonPage } from "./devotionsNoon";
import { eveningRiteOnePage } from "./eveningRiteOne";
import { eveningRiteTwoPage } from "./eveningRiteTwo";
import { litanyPage } from "./litany";
import { morningRiteOnePage } from "./morningRiteOne";
import { morningRiteTwoPage } from "./morningRiteTwo";
import { noondayPage } from "./noonday";
import { owePage } from "./owe";
import type { OfficePage } from "./types";

// every office the edition prints, one file each.
export const DAILY_OFFICE_PAGES: Record<OfficeId, OfficePage> = {
  "morning-rite-one": morningRiteOnePage,
  "morning-rite-two": morningRiteTwoPage,
  "evening-rite-one": eveningRiteOnePage,
  "evening-rite-two": eveningRiteTwoPage,
  noonday: noondayPage,
  owe: owePage,
  compline: complinePage,
  "devotions-morning": devotionsMorningPage,
  "devotions-noon": devotionsNoonPage,
  "devotions-evening": devotionsEveningPage,
  "devotions-close": devotionsClosePage,
};

// the offices browsed by the reference pages, in printed order.
export const OFFICE_ORDER: OfficeId[] = [
  "morning-rite-one",
  "morning-rite-two",
  "noonday",
  "owe",
  "evening-rite-one",
  "evening-rite-two",
  "compline",
];

export const LITANY_PAGE = litanyPage;

// the edition's table of contents.
export const OFFICE_PAGES = { ...DAILY_OFFICE_PAGES, litany: litanyPage };

export type { OfficePage } from "./types";
