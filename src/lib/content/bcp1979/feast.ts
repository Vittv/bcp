import type { FeastIdentity } from "../../calendar/feastsByTradition";
import { holyDayCollectTitle } from "../../office/compose";
import type { FeastLiturgy } from "../feast";
import type { DolLessonGroup } from "../types";
import { collectPassage } from "./collects";
import { sanctoraleBySlug } from "./sanctorale";

function readingRefs(group: DolLessonGroup | undefined): string[] {
  return Object.values(group ?? {}).filter(
    (ref): ref is string => typeof ref === "string",
  );
}

/** 1979 liturgy from the resolved DOL sanctorale and the holy-day collects. */
export function feastLiturgy(feast: FeastIdentity): FeastLiturgy {
  const entry = sanctoraleBySlug(feast.slug);
  const collectTitle = holyDayCollectTitle(feast.slug);
  return {
    psalms: {
      morning: entry?.psalms.morning ?? [],
      evening: entry?.psalms.evening ?? [],
    },
    readings: {
      morning: readingRefs(entry?.lessons.morning),
      evening: readingRefs(entry?.lessons.evening),
    },
    collect: collectTitle
      ? (collectPassage("traditional", "holy-days", collectTitle) ?? undefined)
      : undefined,
  };
}
