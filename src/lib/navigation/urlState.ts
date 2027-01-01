import { parseIsoDate } from "../calendar/date";
import type { CalendarDate } from "../calendar/types";
import { canticleTitle } from "../content/bcp1979/canticles";
import { kebabCase } from "../kebabCase";

export type UrlTab = "morning" | "noonday" | "evening" | "compline" | "litany";

export type UrlPage =
  | "today"
  | "lectionary"
  | "calendar"
  | "psalms"
  | "psalter"
  | "canticles"
  | "collects"
  | "saints"
  | "lesser-feasts"
  | "proverbs"
  | "old-testament"
  | "new-testament"
  | "apocrypha"
  | "about"
  | "sources"
  | "install"
  | "settings";

export type UrlState = {
  page?: UrlPage;
  tab?: UrlTab;
  date?: CalendarDate;
  lectionaryDate?: CalendarDate;
  calendarDate?: CalendarDate;
  edition?: string;
  psalm?: number;
  psalterDay?: number;
  proverb?: number;
  canticle?: string;
  saint?: string;
  lesserFeast?: string;
  collect?: string;
  bible?: { abbrev: string; chapter: number };
};

const TABS = new Set(["morning", "noonday", "evening", "compline", "litany"]);
const ROOTS = new Set([
  "daily-office",
  "lectionary",
  "calendar",
  "psalms",
  "psalter",
  "canticles",
  "collects",
  "holy-days",
  "saints",
  "lesser-feasts",
  "proverbs",
  "old-testament",
  "new-testament",
  "apocrypha",
  "settings",
  "about",
  "sources",
  "install",
]);
const EDITIONS = new Set(["1979", "1928", "1662", "1962", "1662ie"]);

function fmtDate(d: CalendarDate): string {
  return (
    d.year +
    "-" +
    String(d.month).padStart(2, "0") +
    "-" +
    String(d.day).padStart(2, "0")
  );
}

function isTodayDate(d: CalendarDate): boolean {
  const now = new Date();
  return (
    d.year === now.getFullYear() &&
    d.month === now.getMonth() + 1 &&
    d.day === now.getDate()
  );
}

