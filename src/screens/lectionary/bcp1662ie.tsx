import type { CalendarDate } from "../../lib/calendar/types";
import { Lectionary1662Screen, type OfficeLabels } from "./bcp1662";

const OFFICE_LABEL_IE: OfficeLabels = {
  morning: "Morning",
  evening: "Evening",
};

/** the IE prints the 1662 appointments with its own office labels. */
export function Lectionary1662ieScreen({ date }: { date: CalendarDate }) {
  return <Lectionary1662Screen date={date} officeLabels={OFFICE_LABEL_IE} />;
}
