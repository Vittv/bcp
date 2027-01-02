import * as Print from "expo-print";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Platform, Pressable, View } from "react-native";
import { litanyOutline } from "../../components/office/litanyOutline";
import { OfficeControlHostProvider } from "../../components/office/OfficeControlHost";
import { OfficePrintButton } from "../../components/office/OfficeHeader";
import { OfficeSectionHighlightProvider } from "../../components/office/OfficeSectionHighlight";
import {
  OfficeRail,
  RAIL_COLUMN,
} from "../../components/office/rail/OfficeRail";
import { OfficeTocBar } from "../../components/office/rail/OfficeTocBar";
import {
  readRailOpen,
  writeRailOpen,
} from "../../components/office/rail/railStorage";
import { TocChip } from "../../components/office/rail/TocChip";
import { SaintPopoverProvider } from "../../components/office/SaintPopover";
import { registerEsc } from "../../components/shell/AppModal";
import { PullChevron } from "../../components/shell/Chevron";
import { type HintHandle, HintLayer } from "../../components/shell/HintLayer";
import { SidebarIcon } from "../../components/shell/Icon";
import type { PageId, SidebarDetail } from "../../components/shell/Sidebar";
import { Sidebar } from "../../components/shell/Sidebar";
import { Tooltip } from "../../components/shell/Tooltip";
import { useAutoscroll } from "../../components/shell/useAutoscroll";
import {
  BibleProvider,
  openingRef,
  pageForBook,
  savedPositions,
  setBiblePendingRef,
  type Testament,
} from "../../context/BibleContext";
import { useEdition } from "../../context/EditionContext";
import {
  HistoryProvider,
  type HistorySnapshot,
} from "../../context/HistoryContext";
import {
  type NavigateToRef,
  NavigationContext,
} from "../../context/NavigationContext";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { PaletteProvider } from "../../context/PaletteContext";
import { useTheme } from "../../context/ThemeContext";
import { useTranslation } from "../../context/TranslationContext";
import {
  addDays,
  colorFor,
  daysUntilNextSeason,
  resolve,
  seasonFor,
} from "../../lib/calendar";
import {
  bcp1662CycleLabel,
  bcp1662ShortCycleLabel,
  resolveBcp1662Observance,
} from "../../lib/calendar/bcp1662";
import {
  bcp1962CycleLabel,
  bcp1962ShortCycleLabel,
  resolveBcp1962Observance,
} from "../../lib/calendar/bcp1962";
import {
  upcomingHolyDayForTradition,
  upcomingLesserFeastForTradition,
} from "../../lib/calendar/feastsByTradition";
import {
  holyDaySlugForKey,
  holyDaySlugForName,
} from "../../lib/calendar/holyDaySlug";
import { traditionForEdition } from "../../lib/calendar/tradition";
import type { CalendarDate } from "../../lib/calendar/types";
import { officeDocument as officeDocument1662 } from "../../lib/content/bcp1662";
import { composeBcp1662ieLitany } from "../../lib/content/bcp1662ie";
import {
  composeBcp1928FamilyPrayer,
  composeBcp1928Litany,
} from "../../lib/content/bcp1928";
import {
  composeBcp1962Compline,
  composeBcp1962FamilyPrayer,
  composeBcp1962Litany,
  composeBcp1962Noonday,
  officeDocument as officeDocument1962,
} from "../../lib/content/bcp1962";
import { composeBcp1979Litany } from "../../lib/content/litany";
import { prefetchAllScripture } from "../../lib/content/prefetchScripture";
import { psalterDayForDate } from "../../lib/content/psalterDays";
import {
  IS_LINUX_CHROMIUM,
  IS_TAURI,
  IS_WINDOWS_TAURI,
} from "../../lib/desktop";
import { CHROME_FONT } from "../../lib/fonts";
import { registerPageStepper } from "../../lib/input/sequenceNav";
import { registerOpenPrintView } from "../../lib/modalBridge";
import { parsePathUrl as parseLocationUrl } from "../../lib/navigation/urlState";
import { composeOffice } from "../../lib/office";
import { dailyOfficeId } from "../../lib/office/daily";
import { DEFAULT_PREFS } from "../../lib/office/types";
import { SurfaceToneProvider } from "../../lib/theme/surfaceTone";
import {
  defineThemedStyles,
  useThemedStyles,
  useThemeVar,
} from "../../lib/theme/themedStyles";
import { DEFAULT_THEME } from "../../lib/theme/themes";
import { stepFontSize } from "../../lib/typography/sizes";
import { useAppVersion } from "../../lib/version";
import { useViewport, WIDTH_MOBILE } from "../../lib/viewport";
import { ReferenceProvider } from "../../screens/reference";
import { PaletteHost } from "../../screens/reference/PaletteHost";
import { AutoscrollGlyph } from "./components/AutoscrollGlyph";
import { useDiscordPresence } from "./hooks/useDiscordPresence";
import { useDrawerLayer } from "./hooks/useDrawerLayer";
import { useScrollTracking } from "./hooks/useScrollTracking";
import { useShellHistoryIntegration } from "./hooks/useShellHistoryIntegration";
import { useShellKeyboard } from "./hooks/useShellKeyboard";
import { useShellModalFlow } from "./hooks/useShellModalFlow";
import { useTraditionOfficeDocs } from "./hooks/useTraditionOfficeDocs";
import { useWindowControlPrefs } from "./hooks/useWindowControlPrefs";
import { rollOfficeDate, sameCalendarDay } from "./model/officeDate";
import {
  nextOfficeChange,
  officeForHourByEdition,
} from "./model/officeForHour";
import { renderAuxRow, renderContent } from "./model/pageChrome";
import {
  ensureSidebarAnimStyle,
  holyDayCountdown,
  IS_WEB,
  isReferencePage,
  isShellStateStale,
  loadShellState,
  OFFICE_LABEL,
  OFFICE_LABEL_1662,
  OFFICE_LABEL_1662IE,
  OFFICE_LABEL_1928,
  OFFICE_LABEL_1962,
  saveShellState,
  type TabId,
  today,
  u,
} from "./model/shellUtils";
import { DEVOTIONS } from "./OfficeTabs";
import { OfflineChip } from "./OfflineChip";
import { PrintView } from "./PrintView";
import { ScriptureLoadingBar } from "./ScriptureLoadingBar";
import { StatusBar } from "./StatusBar";
import { TopBar } from "./TopBar";
import { UpdateBanner } from "./UpdateBanner";
import { ZenHint } from "./ZenHint";

