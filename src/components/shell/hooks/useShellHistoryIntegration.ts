import { type MutableRefObject, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import type { HistorySnapshot } from "../../../context/HistoryContext";
import { isCalendarEdition } from "../../../lib/calendar/tradition";
import type {
  CalendarDate,
  CalendarEdition,
} from "../../../lib/calendar/types";
import {
  createHistoryController,
  type HistoryController,
} from "../../../lib/navigation/history";
import {
  buildPathForState,
  getBasePath,
} from "../../../lib/navigation/urlState";
import type { SettingsSectionId } from "../../../lib/settings";
import { markHistoryStep, type TabId } from "../model/shellUtils";
import type { ModalType, PageId } from "../Sidebar";

export function useShellHistoryIntegration(args: {
  page: PageId;
  setPage: (p: PageId) => void;
  date: CalendarDate;
  setDate: (d: CalendarDate) => void;
  lectionaryDate: CalendarDate;
  setLectionaryDate: (d: CalendarDate) => void;
  calendarDate: CalendarDate;
  setCalendarDate: (d: CalendarDate) => void;
  tab: TabId;
  setTab: (t: TabId) => void;
  edition: CalendarEdition;
  setEdition: (e: CalendarEdition) => void;
  modal: ModalType | null;
  modalRef: MutableRefObject<ModalType | null>;
  setModal: (m: ModalType | null) => void;
  setSettingsSection: (s: SettingsSectionId | null) => void;
  mobileOpen: boolean;
  mobileOpenRef: MutableRefObject<boolean>;
  setMobileOpen: (v: boolean) => void;
  isMobile: boolean;
  setReading: (r: string | null) => void;
  scrollToTop: () => void;
}) {
  const {
    page,
    setPage,
    date,
    setDate,
    lectionaryDate,
    setLectionaryDate,
    calendarDate,
    setCalendarDate,
    tab,
    setTab,
    edition,
    setEdition,
    modal,
    modalRef,
    setModal,
    setSettingsSection,
    mobileOpen,
    mobileOpenRef,
    setMobileOpen,
    setReading,
    scrollToTop,
  } = args;

  // browser history integration: one controller for the whole shell. only
  // web has a history to drive; native builds get a null (no-op) provider.
  const [historyController] =
    useState<HistoryController<HistorySnapshot> | null>(() => {
      if (Platform.OS !== "web") return null;
      const seedUrl = window.location.href;
      return createHistoryController<HistorySnapshot>({
        addEventListener: (type, cb) => window.addEventListener(type, cb),
        removeEventListener: (type, cb) => window.removeEventListener(type, cb),
        history: window.history,
        seedUrl,
        buildUrl: (state) => {
          const basePath = getBasePath(new URL(seedUrl).pathname);
          const url = new URL(window.location.href);
          const built = buildPathForState(state);
          url.pathname = basePath + built.pathname;
          url.search = built.search;
          return url.toString();
        },
      });
    });

  // the controller's getters must read the latest committed value, not a
  // closure captured at registration time; these refs update each render
  const pageRef = useRef(page);
  pageRef.current = page;
  const dateRef = useRef(date);
  dateRef.current = date;
  const lectionaryDateRef = useRef(lectionaryDate);
  lectionaryDateRef.current = lectionaryDate;
  const calendarDateRef = useRef(calendarDate);
  calendarDateRef.current = calendarDate;
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const editionRef = useRef(edition);
  editionRef.current = edition;

  // web only: the JSON of the current top-of-history entry when it is the
  // drawer's own record (see the record effect below). kept so re-opening
  // the drawer without navigating in between never stacks another entry.
  const drawerRecord = useRef<string | null>(null);

  // web only: reify the drawer-opening as its own history step, so the
  // system back button has an entry to pop even at the app root (where back
  // would otherwise leave the PWA instead of hiding the drawer). the
  // existing onRestored handler closes the drawer as soon as that entry is
  // popped, and resets drawerRecord so a later open records again.
  useEffect(() => {
    if (!historyController || !mobileOpen) return;
    const top = JSON.stringify(window.history.state ?? null) ?? null;
    if (top === drawerRecord.current) return;
    historyController.record();
    drawerRecord.current = markHistoryStep("drawer");
  }, [mobileOpen, historyController]);

  // modals are transient chrome and should not create history/URL steps.

  // whenever the drawer closes while its recorded step is still the top of
  // history, consume that step via history.back() so Back behaves exactly as
  // if the drawer never opened. a dismiss (swipe, backdrop, hide button) only
  // hides the drawer, leaving its step behind the phantom entry: popping it
  // here keeps Back from stopping on a phantom drawer step. a system Back
  // that already popped the step clears drawerRecord in onRestored first, so
  // this never double-consumes.
  useEffect(() => {
    if (mobileOpen) return;
    if (modal) return;
    if (!historyController || !drawerRecord.current) return;
    const top = JSON.stringify(window.history.state ?? null) ?? null;
    if (top !== drawerRecord.current) {
      drawerRecord.current = null;
      return;
    }
    drawerRecord.current = null;
    window.history.back();
  }, [mobileOpen, modal, historyController]);

  useEffect(() => {
    if (!historyController) return;
    const offPage = historyController.register(
      "page",
      () => pageRef.current,
      (v) => setPage(v),
    );
    const offDate = historyController.register(
      "date",
      () => dateRef.current,
      (v) => setDate(v),
    );
    const offLectionaryDate = historyController.register(
      "lectionaryDate",
      () => lectionaryDateRef.current,
      (v) => setLectionaryDate(v),
    );
    const offCalendarDate = historyController.register(
      "calendarDate",
      () => calendarDateRef.current,
      (v) => setCalendarDate(v),
    );
    const offTab = historyController.register(
      "tab",
      () => tabRef.current,
      (v) => setTab(v),
    );
    const offEdition = historyController.register(
      "edition",
      () => editionRef.current,
      (v) => {
        if (isCalendarEdition(v)) setEdition(v);
      },
    );
    const offRestored = historyController.onRestored((entry, changed) => {
      // a history navigation must never leave transient chrome open over a
      // different page: the mobile drawer closes, and any modal clears. a pop
      // that changes no snapshot field undoes a transient step instead, so the
      // reading and scroll stay put
      if (!changed) {
        if (modalRef.current) {
          setModal(null);
          setSettingsSection(null);
          return;
        }
        if (mobileOpenRef.current) setMobileOpen(false);
        drawerRecord.current = null;
        return;
      }
      // SAFETY: restore entries are partial history snapshots keyed by registered field names
      const restoredPage = (entry as { page?: unknown }).page;
      const pageChanged =
        restoredPage !== undefined && restoredPage !== pageRef.current;
      drawerRecord.current = null;
      setMobileOpen(false);
      setModal(null);
      setSettingsSection(null);
      if (pageChanged) {
        setReading(null);
        scrollToTop();
      }
    });
    historyController.start();
    // sync the initial URL once all fields are registered; the timeout
    // wins over expo-router's own mount-time URL normalization
    const syncUrl = () =>
      historyController.replace({
        page: pageRef.current,
        tab: tabRef.current,
        date: dateRef.current,
        lectionaryDate: lectionaryDateRef.current,
        calendarDate: calendarDateRef.current,
        edition: editionRef.current,
      });
    syncUrl();
    const syncTimer = setTimeout(syncUrl, 0);
    return () => {
      clearTimeout(syncTimer);
      offPage();
      offDate();
      offLectionaryDate();
      offCalendarDate();
      offTab();
      offEdition();
      offRestored();
      historyController.stop();
    };
  }, [
    historyController,
    scrollToTop,
    setPage,
    setDate,
    setLectionaryDate,
    setCalendarDate,
    setTab,
    setEdition,
    setModal,
    setSettingsSection,
    setMobileOpen,
    setReading,
    modalRef,
    mobileOpenRef,
  ]);

  return historyController;
}
