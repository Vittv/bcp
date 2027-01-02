import type { ReactNode } from "react";
import { Text, View } from "react-native";
import type { BcpEdition } from "../../../context/EditionContext";
import type { CalendarDate } from "../../../lib/calendar/types";
import {
  type Bcp1662ComposedOffice,
  officeDocument,
} from "../../../lib/content/bcp1662";
import {
  type Bcp1662ieComposedOffice,
  composeBcp1662ieLitany,
} from "../../../lib/content/bcp1662ie";
import { composeBcp1928Litany } from "../../../lib/content/bcp1928";
import { composeBcp1928FamilyPrayer } from "../../../lib/content/bcp1928/familyPrayer";
import {
  type Bcp1962ComposedOffice,
  composeBcp1962Compline,
  composeBcp1962FamilyPrayer,
  composeBcp1962Litany,
  composeBcp1962Noonday,
  officeDocument as officeDocument1962,
} from "../../../lib/content/bcp1962";
import { composeBcp1979Litany } from "../../../lib/content/litany";
import type { EditionOfficeDocument } from "../../../lib/content/officeDocument";
import type { OfficeDocument, OfficeRite } from "../../../lib/office/types";
import { BibleBar, BibleReaderScreen } from "../../../screens/bible-reader";
import { CalendarScreen } from "../../../screens/calendar";
import { LectionaryBar, LectionaryScreen } from "../../../screens/lectionary";
import {
  CanticlesBar,
  CanticlesScreen,
  CollectsBar,
  CollectsScreen,
  LesserFeastsBar,
  LesserFeastsScreen,
  ProverbsBar,
  ProverbsScreen,
  PsalmsBar,
  PsalmsScreen,
  PsalterBar,
  PsalterScreen,
  SaintsBar,
  SaintsScreen,
} from "../../../screens/reference";
import { TodayScreen } from "../../../screens/TodayScreen";
import { Bcp1662ieOfficeView } from "../../office/Bcp1662ieOfficeView";
import { Bcp1662OfficeView } from "../../office/Bcp1662OfficeView";
import { Bcp1928OfficeView } from "../../office/Bcp1928OfficeView";
import { Bcp1962LitanyView, LitanyView } from "../../office/Bcp1962LitanyView";
import { Bcp1962OfficeView } from "../../office/Bcp1962OfficeView";
import { OfficeTabs } from "../OfficeTabs";
import type { PageId } from "../Sidebar";
import {
  is1662ieOfficeTab,
  is1662OfficeTab,
  is1962OfficeTab,
  type TabId,
  today,
} from "./shellUtils";

export type AuxRowContext = {
  page: PageId;
  sidebarShowButton: ReactNode;
  tab: TabId;
  handleTabChange: (t: TabId) => void;
  showRubrics: boolean;
  setShowRubrics: (update: boolean | ((prev: boolean) => boolean)) => void;
  showSpeakers: boolean;
  setShowSpeakers: (update: boolean | ((prev: boolean) => boolean)) => void;
  devotions: boolean;
  setDevotions: (v: boolean) => void;
  rite: OfficeRite;
  setRite: (r: OfficeRite) => void;
  isMobile: boolean;
  date: CalendarDate;
  pickDate: (date: CalendarDate) => void;
  lectionaryDate: CalendarDate;
  stepLectionary: (delta: number) => void;
  resetLectionaryDate: () => void;
  tocOpen: boolean;
  onToggleToc: () => void;
};

export function renderAuxRow(ctx: AuxRowContext): ReactNode {
  const {
    page,
    sidebarShowButton,
    tab,
    handleTabChange,
    showRubrics,
    setShowRubrics,
    showSpeakers,
    setShowSpeakers,
    devotions,
    setDevotions,
    rite,
    setRite,
    isMobile,
    date,
    pickDate,
    lectionaryDate,
    stepLectionary,
    resetLectionaryDate,
    tocOpen,
    onToggleToc,
  } = ctx;

  switch (page) {
    case "psalms":
      return <PsalmsBar leading={sidebarShowButton} />;
    case "psalter":
      return <PsalterBar leading={sidebarShowButton} />;
    case "canticles":
      return <CanticlesBar leading={sidebarShowButton} />;
    case "collects":
      return <CollectsBar leading={sidebarShowButton} />;
    case "saints":
      return <SaintsBar leading={sidebarShowButton} />;
    case "lesser-feasts":
      return <LesserFeastsBar leading={sidebarShowButton} />;
    case "proverbs":
      return <ProverbsBar leading={sidebarShowButton} />;
    case "old-testament":
    case "new-testament":
    case "apocrypha":
      return <BibleBar leading={sidebarShowButton} />;
    case "today":
      return (
        <OfficeTabs
          leading={sidebarShowButton}
          active={tab}
          onSelect={handleTabChange}
          date={date}
          onPickDate={pickDate}
          showRubrics={showRubrics}
          onToggleRubrics={() => setShowRubrics((v) => !v)}
          showSpeakers={showSpeakers}
          onToggleSpeakers={() => setShowSpeakers((v) => !v)}
          devotions={devotions}
          onToggleDevotions={() => setDevotions(!devotions)}
          rite={rite}
          onRiteChange={setRite}
          isMobile={isMobile}
          tocOpen={tocOpen}
          onToggleToc={onToggleToc}
        />
      );
    case "lectionary":
      return (
        <LectionaryBar
          leading={sidebarShowButton}
          isToday={(() => {
            const n = today();
            return (
              n.year === lectionaryDate.year &&
              n.month === lectionaryDate.month &&
              n.day === lectionaryDate.day
            );
          })()}
          onPrevDate={() => stepLectionary(-1)}
          onNextDate={() => stepLectionary(1)}
          onToday={resetLectionaryDate}
        />
      );
    default:
      return null;
  }
}