export function Shell() {
  const {
    fontScale,
    fontPx,
    setFontPx,
    uiScale,
    tokens,
    mode,
    theme,
    setMode,
    setTheme,
  } = useTheme();
  const { edition, setEdition } = useEdition();
  const styles = useThemedStyles(shellStyles);
  const v = useThemeVar();
  const [printView, setPrintView] = useState(false);
  const [printFontPx, setPrintFontPx] = useState(fontPx);
  const appFontPxRef = useRef(fontPx);
  const fontPxRef = useRef(fontPx);
  fontPxRef.current = fontPx;
  const appModeRef = useRef(mode);
  const appThemeRef = useRef(theme);
  const modeRef = useRef(mode);
  const themeRef = useRef(theme);
  modeRef.current = mode;
  themeRef.current = theme;
  const printHistoryPushedRef = useRef(false);
  // anchors the show-sidebar tooltip to its button in the aux strip
  const showSidebarBtnRef = useRef<View>(null);

  const closePrintView = useCallback(() => {
    setFontPx(appFontPxRef.current);
    setPrintView(false);
  }, [setFontPx]);

  useEffect(() => {
    registerOpenPrintView(() => {
      appFontPxRef.current = fontPxRef.current;
      setPrintFontPx(fontPxRef.current);
      setPrintView(true);
      if (IS_WEB) {
        window.history.pushState(
          { ...window.history.state, __bcpPrint: true },
          "",
        );
        printHistoryPushedRef.current = true;
      }
    });
    return () => registerOpenPrintView(null);
  }, []);

  useEffect(() => {
    if (!printView || !IS_WEB) return;
    const before = () => {
      appModeRef.current = modeRef.current;
      appThemeRef.current = themeRef.current;
      setMode("light");
      setTheme(DEFAULT_THEME);
    };
    const after = () => {
      setMode(appModeRef.current);
      setTheme(appThemeRef.current);
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [printView, setMode, setTheme]);

  useEffect(() => {
    if (!printView || !IS_WEB) return;
    const onPop = () => {
      if (!printHistoryPushedRef.current) return;
      // SAFETY: history.state is app-controlled; we only read our optional boolean marker.
      const state = window.history.state as { __bcpPrint?: boolean } | null;
      if (state?.__bcpPrint) return;
      printHistoryPushedRef.current = false;
      setFontPx(appFontPxRef.current);
      setPrintView(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [printView, setFontPx]);

  useEffect(() => {
    if (!printView || !IS_WEB) return;
    const onKey = (e: KeyboardEvent) => {
      const isBack =
        e.key === "Escape" ||
        (e.altKey && e.key === "ArrowLeft") ||
        (e.metaKey && e.key === "[");
      if (isBack) {
        e.preventDefault();
        e.stopPropagation();
        closePrintView();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [printView, closePrintView]);

  useEffect(() => {
    if (Platform.OS === "web") ensureSidebarAnimStyle();
  }, []);

  // keep all scripture chunks cached for full offline use, without blocking startup
  useEffect(() => {
    if (Platform.OS !== "web") return;
    if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window)
      return;
    const run = () => {
      void prefetchAllScripture();
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(run, { timeout: 5000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(run, 1500);
    return () => clearTimeout(id);
  }, []);

  const {
    showRubrics,
    setShowRubrics,
    showSpeakers,
    setShowSpeakers,
    showSections,
    devotions,
    setDevotions,
    rite,
    setRite,
    resetChoicesDaily,
    customizationFor,
    lectionaryForEdition,
    lordsPrayerStyle,
  } = useOfficeSettings();
  const [savedShell] = useState(() => loadShellState());
  const shellStale = !savedShell || isShellStateStale(savedShell);
  const resetOfficeState = resetChoicesDaily && shellStale;
  const [urlSeed] = useState(() => {
    if (typeof window === "undefined") {
      // SAFETY: SSR/native fallback; fields are all optional
      return {} as {
        page?: PageId;
        tab?: TabId;
        date?: CalendarDate;
        lectionaryDate?: CalendarDate;
        calendarDate?: CalendarDate;
        psalm?: number;
        psalterDay?: number;
        proverb?: number;
        saint?: string;
        lesserFeast?: string;
        canticle?: string;
        bible?: { abbrev: string; chapter: number };
      };
    }
    const parsed = parseLocationUrl(
      window.location.pathname,
      window.location.search,
    );
    const allowed = new Set([
      "today",
      "calendar",
      "lectionary",
      "psalms",
      "psalter",
      "collects",
      "saints",
      "lesser-feasts",
      "proverbs",
      "canticles",
      "old-testament",
      "new-testament",
      "apocrypha",
    ]);
    // SAFETY: allowed.has narrows to the PageId subset handled here
    const page =
      parsed.page && allowed.has(parsed.page)
        ? (parsed.page as PageId)
        : undefined;
    // SAFETY: UrlTab and TabId are the same string union
    const tab = parsed.tab as TabId | undefined;
    if (
      parsed.bible &&
      (page === "old-testament" ||
        page === "new-testament" ||
        page === "apocrypha")
    ) {
      setBiblePendingRef(parsed.bible);
    }
    return { ...parsed, page, tab };
  });
  const [date, setDate] = useState<CalendarDate>(() => {
    if (urlSeed.date) return urlSeed.date;
    return savedShell && sameCalendarDay(savedShell.date, today())
      ? savedShell.date
      : today();
  });
  // the lectionary keeps its own date, independent of the office date shown
  // on Today; stepping its prev/next/today never touches the global date
  const [lectionaryDate, setLectionaryDate] = useState<CalendarDate>(() => {
    if (urlSeed.lectionaryDate) return urlSeed.lectionaryDate;
    return resetOfficeState ? today() : (savedShell?.lectionaryDate ?? today());
  });
  const [calendarDate, setCalendarDate] = useState<CalendarDate>(() => {
    if (urlSeed.calendarDate) return urlSeed.calendarDate;
    return today();
  });
  // the office follows the clock on every launch; the saved shell state keeps
  // the page and dates, never which office was last read
  const [tab, setTab] = useState<TabId>(() => {
    if (urlSeed.tab) return urlSeed.tab;
    const urlOffice =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("office")
        : null;
    if (
      urlOffice &&
      ["morning", "noonday", "evening", "compline", "litany"].includes(
        urlOffice,
      )
    ) {
      // SAFETY: urlOffice is guarded by the includes check above
      return urlOffice as TabId;
    }
    return officeForHourByEdition(edition, new Date().getHours(), devotions);
  });
  // a reader's tab pick wins until the next change of the office
  const followClock = useRef(true);
  const [page, setPage] = useState<PageId>(() => {
    if (urlSeed.page) return urlSeed.page;
    const urlPage =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("page")
        : null;
    if (urlPage) {
      // SAFETY: urlPage is a string from URLSearchParams; PageId is a union of string literals
      return urlPage as PageId;
    }
    return savedShell?.page ?? "today";
  });
  const shellStateReady = useRef(false);
  useEffect(() => {
    if (!shellStateReady.current) {
      shellStateReady.current = true;
      return;
    }
    saveShellState({ page, date, lectionaryDate });
  }, [page, date, lectionaryDate]);
  // a page left open past midnight follows the new day, but a date the
  // reader picked stays put
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const now = new Date();
      const previousToday = {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
      };
      const midnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      timer = setTimeout(() => {
        setDate((current) => rollOfficeDate(current, previousToday, today()));
        schedule();
      }, midnight.getTime() - now.getTime());
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);
  // increments on every navigation (including re-entering the same
  // page), so reference searches reset each time a page is entered
  const [navKey, setNavKey] = useState(0);
  // desktop reports the binary version (web the bundled one); it drives both
  // the notes shown and the after-update trigger below
  const appVersion = useAppVersion();
  const [reading, setReading] = useState<string | null>(null);

  // breakpoints follow the space inside the zoom, not the raw window: a large
  // UI scale is equivalent to a narrower screen. native does not zoom.
  const viewport = useViewport();
  const viewportWidth = viewport.width;
  const isMobile = Platform.OS !== "web" || viewport.isMobile;
  // the settings modal is outside the zoom, so its layout follows the raw
  // window rather than the zoomed width
  const settingsMobile =
    Platform.OS !== "web" || viewport.rawWidth < WIDTH_MOBILE;

  const {
    windowControlStyle,
    setWindowControlStyle,
    resolvedWindowControlStyle,
  } = useWindowControlPrefs();
  const { modal, setModal, setSettingsSection, handleOpenModal, modalContent } =
    useShellModalFlow({
      appVersion,
      settingsMobile,
      windowControlStyle,
      setWindowControlStyle,
      changelogVersionStyle: styles.changelogVersion,
    });

  const modalRef = useRef(modal);
  modalRef.current = modal;

  const {
    mobileOpen,
    setMobileOpen,
    mobileOpenRef,
    draggingDrawer,
    drawerRef,
    sidebarVisible,
    openSidebar,
    hideSidebar,
    swipeHandlers,
  } = useDrawerLayer({
    isMobile,
    modal,
  });

  const toggleSidebar = useCallback(() => {
    if (sidebarVisible) hideSidebar();
    else openSidebar();
  }, [sidebarVisible, hideSidebar, openSidebar]);

  // scroll-click (middle button) autoscroll, custom where no native gesture
  // is dependable: the Linux and macOS desktop shells (WebKitGTK, WKWebView
  // have none) and Chromium on Linux. Windows WebView2 and the rest of the
  // web keep their native behaviours.
  const autoscroll = useAutoscroll(
    (IS_TAURI && !IS_WINDOWS_TAURI) || IS_LINUX_CHROMIUM,
  );

  const { scrollRef, reportScroll, handleScroll, scrollToTop } =
    useScrollTracking();
  const hintsRef = useRef<HintHandle>(null);

  const historyController = useShellHistoryIntegration({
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
    isMobile,
    setReading,
    scrollToTop,
  });

  // edition changes (sidebar/settings) should update the URL
  const prevEdition = useRef(edition);
  useEffect(() => {
    if (prevEdition.current === edition) return;
    prevEdition.current = edition;
    if (historyController?.isRestoring()) return;
    historyController?.push({ edition });
  }, [edition, historyController]);

  // the office rolls forward at each daypart boundary, the way the date rolls
  // at midnight; a tab the reader picked holds until the next boundary
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const { minutes } = nextOfficeChange(new Date(), edition, devotions);
      timer = setTimeout(
        () => {
          if (followClock.current) {
            const nextTab = officeForHourByEdition(
              edition,
              new Date().getHours(),
              devotions,
            );
            setTab(nextTab);
            historyController?.replace({ tab: nextTab });
          }
          followClock.current = true;
          schedule();
        },
        minutes * 60_000 + 1000,
      );
    };
    schedule();
    return () => clearTimeout(timer);
  }, [edition, devotions, historyController]);

  const handleTabChange = (t: TabId) => {
    followClock.current = false;
    setTab(t);
    historyController?.push({ tab: t });
    scrollToTop();
  };

  const stepLectionary = (delta: number) => {
    setLectionaryDate((d) => {
      const next = addDays(d, delta);
      historyController?.replace({ lectionaryDate: next });
      return next;
    });
    scrollToTop();
  };

  const resetLectionaryDate = () => {
    const next = today();
    setLectionaryDate(next);
    historyController?.replace({ lectionaryDate: next });
    scrollToTop();
  };

  // arrow/h/l step the lectionary day while its page is active
  useEffect(() => {
    if (page !== "lectionary") return;
    registerPageStepper("lectionary", (delta) => {
      if (delta === 0) return false;
      setLectionaryDate((d) => {
        const next = addDays(d, delta);
        historyController?.replace({ lectionaryDate: next });
        return next;
      });
      scrollToTop();
      return true;
    });
    return () => registerPageStepper("lectionary", null);
  }, [page, scrollToTop, historyController]);

  // one navigation funnel: pushes the history entry, then applies the page
  // change the way every navigation does (fresh search key, cleared reading,
  // drawer + scroll reset)
  const goToPage = useCallback(
    (p: PageId, extra: Partial<HistorySnapshot> = {}) => {
      // query is forced empty so a cross-page entry never carries a live
      // filter: the search starts fresh per navigation (mirrors the navKey
      // reset below) instead of leaking into Forward restores. page-specific
      // fields are cleared so the new page's url reflects only its own state.
      const change = { ...extra, page: p, query: "", bible: null };
      historyController?.push(change);
      setPage(p);
      setNavKey((k) => k + 1);
      setReading(null);
      if (isMobile) setMobileOpen(false);
      scrollToTop();
    },
    [historyController, isMobile, scrollToTop, setMobileOpen],
  );

  const handlePageSelect = (p: PageId) => {
    goToPage(p);
  };

  // the Today date chip steps the same state the n/p hotkeys do, including a
  // history entry so Back restores the previous office day
  const pickDate = (next: CalendarDate) => {
    setDate(next);
    goToPage("today", { date: next });
  };

  const handleNavigateTo = useCallback(
    (target: NavigateToRef | PageId) => {
      if (typeof target === "string") {
        goToPage(target);
        return;
      }
      if (target.bookAbbrev && target.chapter) {
        const page = pageForBook(target.bookAbbrev);
        if (!page) return;
        setBiblePendingRef({
          abbrev: target.bookAbbrev,
          chapter: target.chapter,
        });
        // the snapshot carries the exact ref too, so Back/Forward restore
        // the chapter even though it is applied through the pending-ref path
        goToPage(page, {
          bible: { abbrev: target.bookAbbrev, chapter: target.chapter },
        });
        return;
      }
      const extra: Partial<HistorySnapshot> = {};
      if (target.psalm !== undefined) extra.psalm = target.psalm;
      if (target.psalterDay !== undefined) extra.psalterDay = target.psalterDay;
      if (target.collect !== undefined) extra.collect = target.collect;
      if (target.saint !== undefined) extra.saint = target.saint;
      if (target.lesserFeast !== undefined)
        extra.lesserFeast = target.lesserFeast;
      if (target.proverb !== undefined) extra.proverb = target.proverb;
      if (target.canticle !== undefined) extra.canticle = target.canticle;
      goToPage(target.page, extra);
    },
    [goToPage],
  );

  // the rail opens by default on desktop; mobile starts closed since its
  // version is a full-width bar
  // the rail is a column only while the office keeps its full measure beside
  // it; narrower screens stack it under the sidebar in the same left container
  const sidebarShare =
    sidebarVisible && !isMobile
      ? Math.min(340, Math.max(200, viewportWidth * 0.25))
      : 0;
  const railNarrow =
    isMobile ||
    viewportWidth - sidebarShare <
      736 * Math.max(fontScale, 1) + RAIL_COLUMN + 32;
  // tight non-phone screens stack sidebar and TOC in one left container
  const railStacked = railNarrow && !isMobile;
  const [railOpen, setRailOpen] = useState(() => readRailOpen() ?? !isMobile);
  // phones get a full-screen drawer instead of the column; the drawer is a
  // transient overlay, so it starts closed and is never persisted
  const [tocOpen, setTocOpen] = useState(false);
  // the two mobile overlays never stack: opening one closes the other
  useEffect(() => {
    if (tocOpen) setMobileOpen(false);
  }, [tocOpen, setMobileOpen]);
  useEffect(() => {
    if (mobileOpen) setTocOpen(false);
  }, [mobileOpen]);
  const setRail = (open: boolean) => {
    setRailOpen(open);
    writeRailOpen(open);
  };
  // on tight screens the TOC lives inside the sidebar container, so it only
  // shows when that container is visible
  const railShown = isMobile
    ? tocOpen
    : railStacked
      ? railOpen && sidebarVisible
      : railOpen;
  const toggleRail = () => {
    if (isMobile) {
      setTocOpen((open) => !open);
      return;
    }
    if (railStacked) {
      // TOC lives inside the left container: show both, or hide TOC first
      if (!sidebarVisible || !railOpen) {
        openSidebar();
        setRail(true);
        return;
      }
      setRail(false);
      return;
    }
    setRail(!railOpen);
  };
  // Escape closes the mobile TOC drawer through the shell's layered chain
  useEffect(() => {
    if (!isMobile || !tocOpen) return;
    return registerEsc(() => setTocOpen(false));
  }, [isMobile, tocOpen]);
  // android's back button closes an open drawer before it leaves the app
  useEffect(() => {
    if (!isMobile || (!tocOpen && !mobileOpen)) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (tocOpen) setTocOpen(false);
      else setMobileOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [isMobile, tocOpen, mobileOpen, setMobileOpen]);
  // zen hides every piece of chrome; the keyboard still drives the app
  const [zen, setZen] = useState(false);
  const toggleZen = () => setZen((on) => !on);
  // a short-lived pill says how to leave zen, since it hides every control
  const [zenHint, setZenHint] = useState(false);
  useEffect(() => {
    if (!zen) {
      setZenHint(false);
      return;
    }
    setZenHint(true);
    const timer = setTimeout(() => setZenHint(false), 2200);
    return () => clearTimeout(timer);
  }, [zen]);
  // android's back button leaves zen instead of the app
  useEffect(() => {
    if (!zen || Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setZen(false);
      return true;
    });
    return () => sub.remove();
  }, [zen]);
  // the same step the top bar's A- / A+ buttons take, so the shortcut and
  // the settings slider stay on one value
  const stepFont = (dir: number) => setFontPx(stepFontSize(fontPx, dir));

  const setLectionaryDateSynced = useCallback(
    (v: CalendarDate | ((d: CalendarDate) => CalendarDate)) => {
      setLectionaryDate((prev) => {
        const next = typeof v === "function" ? v(prev) : v;
        historyController?.replace({ lectionaryDate: next });
        return next;
      });
    },
    [historyController],
  );

  useShellKeyboard({
    modal,
    setModal,
    setSettingsSection,
    page,
    date,
    setDate,
    setLectionaryDate: setLectionaryDateSynced,
    goToPage,
    isMobile,
    mobileOpenRef,
    setMobileOpen,
    scrollRef,
    hintsRef,
    toggleSidebar,
    toggleRail,
    toggleZen,
    zen,
    stepFont,
  });

  // the Litany has its own composer in every edition; compose a safe 1979
  // office so the always-run compose below cannot throw on it
  const composeTab = tab === "litany" ? "morning" : tab;
  const officeId = devotions
    ? DEVOTIONS[composeTab]
    : dailyOfficeId(composeTab, rite);
  const lectionaryEdition = lectionaryForEdition(edition);
  const document = composeOffice(date, officeId, {
    ...DEFAULT_PREFS,
    rite,
    personalMode: false,
    showRubrics,
    customization: customizationFor(officeId),
    lectionaryEdition,
    lordsPrayerStyle,
  });

  const {
    bcp1662TodayDoc,
    bcp1662TodayLoading,
    bcp1662ieTodayDoc,
    bcp1662ieTodayLoading,
    bcp1962TodayDoc,
    bcp1962TodayLoading,
    bcp1928TodayDoc,
    bcp1928TodayLoading,
  } = useTraditionOfficeDocs({
    edition,
    page,
    tab,
    date,
    lectionaryEdition,
    lordsPrayerStyle,
  });
  // the app's season context (top bar and status bar) always reflects the
  // real current date, never a date a page happened to be scrolled to; only
  // the Today office body (`document` above) follows the stepped office date
  const season = seasonFor(today());
  const seasonColor = colorFor(today());
  const slot = resolve(today());
  const todayHolyDay = (() => {
    const now = today();
    if (edition === "1979") {
      if (slot.holyDay) return slot.holyDay;
      if (
        slot.day.kind === "special" &&
        !/^[a-z]{3}-\d+$/.test(slot.day.name)
      ) {
        return slot.day.name;
      }
      return null;
    }
    if (edition === "1662" || edition === "1662ie" || edition === "1928") {
      const obs = resolveBcp1662Observance(now);
      const name = obs.holyDay ?? obs.properHolyDayName;
      if (!name) return null;
      return { label: name, slug: holyDaySlugForName(name) };
    }
    if (edition === "1962") {
      const obs = resolveBcp1962Observance(now);
      const key = obs.dayKey;
      if (!key) return null;
      const slug = holyDaySlugForKey(key);
      if (!slug) return null;
      return {
        label: key.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        slug,
      };
    }
    return slot.holyDay ?? (slot.day.kind === "special" ? slot.day.name : null);
  })();
  const cycleLabel =
    edition === "1662ie" || edition === "1662"
      ? bcp1662CycleLabel(today())
      : edition === "1962"
        ? bcp1962CycleLabel(today())
        : null;
  const compactCycleLabel =
    edition === "1662ie" || edition === "1662"
      ? bcp1662ShortCycleLabel(today())
      : edition === "1962"
        ? bcp1962ShortCycleLabel(today())
        : null;
  const { days: daysUntilNext, label: nextSeason } = daysUntilNextSeason(
    today(),
  );

  // the sidebar's per-row trailing info: the office of the hour for Today, the
  // countdown to the next fixed feast on Holy Days and the next lesser feast
  // on its row, and each scripture corpus's own "where reading stopped" on
  // its row. all are read from
  // storage because the bible context is cleared on every navigation, and
  // they are un-memoized so a progress reset cannot leave a stale label behind
  const now = today();
  const nextFeast = upcomingHolyDayForTradition(
    now,
    traditionForEdition(edition),
  );
  // the corpus the reader has selected, so the apocrypha row reads the
  // deuterocanonical corpus's own last place rather than the other one's
  const { apocrypha, translation } = useTranslation();

  useDiscordPresence({
    page,
    tab,
    date,
    lectionaryDate,
    calendarDate,
    edition,
    bibleTranslation: translation,
  });
  const saved = savedPositions(apocrypha);
  // abbreviated, not the full name: the row shares one narrow column with
  // "Old Testament", and "1 Thessalonians 12" is wide enough to push the label
  // into the ellipsis it yields to the detail. the Apocrypha row's own books
  // abbreviate shorter still ("Sir", "Pr Man").
  //
  // with nothing saved it names where the corpus would open, so an untouched
  // row still answers "where would this take me" instead of sitting blank.
  // that is the reader's position either way, since nothing saved means the
  // first chapter is what they would land on
  const readingDetail = (t: Testament): SidebarDetail | undefined => {
    const pos = saved[t] ?? openingRef(t, apocrypha);
    return pos ? { text: `${pos.abbrev} ${pos.chapter}` } : undefined;
  };
  const nextLesserFeast = upcomingLesserFeastForTradition(
    now,
    traditionForEdition(edition),
  );
  const sidebarDetail: Partial<Record<PageId, SidebarDetail>> = {
    today: {
      text: (() => {
        const currentTab = officeForHourByEdition(
          edition,
          new Date().getHours(),
          devotions,
        );
        return edition === "1662ie"
          ? (OFFICE_LABEL_1662IE[currentTab] ?? OFFICE_LABEL[currentTab])
          : edition === "1662"
            ? (OFFICE_LABEL_1662[currentTab] ?? OFFICE_LABEL[currentTab])
            : edition === "1928"
              ? (OFFICE_LABEL_1928[currentTab] ?? OFFICE_LABEL[currentTab])
              : edition === "1962"
                ? (OFFICE_LABEL_1962[currentTab] ?? OFFICE_LABEL[currentTab])
                : OFFICE_LABEL[currentTab];
      })(),
    },
    saints: nextFeast
      ? {
          text: holyDayCountdown(nextFeast, now),
          isToday: nextFeast.month === now.month && nextFeast.day === now.day,
        }
      : undefined,
    "lesser-feasts": {
      text: holyDayCountdown(nextLesserFeast, now),
      isToday:
        nextLesserFeast.month === now.month && nextLesserFeast.day === now.day,
    },
    "old-testament": readingDetail("OT"),
    "new-testament": readingDetail("NT"),
    apocrypha: readingDetail("DC"),
    psalter: { text: `Day ${psalterDayForDate(now)}` },
  };

  const sidebarShowButton =
    !sidebarVisible && !(IS_WEB && isMobile) ? (
      <Pressable
        ref={showSidebarBtnRef}
        style={styles.auxShowHit}
        onPress={openSidebar}
        accessibilityLabel="Toggle sidebar"
        accessibilityRole="button"
      >
        {({ hovered, pressed }) => (
          <>
            <Tooltip
              label="Toggle sidebar"
              keybind="B"
              placement="above-left"
              visible={hovered}
              anchorRef={showSidebarBtnRef}
            />
            <View
              style={[
                styles.auxShowBtn,
                (hovered || pressed) && styles.auxShowBtnHover,
              ]}
            >
              <SidebarIcon
                size={14}
                open={false}
                color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
              />
            </View>
          </>
        )}
      </Pressable>
    ) : null;

  // every page gets the auxiliary 30px row under the TopBar: the
  // page's own bar where one exists, otherwise a bare strip
  const auxRow = renderAuxRow({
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
    onToggleToc: () => setTocOpen((v) => !v),
  });
  // the reading rail: a column in the reading band beside the page, so it can
  // open and close without cutting the office bar or the status bar. It
  // outlines whichever document the page shows; only 1979 feeds it live
  // choices, so only its rows open pickers.
  const railOutline = useMemo(() => {
    // the rail belongs to the Daily Office and Offices pages only
    if (page !== "today") return null;
    if (tab === "litany") {
      // 1962's devotions mode prints family prayers in the litany tab
      if (edition === "1979")
        return litanyOutline(composeBcp1979Litany(date, { lordsPrayerStyle }));
      if (edition === "1962")
        return devotions
          ? null
          : litanyOutline(composeBcp1962Litany(date, { lordsPrayerStyle }));
      if (edition === "1662ie")
        return litanyOutline(
          composeBcp1662ieLitany(date, { lordsPrayerStyle }),
        );
      if (edition === "1928")
        return litanyOutline(composeBcp1928Litany(date, { lordsPrayerStyle }));
      // 1662 composes the Litany as a regular office document below
    }
    if (edition === "1979") return document;
    // 1962 devotions print Family Prayers, not the daily office
    if (edition === "1962" && devotions) {
      return officeDocument1962(
        composeBcp1962FamilyPrayer(
          tab === "litany" ? "morning" : tab,
          date,
          lordsPrayerStyle,
        ),
      );
    }
    if (edition === "1928" && devotions) {
      return composeBcp1928FamilyPrayer(
        tab === "evening" ? "evening" : "morning",
        date,
        lordsPrayerStyle,
      );
    }
    // the short offices are composed directly, not by the tradition hook
    if (edition === "1962" && (tab === "noonday" || tab === "compline")) {
      return officeDocument1962(
        tab === "noonday"
          ? composeBcp1962Noonday(date, lordsPrayerStyle)
          : composeBcp1962Compline(date, lordsPrayerStyle),
      );
    }
    if (edition === "1662")
      return bcp1662TodayDoc ? officeDocument1662(bcp1662TodayDoc) : null;
    if (edition === "1662ie") {
      if (!bcp1662ieTodayDoc) return null;
      const outline = officeDocument1662(bcp1662ieTodayDoc);
      // the closing movement is a rubric tail; its inner rows carry the
      // pickers, so it gets no TOC row of its own
      return {
        ...outline,
        sections: outline.sections.map((section) =>
          section.key === "closing"
            ? { ...section, token: undefined }
            : section,
        ),
      };
    }
    if (edition === "1928") {
      return bcp1928TodayDoc;
    }
    if (!bcp1962TodayDoc) return null;
    const outline = officeDocument1962(bcp1962TodayDoc);
    // the closing movement is a rubric tail; its inner rows carry the
    // pickers, so it gets no TOC row of its own
    return {
      ...outline,
      sections: outline.sections.map((section) =>
        section.key === "closing" ? { ...section, token: undefined } : section,
      ),
    };
  }, [
    page,
    tab,
    edition,
    devotions,
    date,
    document,
    bcp1662TodayDoc,
    bcp1662ieTodayDoc,
    bcp1962TodayDoc,
    bcp1928TodayDoc,
    lordsPrayerStyle,
  ]);
  // only the 1979 office has live pickers the rail can open; the Litany
  // outlines are read-only
  const railDocument =
    edition === "1979" && tab !== "litany" ? document : undefined;
  // daily devotions have an outline of their own in 1979 and 1962; the
  // 1928 family prayers have their own outline too
  const railEnabled =
    IS_WEB &&
    page === "today" &&
    (!devotions ||
      edition === "1979" ||
      edition === "1962" ||
      edition === "1928") &&
    showSections &&
    railOutline !== null;
  // the drawer cannot outlive the outline it shows
  useEffect(() => {
    if (!railEnabled) setTocOpen(false);
  }, [railEnabled]);

  const content = renderContent({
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
    onCalendarDateChange: (d: CalendarDate) => {
      setCalendarDate(d);
      historyController?.replace({ calendarDate: d });
    },
    isMobile,
    fontScale,
    reportScroll,
    toggleZen,
    lordsPrayerStyle,
  });

  if (printView) {
    return (
      <HistoryProvider controller={historyController}>
        <OfficeControlHostProvider>
          <ReferenceProvider
            onReadingChange={setReading}
            page={page}
            navKey={navKey}
            initialUrl={urlSeed}
          >
            <BibleProvider page={page} navKey={navKey}>
              <NavigationContext.Provider
                value={{ navigateTo: handleNavigateTo }}
              >
                <PaletteProvider>
                  <SaintPopoverProvider>
                    <PrintView
                      content={content}
                      edition={edition}
                      lectionaryEdition={lectionaryEdition}
                      printFontPx={printFontPx}
                      fontScale={fontScale}
                      onFontPxChange={(px) => {
                        setPrintFontPx(px);
                        setFontPx(px);
                      }}
                      onBack={closePrintView}
                      onPrint={async () => {
                        if (Platform.OS === "web") {
                          window.print();
                          return;
                        }
                        appModeRef.current = modeRef.current;
                        appThemeRef.current = themeRef.current;
                        setMode("light");
                        setTheme(DEFAULT_THEME);
                        try {
                          await Print.printAsync({
                            html: "<html><body></body></html>",
                          });
                        } finally {
                          setMode(appModeRef.current);
                          setTheme(appThemeRef.current);
                        }
                      }}
                    />
                  </SaintPopoverProvider>
                </PaletteProvider>
              </NavigationContext.Provider>
            </BibleProvider>
          </ReferenceProvider>
        </OfficeControlHostProvider>
      </HistoryProvider>
    );
  }

  if (IS_WEB) {
    return (
      <HistoryProvider controller={historyController}>
        <OfficeControlHostProvider>
          <OfficeSectionHighlightProvider>
            <ReferenceProvider
              onReadingChange={setReading}
              page={page}
              navKey={navKey}
              initialUrl={urlSeed}
            >
              <BibleProvider
                page={page}
                navKey={navKey}
                onReadingChange={setReading}
                onChapterChange={scrollToTop}
              >
                <NavigationContext.Provider
                  value={{ navigateTo: handleNavigateTo }}
                >
                  <PaletteProvider>
                    <SaintPopoverProvider>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          // percentage widths resolve inside the zoom, but vh does
                          // not, so divide the height to keep the frame on screen
                          height: `calc(100vh / ${uiScale})`,
                          width: "100%",
                          boxSizing: "border-box",
                          overflow: "hidden",
                          touchAction: "pan-y",
                          backgroundColor: tokens.bg,
                          zoom: String(uiScale),
                        }}
                      >
                        {zen ? null : (
                          <TopBar
                            isMobile={isMobile}
                            season={season}
                            daysUntilNext={daysUntilNext}
                            nextSeason={nextSeason}
                            holyDay={todayHolyDay}
                            windowControlStyle={resolvedWindowControlStyle}
                          />
                        )}
                        <div
                          style={{
                            display: "flex",
                            flex: 1,
                            boxSizing: "border-box",
                            overflow: "hidden",
                            position: "relative",
                          }}
                        >
                          {zen ? null : isMobile ? (
                            <div
                              ref={drawerRef}
                              data-bcp-drawer
                              className="bcp-drawer"
                              style={{
                                // position rides a CSS variable the drag writes
                                // imperatively, so React never fights the gesture
                                transform:
                                  "translate3d(var(--bcp-drawer-x, -100%), 0, 0)",
                                touchAction: "pan-y",
                                pointerEvents:
                                  mobileOpen || draggingDrawer
                                    ? "auto"
                                    : "none",
                                ...styles.sidebarOverlay,
                              }}
                            >
                              <Sidebar
                                active={page}
                                onSelect={handlePageSelect}
                                onHide={hideSidebar}
                                onOpenModal={handleOpenModal}
                                detail={sidebarDetail}
                                dragging={draggingDrawer}
                              />
                              <Pressable
                                style={styles.edgeCloseHit}
                                onPress={hideSidebar}
                                accessibilityLabel="Hide sidebar"
                                accessibilityRole="button"
                              >
                                {({ hovered, pressed }) => (
                                  <View
                                    style={[
                                      styles.edgeClose,
                                      (hovered || pressed) &&
                                        styles.edgeCloseActive,
                                    ]}
                                  >
                                    <PullChevron direction="left" />
                                  </View>
                                )}
                              </Pressable>
                            </div>
                          ) : (
                            <div
                              data-bcp-sidebar-pane
                              data-bcp-sidebar-hidden={
                                sidebarVisible ? undefined : ""
                              }
                              style={{
                                width: "25%",
                                minWidth: 200,
                                maxWidth: 340,
                                flexShrink: 0,
                              }}
                            >
                              <Sidebar
                                active={page}
                                onSelect={handlePageSelect}
                                onHide={hideSidebar}
                                onOpenModal={handleOpenModal}
                                detail={sidebarDetail}
                                dragging={draggingDrawer}
                                toc={
                                  railEnabled && railStacked && !zen ? (
                                    <>
                                      <View
                                        style={[
                                          styles.tocActions,
                                          railShown && styles.tocActionsOpen,
                                        ]}
                                      >
                                        <OfficeTocBar
                                          open={railShown}
                                          onToggle={toggleRail}
                                        />
                                      </View>
                                      {railShown ? (
                                        <View style={styles.tocBody}>
                                          <OfficeRail
                                            outline={railOutline}
                                            document={railDocument}
                                            fullWidth
                                            onChrome
                                            showReset={false}
                                          />
                                        </View>
                                      ) : null}
                                    </>
                                  ) : undefined
                                }
                                tocOpen={railShown}
                              />
                            </div>
                          )}
                          <div
                            style={{
                              flex: 1,
                              display: "flex",
                              flexDirection: "column",
                              boxSizing: "border-box",
                              overflow: "hidden",
                              position: "relative",
                            }}
                          >
                            {zen ? null : auxRow}
                            <div
                              style={{
                                flex: 1,
                                display: "flex",
                                flexDirection: "row",
                                minHeight: 0,
                                position: "relative",
                              }}
                            >
                              <div
                                ref={scrollRef}
                                tabIndex={-1}
                                onScroll={handleScroll}
                                style={{
                                  flex: 1,
                                  boxSizing: "border-box",
                                  outline: "none",
                                  position: "relative",
                                  overflowX: "hidden",
                                  overflowY:
                                    page === "calendar" ||
                                    (isReferencePage(page) && !isMobile)
                                      ? "hidden"
                                      : "auto",
                                  display: "flex",
                                  flexDirection: "column",
                                  touchAction: "pan-y",
                                  alignItems:
                                    page === "calendar" || isReferencePage(page)
                                      ? "stretch"
                                      : "center",
                                }}
                              >
                                {!zen &&
                                !railStacked &&
                                !(isMobile && tocOpen) &&
                                (!railEnabled || !railShown) &&
                                (railEnabled ||
                                  (page === "today" && devotions)) ? (
                                  <div
                                    style={{
                                      position: "sticky",
                                      top: 8,
                                      height: 0,
                                      width: "100%",
                                      zIndex: 45,
                                      pointerEvents: "none",
                                    }}
                                  >
                                    <div
                                      style={{
                                        pointerEvents: "auto",
                                        width: 26,
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "center",
                                        gap: 6,
                                        // hugs the reading column's right edge,
                                        // clamped so it never leaves the scroll area
                                        marginLeft:
                                          "min(calc(50% + min(23rem, 50%) + 8px), calc(100% - 34px))",
                                      }}
                                    >
                                      <SurfaceToneProvider tone="page">
                                        {/* devotions have no outline, but
                                            printing them stays available */}
                                        {railEnabled ? (
                                          isMobile ? null : (
                                            <TocChip
                                              open={railShown}
                                              onToggle={toggleRail}
                                              bare
                                            />
                                          )
                                        ) : (
                                          <OfficePrintButton />
                                        )}
                                      </SurfaceToneProvider>
                                    </div>
                                  </div>
                                ) : null}
                                <div
                                  key={page}
                                  style={{
                                    boxSizing: "border-box",
                                    width: "100%",
                                    // on desktop the zoom keeps its reading measure so
                                    // larger text doesn't collapse into a thin strip;
                                    // mobile keeps reflow within the available width
                                    maxWidth:
                                      page === "today" || page === "lectionary"
                                        ? isMobile
                                          ? `${u(46 / fontScale)}rem`
                                          : "46rem"
                                        : "100%",
                                    padding:
                                      page === "today" || page === "lectionary"
                                        ? isMobile
                                          ? `clamp(${u(1 / fontScale)}rem, ${u(4 / fontScale)}vw, ${u(32 / fontScale)}px) clamp(${u(1 / fontScale)}rem, ${u(5 / fontScale)}vw, ${u(40 / fontScale)}px)`
                                          : "clamp(1rem, 4vw, 32px) clamp(1rem, 5vw, 40px)"
                                        : "0",
                                    height:
                                      page === "calendar" ||
                                      (isReferencePage(page) && !isMobile)
                                        ? "100%"
                                        : undefined,
                                    zoom:
                                      page !== "calendar" &&
                                      !(isReferencePage(page) && !isMobile) &&
                                      fontScale !== 1
                                        ? String(fontScale)
                                        : undefined,
                                  }}
                                >
                                  {content}
                                </div>
                              </div>
                              {railEnabled && !zen && !railNarrow ? (
                                <div
                                  data-bcp-rail
                                  style={{
                                    width: RAIL_COLUMN,
                                    flexShrink: 0,
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "flex-end",
                                    justifyContent: "center",
                                    // slides out to the right like the sidebar
                                    // slides left, keeping its inner layout
                                    marginRight: railOpen ? 0 : -RAIL_COLUMN,
                                    visibility: railOpen ? "visible" : "hidden",
                                    pointerEvents: railOpen ? "auto" : "none",
                                    transitionProperty:
                                      "margin-right, visibility",
                                    transitionDuration: "180ms, 0s",
                                    transitionTimingFunction:
                                      "cubic-bezier(0.32, 0.72, 0, 1)",
                                    transitionDelay: railOpen
                                      ? "0s, 0s"
                                      : "0s, 180ms",
                                  }}
                                >
                                  <OfficeRail
                                    outline={railOutline}
                                    document={railDocument}
                                    showReset={false}
                                    header={
                                      <OfficeTocBar
                                        layout="rail"
                                        open={railOpen}
                                        onToggle={toggleRail}
                                      />
                                    }
                                  />
                                </div>
                              ) : null}
                              {railEnabled &&
                              railOutline &&
                              !zen &&
                              isMobile ? (
                                <>
                                  {tocOpen ? (
                                    <Pressable
                                      style={styles.backdrop}
                                      onPress={() => setTocOpen(false)}
                                      accessibilityLabel="Close office sections"
                                      accessibilityRole="button"
                                    />
                                  ) : null}
                                  <div
                                    data-bcp-toc-drawer
                                    style={{
                                      ...styles.tocDrawer,
                                      transform: tocOpen
                                        ? "translate3d(0, 0, 0)"
                                        : "translate3d(100%, 0, 0)",
                                      visibility: tocOpen
                                        ? "visible"
                                        : "hidden",
                                      transitionDelay: tocOpen
                                        ? "0s, 0s"
                                        : "0s, 300ms",
                                      pointerEvents: tocOpen ? "auto" : "none",
                                    }}
                                  >
                                    <View style={styles.tocDrawerBar}>
                                      <OfficeTocBar
                                        open={tocOpen}
                                        onToggle={() => setTocOpen(false)}
                                        hideToggle
                                      />
                                    </View>
                                    <View style={styles.tocDrawerBody}>
                                      <OfficeRail
                                        outline={railOutline}
                                        document={railDocument}
                                        fullWidth
                                        drawer
                                        onChrome
                                        showReset={false}
                                      />
                                    </View>
                                  </div>
                                </>
                              ) : null}
                            </div>

                            {zen ? null : <ScriptureLoadingBar />}
                            {zen ? null : <UpdateBanner />}
                            {zen ? null : <OfflineChip />}
                            {zen ? null : (
                              <StatusBar
                                season={season}
                                seasonColor={seasonColor}
                                slot={slot}
                                cycleLabel={cycleLabel}
                                compactCycleLabel={compactCycleLabel}
                                officeName={
                                  page === "today" && edition === "1662ie"
                                    ? tab === "morning"
                                      ? "Morning Prayer"
                                      : tab === "evening"
                                        ? "Evening Prayer"
                                        : tab === "litany"
                                          ? "The Litany"
                                          : ""
                                    : page === "today" && edition === "1662"
                                      ? tab === "morning"
                                        ? "Matins"
                                        : tab === "evening"
                                          ? "Evensong"
                                          : (bcp1662TodayDoc?.officeName ??
                                            document.officeName)
                                      : page === "today" &&
                                          edition === "1962" &&
                                          devotions
                                        ? "Family Prayers"
                                        : page === "today" && edition === "1962"
                                          ? ({
                                              morning: "Morning Prayer",
                                              noonday: "Prayers at Mid-day",
                                              evening: "Evening Prayer",
                                              compline:
                                                "The Order for Compline",
                                              litany: "The Litany",
                                            }[tab] ?? "")
                                          : page === "today"
                                            ? document.officeName
                                            : ""
                                }
                                reading={
                                  isReferencePage(page)
                                    ? reading
                                    : page === "lectionary"
                                      ? "Daily Readings"
                                      : null
                                }
                              />
                            )}
                          </div>
                          {!zen && isMobile && !mobileOpen && !tocOpen ? (
                            <Pressable
                              style={styles.edgePullHit}
                              onPress={openSidebar}
                              accessibilityLabel="Show sidebar"
                              accessibilityRole="button"
                            >
                              {({ hovered, pressed }) => (
                                <View
                                  style={[
                                    styles.edgePull,
                                    (hovered || pressed) &&
                                      styles.edgePullActive,
                                  ]}
                                >
                                  <PullChevron direction="right" />
                                </View>
                              )}
                            </Pressable>
                          ) : null}
                        </div>
                      </div>
                      {/* the settings modal, palette, and hints stay outside the
                      zoom, so a large scale can never push its own controls
                      out of reach */}
                      {autoscroll ? (
                        <AutoscrollGlyph indicator={autoscroll} />
                      ) : null}
                      {modalContent}
                      <PaletteHost />
                      <ZenHint visible={zenHint} />
                      <HintLayer ref={hintsRef} />
                    </SaintPopoverProvider>
                  </PaletteProvider>
                </NavigationContext.Provider>
              </BibleProvider>
            </ReferenceProvider>
          </OfficeSectionHighlightProvider>
        </OfficeControlHostProvider>
      </HistoryProvider>
    );
  }

  return (
    <HistoryProvider controller={historyController}>
      <ReferenceProvider
        onReadingChange={setReading}
        page={page}
        navKey={navKey}
        initialUrl={urlSeed}
      >
        <BibleProvider page={page} navKey={navKey}>
          <NavigationContext.Provider value={{ navigateTo: handleNavigateTo }}>
            <PaletteProvider>
              <SaintPopoverProvider>
                <View style={styles.shell} {...swipeHandlers}>
                  {zen ? null : (
                    <TopBar
                      isMobile={isMobile}
                      season={season}
                      daysUntilNext={daysUntilNext}
                      nextSeason={nextSeason}
                      holyDay={todayHolyDay}
                      windowControlStyle={resolvedWindowControlStyle}
                    />
                  )}
                  <View style={styles.body}>
                    {zen || !sidebarVisible ? null : (
                      <View
                        style={isMobile ? styles.sidebarOverlay : undefined}
                      >
                        <Sidebar
                          active={page}
                          onSelect={handlePageSelect}
                          onHide={hideSidebar}
                          onOpenModal={handleOpenModal}
                          detail={sidebarDetail}
                          dragging={draggingDrawer}
                        />
                      </View>
                    )}
                    <View style={styles.mainCol}>
                      {zen ? null : auxRow}
                      <View
                        style={[
                          styles.content,
                          isReferencePage(page) && styles.contentWide,
                          { transform: [{ scale: fontScale }] },
                        ]}
                      >
                        {content}
                      </View>
                    </View>
                    {!zen && isMobile && sidebarVisible ? (
                      <Pressable
                        style={styles.backdrop}
                        onPress={() => setMobileOpen(false)}
                        accessibilityLabel="Close navigation"
                        accessibilityRole="button"
                      />
                    ) : null}
                  </View>
                  {autoscroll ? (
                    <AutoscrollGlyph indicator={autoscroll} />
                  ) : null}
                  {modalContent}
                  <PaletteHost />
                  <ZenHint visible={zenHint} />
                </View>
              </SaintPopoverProvider>
            </PaletteProvider>
          </NavigationContext.Provider>
        </BibleProvider>
      </ReferenceProvider>
    </HistoryProvider>
  );
}

const shellStyles = defineThemedStyles({
  shell: {
    flex: 1,
  },
  body: {
    flex: 1,
    flexDirection: "row",
    position: "relative",
  },
  mainCol: {
    flex: 1,
  },
  // the TOC on phones: a drawer from the right, opposite the navigation
  // drawer and riding the same slide language. it stays inside the reading
  // band, so the office bar and the status bar keep their place, and leaves
  // a scrim strip to tap. visibility trails the slide so a closed drawer
  // leaves the focus order with it
  tocDrawer: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "88%",
    maxWidth: 360,
    zIndex: 30,
    display: "flex",
    flexDirection: "column",
    backgroundColor: "var(--chrome)",
    borderLeftWidth: 1,
    borderLeftColor: "var(--border-faint)",
    boxShadow: "var(--panel-shadow)",
    transitionProperty: "transform, visibility",
    transitionDuration: "300ms, 0s",
    transitionTimingFunction: "cubic-bezier(0.32, 0.72, 0, 1)",
    willChange: "transform",
  },
  // the drawer's own header toolbar, matching the sidebar's; the toggle, the
  // print and the reset share it so the way out never scrolls away
  tocDrawerBar: {
    height: 30,
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-faint)",
  },
  // the outline is the drawer's only scroller
  tocDrawerBody: {
    flex: 1,
    minHeight: 0,
  },
  // the stacked TOC's control row, pinned above the outline
  tocActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 10,
    paddingRight: 12,
    paddingTop: 6,
    paddingBottom: 6,
  },
  // open, the row needs its own rule against the outline; collapsed, the
  // book picker below already draws the one border
  tocActionsOpen: {
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-faint)",
  },
  tocBody: {
    flex: 1,
    minHeight: 0,
  },
  auxStrip: {
    height: 30,
    userSelect: "none",
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 4,
    backgroundColor: "var(--chrome)",
  },
  // the visible chip stays 24px; this frame absorbs the strip's padding and the
  // gap after it, so the touch target grows without shifting neighbors or
  // taking row space
  auxShowHit: {
    width: 34,
    marginLeft: -6,
    marginRight: -4,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
  },
  auxShowBtn: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  auxShowBtnHover: {
    backgroundColor: "var(--chrome-hover)",
  },
  // a small thumb in the left margin keeps the closed drawer reachable by tap
  // or edge swipe; it stays 14px wide to clear the text gutter, while the
  // invisible 26px frame gives the browser a finger-sized target
  edgePullHit: {
    position: "absolute",
    left: 0,
    top: "50%",
    marginTop: -32,
    width: 26,
    height: 64,
    zIndex: 25,
    alignItems: "flex-start",
    justifyContent: "center",
    cursor: "pointer",
    userSelect: "none",
    // leave vertical reading scroll to the page; only horizontal drags belong
    // to the drawer
    touchAction: "pan-y",
  },
  edgePull: {
    width: 14,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "var(--surface)",
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: "var(--border)",
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  edgePullActive: {
    backgroundColor: "var(--control-hover)",
    borderColor: "var(--accent)",
  },
  // the same thumb mirrored on the drawer's trailing edge, so the handle reads
  // as the edge of a sliding pane rather than a list footer
  edgeCloseHit: {
    position: "absolute",
    right: 0,
    top: "50%",
    marginTop: -32,
    width: 26,
    height: 64,
    zIndex: 25,
    alignItems: "flex-end",
    justifyContent: "center",
    cursor: "pointer",
    userSelect: "none",
    touchAction: "pan-y",
  },
  edgeClose: {
    width: 14,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "var(--surface)",
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: "var(--border)",
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
  },
  edgeCloseActive: {
    backgroundColor: "var(--control-hover)",
    borderColor: "var(--accent)",
  },
  sidebarOverlay: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: "100%",
    zIndex: 30,
  },
  backdrop: {
    position: "absolute",
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    cursor: "pointer",
    // dim the page behind a mobile drawer, the same scrim for both sides
    backgroundColor: "var(--scrim)",
  },
  content: {
    flex: 1,
    maxWidth: 640,
    alignSelf: "center",
    padding: 24,
  },
  contentWide: {
    maxWidth: "100%",
    width: "100%",
    alignSelf: "stretch",
    padding: 0,
  },
  // sized down so it reads as a tag beside the display-face wordmark
  changelogVersion: {
    fontFamily: CHROME_FONT,
    fontWeight: "600",
    fontSize: 15,
    color: "var(--text-secondary)",
  },
});
