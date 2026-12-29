import type { ComponentType } from "react";

import { useEdition } from "../../context/EditionContext";
import type { CalendarDate, CalendarEdition } from "../../lib/calendar/types";
import { Lectionary1662Screen } from "./bcp1662";
import { Lectionary1662ieScreen } from "./bcp1662ie";
import { Lectionary1928Screen } from "./bcp1928";
import { Lectionary1962Screen } from "./bcp1962";
import { Lectionary1979Screen } from "./bcp1979";

type LectionaryScreenProps = { date: CalendarDate };

// one screen per edition, the office's own included; the IE shares the 1662
// rendering through a thin wrapper.
const SCREENS: Record<CalendarEdition, ComponentType<LectionaryScreenProps>> = {
  "1979": Lectionary1979Screen,
  "1928": Lectionary1928Screen,
  "1662": Lectionary1662Screen,
  "1662ie": Lectionary1662ieScreen,
  "1962": Lectionary1962Screen,
};

export function LectionaryScreen({ date }: LectionaryScreenProps) {
  const { edition } = useEdition();
  const Screen = SCREENS[edition];
  return <Screen date={date} />;
}
