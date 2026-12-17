import { Platform, ScrollView } from "react-native";
import {
  OFFICE_EDITION_LABELS,
  OfficeHeader,
} from "../components/office/OfficeHeader";
import { OfficeView } from "../components/office/OfficeView";
import type { TabId } from "../components/shell/OfficeTabs";
import type { CalendarDate } from "../lib/calendar/types";
import type { OfficeDocument } from "../lib/office/types";

const IS_WEB = Platform.OS === "web";

type TodayScreenProps = {
  date: CalendarDate;
  tab: TabId;
  onTabChange: (tab: TabId) => void;
  document: OfficeDocument;
  showRubrics: boolean;
  showSpeakers: boolean;
  controlsInRail: boolean;
  toggleZen: () => void;
};

export function TodayScreen({
  document,
  showRubrics,
  showSpeakers,
  controlsInRail,
  toggleZen,
}: TodayScreenProps) {
  // the incoming document is always the composed 1979 office; IE routes to its
  // own renderer in pageChrome and must never land on this screen
  const inner = (
    <>
      <OfficeHeader
        officeName={document.officeName}
        date={document.date}
        title={document.entryTitle}
        editionLabel={OFFICE_EDITION_LABELS["1979"]}
        titleBelowEdition
        onLongPress={toggleZen}
        showActions={!controlsInRail}
        showLectionaryChip={
          document.office === "morning-rite-one" ||
          document.office === "morning-rite-two" ||
          document.office === "evening-rite-one" ||
          document.office === "evening-rite-two"
        }
      />
      <OfficeView
        document={document}
        showRubrics={showRubrics}
        showSpeakers={showSpeakers}
        controlsInRail={controlsInRail}
      />
    </>
  );

  if (IS_WEB) return inner;
  return <ScrollView>{inner}</ScrollView>;
}
