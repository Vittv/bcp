import type { PageId } from "../../../components/shell/Sidebar";
import {
  holyDayBySlugForTradition,
  lesserFeastBySlugForTradition,
} from "../../../lib/calendar/feastsByTradition";
import { sanctoraleBySlug } from "../../../lib/calendar/sanctorale";
import { traditionForEdition } from "../../../lib/calendar/tradition";
import type { CalendarEdition } from "../../../lib/calendar/types";
import { canticleSourceFor } from "../../../lib/content/canticleSources";
import { firstCollectForEdition } from "../../../lib/content/collectsEdition";
import { psalmNumbers } from "../../../lib/content/psalter";
import {
  PSALTER_DAY_COUNT,
  psalterDayForDate,
} from "../../../lib/content/psalterDays";
import type { PageStepper } from "../../../lib/input/sequenceNav";
import {
  registerPageStepper,
  stepLinear,
} from "../../../lib/input/sequenceNav";
import {
  type CollectSel,
  defaultLesserFeast,
  defaultSaint,
  FIRST_COLLECT,
  OFFICE_NAMES,
  type OfficeRite,
  type RefOfficeBase,
  refOfficeId,
  today,
} from "./model";

export function readingLabelFor(args: {
  edition: CalendarEdition;
  page: PageId;
  openPsalm: number | null;
  openPsalterDay: number | null;
  openOffice: RefOfficeBase | null;
  officeRite: OfficeRite;
  selectedCollect: CollectSel | null;
  openSaint: string | null;
  openLesserFeast: string | null;
  openProvChapter: number | null;
  openCanticle: string | null;
}): string | null {
  const {
    edition,
    page,
    openPsalm,
    openPsalterDay,
    openOffice,
    officeRite,
    selectedCollect,
    openSaint,
    openLesserFeast,
    openProvChapter,
    openCanticle,
  } = args;

  return page === "psalms"
    ? `Psalm ${openPsalm ?? 1}`
    : page === "psalter"
      ? `Day ${openPsalterDay ?? psalterDayForDate(today())}`
      : page === "offices"
        ? OFFICE_NAMES[refOfficeId(openOffice ?? "morning", officeRite)]
        : page === "collects"
          ? (selectedCollect?.title ??
            (edition === "1662ie" || edition === "1662" || edition === "1962"
              ? firstCollectForEdition(edition).title
              : FIRST_COLLECT.title))
          : page === "saints"
            ? ((traditionForEdition(edition) === "tec"
                ? sanctoraleBySlug(openSaint ?? defaultSaint("tec"))?.title
                : holyDayBySlugForTradition(
                    openSaint ?? defaultSaint(traditionForEdition(edition)),
                    traditionForEdition(edition),
                  )?.name) ?? null)
            : page === "lesser-feasts"
              ? (lesserFeastBySlugForTradition(
                  openLesserFeast ??
                    defaultLesserFeast(traditionForEdition(edition)),
                  traditionForEdition(edition),
                )?.name ?? null)
              : page === "proverbs"
                ? `Proverbs ${openProvChapter ?? 1}`
                : page === "canticles"
                  ? (() => {
                      const source = canticleSourceFor(edition);
                      const key = openCanticle ?? source.list()[0]?.key ?? "";
                      return source.byKey(key)?.title ?? null;
                    })()
                  : null;
}

export function registerScriptureStepper(args: {
  page: PageId;
  openPsalm: number | null;
  setPsalmRaw: (n: number | null) => void;
  openPsalterDay: number | null;
  setPsalterDayRaw: (n: number | null) => void;
  openProvChapter: number | null;
  setProverbRaw: (n: number | null) => void;
}): (() => void) | undefined {
  const {
    page,
    openPsalm,
    setPsalmRaw,
    openPsalterDay,
    setPsalterDayRaw,
    openProvChapter,
    setProverbRaw,
  } = args;

  let step: PageStepper | null = null;
  switch (page) {
    case "psalms": {
      const max = psalmNumbers().length;
      step = (delta) => {
        const n = stepLinear(openPsalm ?? 1, 1, max, delta);
        if (n === null) return false;
        setPsalmRaw(n);
        return true;
      };
      break;
    }
    case "psalter":
      step = (delta) => {
        const n = stepLinear(
          openPsalterDay ?? psalterDayForDate(today()),
          1,
          PSALTER_DAY_COUNT,
          delta,
        );
        if (n === null) return false;
        setPsalterDayRaw(n);
        return true;
      };
      break;
    case "proverbs":
      // 31 chapters, the same count the proverbs screen hard-codes
      step = (delta) => {
        const n = stepLinear(openProvChapter ?? 1, 1, 31, delta);
        if (n === null) return false;
        setProverbRaw(n);
        return true;
      };
      break;
    default:
      step = null;
  }
  if (!step) return;
  registerPageStepper(page, step);
  return () => registerPageStepper(page, null);
}