export type ContentContext = {
  page: PageId;
  date: CalendarDate;
  tab: TabId;
  rite: OfficeRite;
  devotions: boolean;
  handleTabChange: (t: TabId) => void;
  document: OfficeDocument;
  edition: BcpEdition;
  bcp1662TodayDoc: Bcp1662ComposedOffice | null;
  bcp1662TodayLoading: boolean;
  bcp1662ieTodayDoc: Bcp1662ieComposedOffice | null;
  bcp1662ieTodayLoading: boolean;
  bcp1962TodayDoc: Bcp1962ComposedOffice | null;
  bcp1962TodayLoading: boolean;
  bcp1928TodayDoc: EditionOfficeDocument | null;
  bcp1928TodayLoading: boolean;
  showRubrics: boolean;
  showSpeakers: boolean;
  sidebarShowButton: ReactNode;
  lectionaryDate: CalendarDate;
  calendarDate: CalendarDate;
  onCalendarDateChange: (d: CalendarDate) => void;
  isMobile: boolean;
  fontScale: number;
  reportScroll: (pct: number) => void;
  toggleZen: () => void;
  lordsPrayerStyle: "default" | "traditional" | "contemporary";
};

export function renderContent(ctx: ContentContext): ReactNode {
  const {
    page,
    date,
    tab,
    rite,
    devotions,
    handleTabChange,
    document,
    edition,
    bcp1662TodayDoc,
    bcp1662TodayLoading,
    bcp1662ieTodayDoc,
    bcp1662ieTodayLoading,
    bcp1962TodayDoc,
    bcp1962TodayLoading,
    bcp1928TodayDoc,
    bcp1928TodayLoading,
    showRubrics,
    showSpeakers,
    sidebarShowButton,
    lectionaryDate,
    calendarDate,
    onCalendarDateChange,
    isMobile,
    fontScale,
    reportScroll,
    toggleZen,
    lordsPrayerStyle,
  } = ctx;

  switch (page) {
    case "today":
      if (edition === "1979" && tab === "litany") {
        return (
          <LitanyView
            doc={composeBcp1979Litany(date, { lordsPrayerStyle })}
            edition="1979"
            showRubrics={showRubrics}
            showSpeakers={showSpeakers}
          />
        );
      }
      if (edition === "1962" && devotions) {
        return (
          <Bcp1962OfficeView
            doc={officeDocument1962(
              composeBcp1962FamilyPrayer(
                tab === "litany" ? "morning" : tab,
                date,
                lordsPrayerStyle,
              ),
            )}
            showRubrics={showRubrics}
            showSpeakers={showSpeakers}
          />
        );
      }
      if (edition === "1962") {
        if (tab === "litany") {
          return (
            <Bcp1962LitanyView
              doc={composeBcp1962Litany(date, { lordsPrayerStyle })}
              showRubrics={showRubrics}
              showSpeakers={showSpeakers}
            />
          );
        }
        if (tab === "noonday" || tab === "compline") {
          return (
            <Bcp1962OfficeView
              doc={officeDocument1962(
                tab === "noonday"
                  ? composeBcp1962Noonday(date, lordsPrayerStyle)
                  : composeBcp1962Compline(date, lordsPrayerStyle),
              )}
              showRubrics={showRubrics}
              showSpeakers={showSpeakers}
            />
          );
        }
        if (!is1962OfficeTab(tab)) {
          return (
            <View>
              <Text style={{ opacity: 0.7 }}>
                This office is not yet available in the 1962 Book of Common
                Prayer.
              </Text>
            </View>
          );
        }
        if (bcp1962TodayLoading && !bcp1962TodayDoc) {
          return (
            <View>
              <Text style={{ opacity: 0.7 }}>Composing office…</Text>
            </View>
          );
        }
        if (!bcp1962TodayDoc) return null;
        return (
          <Bcp1962OfficeView
            doc={officeDocument1962(bcp1962TodayDoc)}
            showRubrics={showRubrics}
            showSpeakers={showSpeakers}
          />
        );
      }
      if (edition === "1662") {
        if (!is1662OfficeTab(tab)) {
          return (
            <View>
              <Text style={{ opacity: 0.7 }}>
                This office is not yet available in the 1662 Book of Common
                Prayer.
              </Text>
            </View>
          );
        }
        if (bcp1662TodayLoading && !bcp1662TodayDoc) {
          return (
            <View>
              <Text style={{ opacity: 0.7 }}>Composing office…</Text>
            </View>
          );
        }
        if (!bcp1662TodayDoc) return null;
        return (
          <Bcp1662OfficeView
            doc={officeDocument(bcp1662TodayDoc)}
            showRubrics={showRubrics}
            showSpeakers={showSpeakers}
          />
        );
      }
      if (edition === "1928" && devotions) {
        if (tab !== "morning" && tab !== "evening") {
          return (
            <View>
              <Text style={{ opacity: 0.7 }}>
                This office is not yet available in the 1928 Book of Common
                Prayer.
              </Text>
            </View>
          );
        }
        return (
          <Bcp1928OfficeView
            doc={composeBcp1928FamilyPrayer(tab, date, lordsPrayerStyle)}
            showRubrics={showRubrics}
            showSpeakers={showSpeakers}
          />
        );
      }
      if (edition === "1928") {
        if (tab === "litany") {
          return (
            <LitanyView
              doc={composeBcp1928Litany(date, { lordsPrayerStyle })}
              edition="1928"
              showRubrics={showRubrics}
              showSpeakers={showSpeakers}
            />
          );
        }
        if (tab !== "morning" && tab !== "evening") {
          return (
            <View>
              <Text style={{ opacity: 0.7 }}>
                This office is not yet available in the 1928 Book of Common
                Prayer.
              </Text>
            </View>
          );
        }
        if (bcp1928TodayLoading && !bcp1928TodayDoc) {
          return (
            <View>
              <Text style={{ opacity: 0.7 }}>Composing office…</Text>
            </View>
          );
        }
        if (!bcp1928TodayDoc) return null;
        return (
          <Bcp1928OfficeView
            doc={bcp1928TodayDoc}
            showRubrics={showRubrics}
            showSpeakers={showSpeakers}
          />
        );
      }
      if (edition === "1662ie") {
        if (!is1662ieOfficeTab(tab)) return null;
        if (tab === "litany") {
          return (
            <LitanyView
              doc={composeBcp1662ieLitany(date)}
              edition="1662ie"
              showRubrics={showRubrics}
              showSpeakers={showSpeakers}
            />
          );
        }
        if (bcp1662ieTodayLoading && !bcp1662ieTodayDoc) {
          return (
            <View>
              <Text style={{ opacity: 0.7 }}>Composing office…</Text>
            </View>
          );
        }
        if (!bcp1662ieTodayDoc) return null;
        return (
          <Bcp1662ieOfficeView
            doc={bcp1662ieTodayDoc}
            showRubrics={showRubrics}
            showSpeakers={showSpeakers}
          />
        );
      }
      return (
        <TodayScreen
          key={`${date.year}-${date.month}-${date.day}-${tab}-${rite}-${devotions ? "dev" : "full"}`}
          date={date}
          tab={tab}
          onTabChange={handleTabChange}
          document={document}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
          toggleZen={toggleZen}
        />
      );
    case "calendar":
      return (
        <CalendarScreen
          leading={sidebarShowButton}
          date={calendarDate}
          onDateChange={onCalendarDateChange}
        />
      );
    case "lectionary":
      return <LectionaryScreen date={lectionaryDate} />;
    case "psalms":
      return (
        <PsalmsScreen
          isMobile={isMobile}
          fontScale={fontScale}
          onScrollProgress={reportScroll}
        />
      );
    case "psalter":
      return (
        <PsalterScreen
          isMobile={isMobile}
          fontScale={fontScale}
          onScrollProgress={reportScroll}
        />
      );
    case "canticles":
      return (
        <CanticlesScreen
          isMobile={isMobile}
          fontScale={fontScale}
          onScrollProgress={reportScroll}
        />
      );
    case "collects":
      return (
        <CollectsScreen
          isMobile={isMobile}
          fontScale={fontScale}
          onScrollProgress={reportScroll}
        />
      );
    case "saints":
      return (
        <SaintsScreen
          isMobile={isMobile}
          fontScale={fontScale}
          onScrollProgress={reportScroll}
        />
      );
    case "lesser-feasts":
      return (
        <LesserFeastsScreen
          isMobile={isMobile}
          fontScale={fontScale}
          onScrollProgress={reportScroll}
        />
      );
    case "proverbs":
      return (
        <ProverbsScreen
          isMobile={isMobile}
          fontScale={fontScale}
          onScrollProgress={reportScroll}
        />
      );
    case "old-testament":
    case "new-testament":
    case "apocrypha":
      return (
        <BibleReaderScreen
          isMobile={isMobile}
          fontScale={fontScale}
          onScrollProgress={reportScroll}
        />
      );
    default:
      return null;
  }
}
