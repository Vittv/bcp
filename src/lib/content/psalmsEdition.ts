import type { CalendarEdition } from "../calendar/types";
import { psalterSource as bcp1662Psalter } from "./bcp1662/psalterSource";
import { psalterSource as bcp1662iePsalter } from "./bcp1662ie/psalterSource";
import { psalterSource as bcp1928Psalter } from "./bcp1928/psalterSource";
import { psalterSource as bcp1962Psalter } from "./bcp1962/psalterSource";
import { psalterSource as bcp1979Psalter } from "./bcp1979/psalterSource";
import type { PsalterSource } from "./psalterSource";
import type { PsalmPassage } from "./types";

// one source per edition, imported as leaves so this registry never closes a
// cycle through an edition root.
const SOURCES: Record<CalendarEdition, PsalterSource> = {
  "1979": bcp1979Psalter,
  "1928": bcp1928Psalter,
  "1662": bcp1662Psalter,
  "1662ie": bcp1662iePsalter,
  "1962": bcp1962Psalter,
};

// the canonical psalm numbers each book actually prints; the 1962 psalter
// omits Psalm 58, so its picker has 149 rows rather than 150
export function editionPsalmNumbers(edition: CalendarEdition): number[] {
  return SOURCES[edition].numbers();
}

export function editionPsalmPassage(
  edition: CalendarEdition,
  psalm: number,
): PsalmPassage | undefined {
  return SOURCES[edition].passage(psalm);
}

export function editionPsalmVerseCount(
  edition: CalendarEdition,
  psalm: number,
): number {
  return SOURCES[edition].verseCount(psalm);
}

export function editionPsalmIncipit(
  edition: CalendarEdition,
  psalm: number,
): string {
  return SOURCES[edition].incipit(psalm);
}