function parseNum(value: string | undefined): number | undefined {
  if (!value || !/^\d+$/.test(value)) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

// parse bible ref tail like "gen1", "1cor13", "song3" into abbrev+chapter
export function parseBibleRefTail(
  tail: string,
): { abbrev: string; chapter: number } | undefined {
  const m = tail.match(/^(.+?)(\d+)$/);
  if (!m) return undefined;
  const chapter = Number(m[2]);
  if (!Number.isFinite(chapter) || chapter <= 0) return undefined;
  const abbrev = m[1].replace(/-/g, " ").trim();
  if (!abbrev) return undefined;
  return { abbrev, chapter };
}

export function buildBibleRefTail(ref: {
  abbrev: string;
  chapter: number;
}): string {
  return (ref.abbrev + String(ref.chapter)).replace(/ /g, "").toLowerCase();
}

export function getBasePath(pathname: string): string {
  const raw = pathname.replace(/^\/+|\/+$/g, "");
  const parts = raw ? raw.split("/") : [];
  let i = parts.findIndex((p) => ROOTS.has(p));
  if (i === -1) i = parts.length;
  // an edition prefix sits between the real base path and the page root
  if (i > 0 && EDITIONS.has(parts[i - 1])) i -= 1;
  const baseParts = parts.slice(0, i);
  return baseParts.length ? `/${baseParts.join("/")}` : "";
}

export function parsePathUrl(pathname: string, search = ""): UrlState {
  const params = new URLSearchParams(search);
  const queryDate = parseIsoDate(params.get("date") ?? "") ?? undefined;
  const queryEdition = params.get("edition") ?? undefined;
  // SAFETY: query param is untrusted; consumers treat unknown pages as absent
  const queryPage = params.get("page") as UrlPage | null;
  const raw = pathname.replace(/^\/+|\/+$/g, "");
  const parts = raw ? raw.split("/") : [];
  let i = parts.findIndex((p) => ROOTS.has(p));
  if (i === -1) i = parts.length;
  const pathEdition =
    i > 0 && EDITIONS.has(parts[i - 1]) ? parts[i - 1] : undefined;
  const edition = pathEdition ?? queryEdition;
  const seg = parts.slice(i);
  const head = seg[0];
  const tail = seg.slice(1).join("/");

  const withEdition = (state: UrlState): UrlState =>
    edition ? { ...state, edition } : state;

  if (head === "daily-office") {
    const tab = seg[1];
    return withEdition({
      page: "today",
      // SAFETY: guarded by the TABS allowlist
      tab: tab && TABS.has(tab) ? (tab as UrlTab) : undefined,
      date: queryDate,
    });
  }
  if (head === "lectionary") {
    return withEdition({
      page: "lectionary",
      lectionaryDate: parseIsoDate(seg[1] ?? "") ?? queryDate,
    });
  }
  if (head === "calendar") {
    return withEdition({
      page: "calendar",
      calendarDate: parseIsoDate(seg[1] ?? "") ?? queryDate,
    });
  }
  if (head === "psalms") {
    return withEdition({ page: "psalms", psalm: parseNum(seg[1]) });
  }
  if (head === "psalter") {
    return withEdition({ page: "psalter", psalterDay: parseNum(seg[1]) });
  }
  if (head === "proverbs") {
    return withEdition({ page: "proverbs", proverb: parseNum(seg[1]) });
  }
  if (head === "canticles") {
    return withEdition({ page: "canticles", canticle: tail || undefined });
  }
  if (head === "collects") {
    return withEdition({ page: "collects", collect: tail || undefined });
  }
  if (head === "saints" || head === "holy-days") {
    return withEdition({ page: "saints", saint: tail || undefined });
  }
  if (head === "lesser-feasts") {
    return withEdition({
      page: "lesser-feasts",
      lesserFeast: tail || undefined,
    });
  }
  if (
    head === "old-testament" ||
    head === "new-testament" ||
    head === "apocrypha"
  ) {
    // SAFETY: head is narrowed to the three bible page ids by the guard
    return withEdition({
      page: head as UrlPage,
      bible: parseBibleRefTail(tail),
    });
  }
  if (head === "settings") return withEdition({ page: "settings" });
  if (head === "about") return withEdition({ page: "about" });
  if (head === "sources") return withEdition({ page: "sources" });
  if (head === "install") return withEdition({ page: "install" });
  if (queryPage) return withEdition({ page: queryPage, date: queryDate });
  return withEdition({ date: queryDate });
}

export type BuildUrlState = {
  page?: string;
  tab?: string;
  date?: CalendarDate;
  lectionaryDate?: CalendarDate;
  calendarDate?: CalendarDate;
  edition?: string | null;
  psalm?: number | null;
  psalterDay?: number | null;
  proverb?: number | null;
  canticle?: string | null;
  saint?: string | null;
  lesserFeast?: string | null;
  collect?: { title?: string } | null;
  bible?: { abbrev: string; chapter: number } | null;
  office?: { base: string } | null;
  query?: string;
};

export function buildPathForState(state: BuildUrlState): {
  pathname: string;
  search: string;
} {
  const params = new URLSearchParams();
  let page = "";
  const edition =
    state.edition && EDITIONS.has(state.edition) ? state.edition : "";

  const isBiblePage =
    state.page === "old-testament" ||
    state.page === "new-testament" ||
    state.page === "apocrypha";

  if (isBiblePage && state.bible) {
    const abbr = state.bible.abbrev;
    page =
      (state.page ?? "old-testament") +
      "/" +
      buildBibleRefTail({ abbrev: abbr, chapter: state.bible.chapter });
  } else if (state.page === "today") {
    page = `daily-office/${state.tab || "morning"}`;
  } else if (state.page === "lectionary") {
    const d = state.lectionaryDate ?? state.date;
    page = d ? `lectionary/${fmtDate(d)}` : "lectionary";
  } else if (state.page === "calendar") {
    const d = state.calendarDate ?? state.date;
    page = d ? `calendar/${fmtDate(d)}` : "calendar";
  } else if (state.page === "psalter" && state.psalterDay != null) {
    page = `psalter/${state.psalterDay}`;
  } else if (state.page === "psalms" && state.psalm != null) {
    page = `psalms/${state.psalm}`;
  } else if (state.page === "lesser-feasts" && state.lesserFeast) {
    page = `lesser-feasts/${kebabCase(state.lesserFeast)}`;
  } else if (state.page === "saints" && state.saint) {
    page = `holy-days/${kebabCase(state.saint)}`;
  } else if (state.page === "collects" && state.collect) {
    page = `collects/${kebabCase(state.collect.title || "collect")}`;
  } else if (state.page === "canticles" && state.canticle) {
    const title = canticleTitle(Number(state.canticle));
    page = `canticles/${kebabCase(title || state.canticle)}`;
  } else if (state.page === "proverbs" && state.proverb != null) {
    page = `proverbs/${state.proverb}`;
  } else if (state.page) {
    page = state.page === "saints" ? "holy-days" : state.page;
  }

  if (
    state.page !== "lectionary" &&
    state.page !== "calendar" &&
    state.date &&
    !isTodayDate(state.date)
  ) {
    params.set("date", fmtDate(state.date));
  }
  if (state.office) params.set("office", state.office.base);
  if (state.query) params.set("q", state.query);
  const prefix = edition ? `/${edition}` : "";
  const path = page ? `${prefix}/${page}` : prefix || "/";
  return { pathname: path, search: params.toString() };
}
