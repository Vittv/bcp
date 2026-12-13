import type { OfficeLectionarySource } from "../../office/lectionarySource";
import { entryForDay, entryForEvening } from "./lectionary";

/**
 * the office's own Daily Office Lectionary: the printed entry for the date,
 * with the appointed Eve evenings keeping their own readings.
 */
export const officeSource: OfficeLectionarySource = {
  label: "1979",
  isDefault: true,
  entry({ slot, office, evening }) {
    const eveningSpecial = evening ? entryForEvening(slot) : undefined;
    if (eveningSpecial) return eveningSpecial;
    return office.rite === null ? undefined : entryForDay(slot);
  },
};
