import { Platform } from "react-native";
import { diffDays } from "../../../lib/calendar";
import type { CalendarDate } from "../../../lib/calendar/types";
import { webStorage } from "../../../lib/theme/themePreferences";
import type { PageId } from "../Sidebar";
import type { TabId } from "./officeTabUtils";

// a transient history step carries its layer name, so the drawer and modal
// steps can be told apart even though they snapshot the same app state
export const LAYER_STEP = "__bcpLayerStep";

export function markHistoryStep(kind: "drawer" | "modal"): string {
  const state = window.history.state;
  if (!state || typeof state !== "object") {
    return JSON.stringify(state ?? null);
  }
  const marked = { ...state, [LAYER_STEP]: kind };
  window.history.replaceState(marked, "");
  return JSON.stringify(marked);
}

export function historyLayer(): string | null {
  const state = window.history.state;
  if (!state || typeof state !== "object") return null;
  const layer = state[LAYER_STEP];
  return typeof layer === "string" ? layer : null;
}

export {
  officeForHour,
  officeForHour1662,
  officeForHour1962,
} from "./officeForHour";
export type { TabId } from "./officeTabUtils";
export {
  is1662ieOfficeTab,
  is1662OfficeTab,
  is1962OfficeTab,
  OFFICE_LABEL,
  OFFICE_LABEL_1662,
  OFFICE_LABEL_1662IE,
  OFFICE_LABEL_1962,
} from "./officeTabUtils";

// sidebar observance detail: the days until the next fixed feast ("today" on
// a feast day), wrapping to the start of the table when the year ends
export function holyDayCountdown(
  entry: { month: number; day: number },
  from: CalendarDate,
): string {
  const sameYear =
    entry.month > from.month ||
    (entry.month === from.month && entry.day >= from.day);
  const target = {
    year: sameYear ? from.year : from.year + 1,
    month: entry.month,
    day: entry.day,
  };
  const days = diffDays(target, from);
  return days === 0 ? "today" : `in ${days}d`;
}

export function today(): CalendarDate {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

export const IS_WEB = Platform.OS === "web";

// format a computed unit value without float noise
export function u(n: number): string {
  return n.toFixed(4);
}

export function isReferencePage(p: PageId): boolean {
  return (
    p === "psalms" ||
    p === "psalter" ||
    p === "collects" ||
    p === "offices" ||
    p === "saints" ||
    p === "lesser-feasts" ||
    p === "proverbs" ||
    p === "canticles" ||
    p === "old-testament" ||
    p === "new-testament" ||
    p === "apocrypha"
  );
}

const SHELL_STATE_KEY = "bcp-shell-state-v1";

const PAGE_IDS = new Set<string>([
  "today",
  "calendar",
  "lectionary",
  "psalms",
  "psalter",
  "collects",
  "offices",
  "saints",
  "lesser-feasts",
  "proverbs",
  "canticles",
  "old-testament",
  "new-testament",
  "apocrypha",
]);

const TAB_IDS = new Set<string>([
  "morning",
  "noonday",
  "evening",
  "compline",
  "litany",
]);

function sameCalendarDay(a: CalendarDate, b: CalendarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

export type SavedShellState = {
  page: PageId;
  tab: TabId;
  date: CalendarDate;
  lectionaryDate: CalendarDate;
  savedDay: CalendarDate;
};

type ShellStateJson = {
  page?: unknown;
  tab?: unknown;
  date?: unknown;
  lectionaryDate?: unknown;
  savedDay?: unknown;
};

type CalendarDateJson = { year?: unknown; month?: unknown; day?: unknown };

export function loadShellState(): SavedShellState | null {
  const storage = webStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(SHELL_STATE_KEY);
    if (!raw) return null;
    // SAFETY: JSON payload is untrusted; every field is narrowed before use
    const v = JSON.parse(raw) as ShellStateJson;
    const page =
      typeof v.page === "string" && PAGE_IDS.has(v.page) ? v.page : null;
    const tab = typeof v.tab === "string" && TAB_IDS.has(v.tab) ? v.tab : null;
    // SAFETY: date fields are untrusted; numeric fields are checked below
    const dateRaw = (v.date ?? null) as CalendarDateJson | null;
    // SAFETY: date fields are untrusted; numeric fields are checked below
    const lectRaw = (v.lectionaryDate ?? null) as CalendarDateJson | null;
    // SAFETY: date fields are untrusted; numeric fields are checked below
    const dayRaw = (v.savedDay ?? null) as CalendarDateJson | null;
    const date =
      dateRaw &&
      typeof dateRaw.year === "number" &&
      typeof dateRaw.month === "number" &&
      typeof dateRaw.day === "number"
        ? { year: dateRaw.year, month: dateRaw.month, day: dateRaw.day }
        : null;
    const lectionaryDate =
      lectRaw &&
      typeof lectRaw.year === "number" &&
      typeof lectRaw.month === "number" &&
      typeof lectRaw.day === "number"
        ? { year: lectRaw.year, month: lectRaw.month, day: lectRaw.day }
        : null;
    const savedDay =
      dayRaw &&
      typeof dayRaw.year === "number" &&
      typeof dayRaw.month === "number" &&
      typeof dayRaw.day === "number"
        ? { year: dayRaw.year, month: dayRaw.month, day: dayRaw.day }
        : null;
    if (!page || !tab || !date || !lectionaryDate || !savedDay) return null;
    // SAFETY: page/tab were validated against the known id sets above
    return {
      page: page as PageId,
      tab: tab as TabId,
      date,
      lectionaryDate,
      savedDay,
    };
  } catch {
    return null;
  }
}

export function isShellStateStale(state: SavedShellState): boolean {
  return !sameCalendarDay(state.savedDay, today());
}

export function saveShellState(state: Omit<SavedShellState, "savedDay">): void {
  const storage = webStorage();
  if (!storage) return;
  try {
    storage.setItem(
      SHELL_STATE_KEY,
      JSON.stringify({ ...state, savedDay: today() }),
    );
  } catch {
    // ignore storage failures
  }
}

export const SIDEBAR_ANIM_STYLE_ID = "sidebar-anim-style";

// entrance animations: desktop fades-and-drifts in from the left edge,
// the mobile drawer slides in from off-screen for a native drawer feel
export function ensureSidebarAnimStyle(): void {
  if (document.getElementById(SIDEBAR_ANIM_STYLE_ID)) return;
  const el = document.createElement("style");
  el.id = SIDEBAR_ANIM_STYLE_ID;
  el.textContent = `
@keyframes bcp-sidebar-in {
  from { opacity: 0; transform: var(--bcp-from, translateY(-8px)); }
}
.bcp-sidebar-in {
  animation: bcp-sidebar-in 150ms cubic-bezier(0.2, 0.9, 0.3, 1);
}
.bcp-sidebar-in-left { --bcp-from: translateX(-8px); }
.bcp-drawer {
  transition: transform 300ms cubic-bezier(0.32, 0.72, 0, 1);
  will-change: transform;
}
.bcp-nav:focus-visible, .bcp-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
  border-radius: 6px;
}
@media (prefers-reduced-motion: reduce) {
  .bcp-sidebar-in, .bcp-drawer {
    animation: none; transition: none;
  }
}`;
  document.head.appendChild(el);
}
