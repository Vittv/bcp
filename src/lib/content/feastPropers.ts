/**
 * per-church feast liturgy. one identity can be observed by several churches,
 * but each book appoints its own psalms, readings and collect, so dispatch
 * hands the identity to the edition that owns the selected book and applies
 * only the fallbacks the printed books imply.
 */
import type { FeastIdentity } from "../calendar/feastsByTradition";
import { observationForTradition } from "../calendar/feastsByTradition";
import { traditionForEdition } from "../calendar/tradition";
import { type CalendarEdition, DEFAULT_EDITION } from "../calendar/types";
import { feastLiturgy as bcp1662Feast } from "./bcp1662";
import { feastLiturgy as bcp1662ieFeast } from "./bcp1662ie/feast";
import { feastLiturgy as bcp1928Feast } from "./bcp1928/feast";
import { feastLiturgy as bcp1962Feast } from "./bcp1962/feast";
import { feastLiturgy as bcp1979Feast } from "./bcp1979/feast";
import {
  emptyLiturgy,
  type FeastDay,
  type FeastLiturgy,
  type FeastResolver,
  type FeastSlot,
} from "./feast";

const RESOLVERS: Record<CalendarEdition, FeastResolver> = {
  "1979": bcp1979Feast,
  "1928": bcp1928Feast,
  "1662": bcp1662Feast,
  "1662ie": bcp1662ieFeast,
  "1962": bcp1962Feast,
};

// a book that prints no proper for a field reads the older book's appointment
const FALLBACKS: Partial<Record<CalendarEdition, CalendarEdition[]>> = {
  "1962": ["1662"],
};

function hasSlot(slot: FeastSlot): boolean {
  return slot.morning.length > 0 || slot.evening.length > 0;
}

function mergeLiturgy(own: FeastLiturgy, fallback: FeastLiturgy): FeastLiturgy {
  const ownPsalms = hasSlot(own.psalms);
  return {
    psalms: ownPsalms ? own.psalms : fallback.psalms,
    psalmSource: ownPsalms ? own.psalmSource : fallback.psalmSource,
    readings: hasSlot(own.readings) ? own.readings : fallback.readings,
    // a collect is never borrowed from another book
    collect: own.collect,
  };
}

/** the selected church's resolved liturgy for one feast. */
export function feastDayFor(
  feast: FeastIdentity,
  edition: CalendarEdition = DEFAULT_EDITION,
): FeastDay {
  const observation = observationForTradition(
    feast,
    traditionForEdition(edition),
  );
  const base = {
    slug: feast.slug,
    month: observation.month,
    day: observation.day,
    name: observation.name,
    rank: feast.rank,
  };
  if (feast.rank === "lesser") return { ...base, ...emptyLiturgy() };

  let liturgy = RESOLVERS[edition](feast);
  for (const fallback of FALLBACKS[edition] ?? []) {
    liturgy = mergeLiturgy(liturgy, RESOLVERS[fallback](feast));
  }
  return { ...base, ...liturgy };
}
