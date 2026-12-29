import type { CalendarEdition } from "../calendar/types";
import type { OfficeLectionarySource } from "../office/lectionarySource";
import { officeSource as bcp1662Office } from "./bcp1662/officeSource";
import { officeSource as bcp1662ieOffice } from "./bcp1662ie/officeSource";
import { officeSource as bcp1928Office } from "./bcp1928/officeSource";
import { officeSource as bcp1962Office } from "./bcp1962/officeSource";
import { officeSource as bcp1979Office } from "./bcp1979/officeSource";

// one source per edition, the office's own included. sources are imported as
// leaves, not through the edition roots, so this registry never closes a cycle
// through the office composer.
const SOURCES: Record<CalendarEdition, OfficeLectionarySource> = {
  "1979": bcp1979Office,
  "1928": bcp1928Office,
  "1662": bcp1662Office,
  "1662ie": bcp1662ieOffice,
  "1962": bcp1962Office,
};

/** the office's own lectionary, used when an office has no source of its own. */
export const defaultLectionarySource = SOURCES["1979"];

export function lectionarySourceFor(
  edition: CalendarEdition,
): OfficeLectionarySource {
  return SOURCES[edition];
}
