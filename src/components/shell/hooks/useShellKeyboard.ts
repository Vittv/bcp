import { type MutableRefObject, useEffect } from "react";
import type { HistorySnapshot } from "../../../context/HistoryContext";
import {
  isPaletteActive,
  type PaletteScope,
} from "../../../context/PaletteContext";
import { addDays } from "../../../lib/calendar";
import type { CalendarDate } from "../../../lib/calendar/types";
import { stepPageSequence } from "../../../lib/input/sequenceNav";
import { activeScrollTarget } from "../../../lib/input/vim";
import { requestPalette } from "../../../lib/modalBridge";
import type { SettingsSectionId } from "../../../lib/settings";
import { dismissEscapeConsumers } from "../AppModal";
import type { HintHandle } from "../HintLayer";
import { IS_WEB } from "../model/shellUtils";
import type { ModalType, PageId } from "../Sidebar";

export function useShellKeyboard(args: {
  modal: ModalType | null;
  setModal: (m: ModalType | null) => void;
  setSettingsSection: (s: SettingsSectionId | null) => void;
  page: PageId;
  date: CalendarDate;
  setDate: (d: CalendarDate | ((d: CalendarDate) => CalendarDate)) => void;
  setLectionaryDate: (
    d: CalendarDate | ((d: CalendarDate) => CalendarDate),
  ) => void;
  goToPage: (p: PageId, extra?: Partial<HistorySnapshot>) => void;
  isMobile: boolean;
  mobileOpenRef: MutableRefObject<boolean>;
  setMobileOpen: (v: boolean) => void;
  scrollRef: MutableRefObject<HTMLDivElement | null>;
  hintsRef: MutableRefObject<HintHandle | null>;
  toggleSidebar: () => void;
  toggleRail: () => void;
  toggleZen: () => void;
  zen: boolean;
  stepFont: (dir: number) => void;
}) {
  const {
    modal,
    setModal,
    setSettingsSection,
    page,
    date,
    setDate,
    setLectionaryDate,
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
  } = args;

  // global keyboard shortcuts (vim-style). attached in the capture phase
  // so handled keys are stopped before browser extensions like Vimium can
  // grab them; unhandled keys pass through untouched.
  useEffect(() => {
    if (!IS_WEB) return;
    // the page-to-picker map for Ctrl+/: opens the same scope the visible
    // bar would, so the hotkey lands on whichever section the user is on
    const SCOPE_FOR_PAGE: Partial<Record<PageId, PaletteScope>> = {
      psalms: "psalms",
      psalter: "psalter",
      canticles: "canticles",
      collects: "collects",
      saints: "saints",
      "lesser-feasts": "lesser-feasts",
      proverbs: "proverbs",
      "old-testament": "bible",
      "new-testament": "bible",
      apocrypha: "bible",
    };
    const isEditable = (el: EventTarget | null): boolean => {
      // SAFETY: DOM keydown targets are Elements or text nodes; a missing
      // tagName is treated as non-editable by the guard below
      const t = el as HTMLElement | null;
      if (!t?.tagName) return false;
      const tag = t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return true;
      }
      return t.isContentEditable === true;
    };
    // one line per press, like ZenNotes: the step is the reading text's own
    // line box, measured once per scroller and cached
    const lineHeightCache = new WeakMap<HTMLElement, number>();
    const lineStep = (el: HTMLElement): number => {
      const cached = lineHeightCache.get(el);
      if (cached !== undefined) return cached;
      // the longest text run is body text, so its line box is the reading one
      let sample: HTMLElement | undefined;
      let longest = -1;
      for (const node of el.querySelectorAll<HTMLElement>("[dir='auto']")) {
        const length = node.textContent?.length ?? 0;
        if (length > longest) {
          longest = length;
          sample = node;
        }
      }
      const measured = sample
        ? Number.parseFloat(getComputedStyle(sample).lineHeight)
        : Number.NaN;
      const step = Number.isFinite(measured) ? Math.max(20, measured) : 28;
      lineHeightCache.set(el, step);
      return step;
    };
    // discrete steps, like native arrow keys: the os repeat rate supplies the
    // acceleration, and an instant step never fights a running animation
    const scrollByStep = (step: number) => {
      const el = activeScrollTarget(scrollRef.current);
      if (!el) return;
      el.scrollBy({ top: step, behavior: "auto" });
    };
    const scrollByFraction = (factor: number) => {
      const el = activeScrollTarget(scrollRef.current);
      if (!el) return;
      scrollByStep(Math.round(el.clientHeight * factor));
    };
    const scrollLines = (direction: 1 | -1) => {
      const el = activeScrollTarget(scrollRef.current);
      if (!el) return;
      scrollByStep(lineStep(el) * direction);
    };
    const scrollActiveTop = () => {
      const el = activeScrollTarget(scrollRef.current);
      if (el) el.scrollTop = 0;
    };
    const scrollActiveBottom = () => {
      const el = activeScrollTarget(scrollRef.current);
      if (el) el.scrollTop = el.scrollHeight;
    };
    const stepDay = (delta: number) => {
      // on the lectionary, n/p steps its own date without touching the
      // office date; everywhere else n/p steps the office date and jumps
      // to Today
      if (page === "lectionary") {
        setLectionaryDate((d) => addDays(d, delta));
        return;
      }
      const next = addDays(date, delta);
      setDate(next);
      goToPage("today", { date: next });
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditable(e.target)) {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          // escaping a text field (e.g. a picker search) closes any
          // AppModal-registered modal (the picker itself) and returns focus
          // to the page so keyboard users can step out without a mouse.
          // SAFETY: editable targets are DOM elements with a blur(), verified
          // by the same tagName check that drove isEditable
          const t = e.target as HTMLElement;
          if (typeof t.blur === "function") {
            dismissEscapeConsumers();
            t.blur();
          }
        }
        return;
      }
      // a floating picker is open: swallow everything but Escape so letters,
      // go-chords and j/k/p never navigate behind the modal window
      if (isPaletteActive()) {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          dismissEscapeConsumers();
        }
        return;
      }
      if (modal) {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          setModal(null);
          setSettingsSection(null);
        }
        return;
      }
      // "/" opens this page's own picker ("?" is shift+"/" and keeps its
      // help meaning); Ctrl+K / Cmd+K opens the global search palette.
      // both are guarded by the editable check above, so keys typed into
      // any search field still type
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const scope = SCOPE_FOR_PAGE[page];
        if (scope) {
          e.preventDefault();
          e.stopImmediatePropagation();
          requestPalette(scope);
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopImmediatePropagation();
        requestPalette("search");
        return;
      }
      // Ctrl/Cmd with minus or equal steps the text size, matching the
      // terminals' zoom keys; the key codes stay layout-independent so the
      // shifted variants (Ctrl+Shift+- and Ctrl++) land here too
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (e.code === "Minus") {
          e.preventDefault();
          e.stopImmediatePropagation();
          stepFont(-1);
          return;
        }
        if (e.code === "Equal") {
          e.preventDefault();
          e.stopImmediatePropagation();
          stepFont(1);
          return;
        }
      }
      // while hint mode is open every key drives the hint layer
      const hint = hintsRef.current;
      if (hint?.isActive()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        hint.handleKey(e);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key;
      switch (key) {
        case "ArrowLeft":
        case "ArrowRight":
        case "h":
        case "l": {
          // left/right and h/l walk the active page's sequence, not browser
          // history: right and l step forward, left and h backward. the
          // scripture pages step their index (psalm number or chapter list)
          // and the calendar steps its month; each page registers a stepper.
          const forward = key === "ArrowRight" || key === "l";
          if (stepPageSequence(page, forward ? 1 : -1)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            // the swap can leave focus parked somewhere non-scrollable (a
            // bible chapter step re-parks it on the outer scroller, which
            // stays hidden on reference pages); re-focus the real scroller
            // so the next down/up scrolls the new page without a click
            requestAnimationFrame(() => {
              activeScrollTarget(scrollRef.current)?.focus({
                preventScroll: true,
              });
            });
          }
          return;
        }
        // "/" is consumed by the picker chord above; "?" (US shift+"/")
        // alone opens help
        case "?":
          if (e.shiftKey) {
            e.preventDefault();
            e.stopImmediatePropagation();
            setModal("help");
          }
          return;
        case "Escape":
          e.preventDefault();
          // any open modal (AppModal-registered, e.g. the saint lookup)
          // closes first, then the full-screen mobile drawer, then zen
          dismissEscapeConsumers();
          if (isMobile && mobileOpenRef.current) setMobileOpen(false);
          if (zen) toggleZen();
          e.stopImmediatePropagation();
          return;
        case "g":
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollActiveTop();
          return;
        case "n":
          e.preventDefault();
          e.stopImmediatePropagation();
          stepDay(1);
          return;
        case "p":
          e.preventDefault();
          e.stopImmediatePropagation();
          stepDay(-1);
          return;
        case "j":
          // j/k always scroll the main content pane; the index pickers move
          // their cursor with ctrl+j/ctrl+k instead (see useIndexKeyboard)
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollLines(1);
          return;
        case "k":
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollLines(-1);
          return;
        case "d":
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollByFraction(0.5);
          return;
        case "u":
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollByFraction(-0.5);
          return;
        case "G":
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollActiveBottom();
          return;
        case "f":
          e.preventDefault();
          e.stopImmediatePropagation();
          hintsRef.current?.start();
          return;
        case "b":
          e.preventDefault();
          e.stopImmediatePropagation();
          toggleSidebar();
          return;
        case "t":
          e.preventDefault();
          e.stopImmediatePropagation();
          toggleRail();
          return;
        case "z":
          e.preventDefault();
          e.stopImmediatePropagation();
          toggleZen();
          return;
        case "Home":
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollActiveTop();
          return;
        case "End":
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollActiveBottom();
          return;
        default:
          return;
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [
    modal,
    page,
    date,
    goToPage,
    isMobile,
    setModal,
    setSettingsSection,
    setDate,
    setLectionaryDate,
    mobileOpenRef,
    setMobileOpen,
    scrollRef,
    hintsRef,
    toggleSidebar,
    toggleRail,
    toggleZen,
    zen,
    stepFont,
  ]);
}
