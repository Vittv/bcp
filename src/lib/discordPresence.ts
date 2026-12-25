// discord rich presence mapping for the desktop shell. presence is off by
// default and only active in tauri where a local discord client can be reached.

import { dayInfo, seasonLabel } from "./calendar/observances";
import type { CalendarDate, CalendarEdition } from "./calendar/types";
import { getScriptureBookMeta } from "./content/bible";
import { IS_TAURI } from "./desktop";
import type { UrlPage, UrlTab } from "./navigation/urlState";
import { buildPathForState } from "./navigation/urlState";
import { readStorageString, writeStorageString } from "./storage";

export const DISCORD_PRESENCE_KEY = "discordRichPresence";
export const DEFAULT_DISCORD_PRESENCE = false;

export const DISCORD_PRESENCE_EVENT = "bcp:discord-presence";

const APP_BASE_URL = "https://vittv.github.io/bcp";

const SESSION_START = Math.floor(Date.now() / 1000);

export type PresenceSnapshot = {
  page: UrlPage;
  tab: UrlTab;
  date: CalendarDate;
  lectionaryDate: CalendarDate;
  calendarDate: CalendarDate;
  edition: string;
  bibleTranslation?: string;
  psalm?: number;
  psalterDay?: number;
  proverb?: number;
  canticle?: string;
  saint?: string;
  lesserFeast?: string;
  collect?: string;
  bible?: { abbrev: string; chapter: number };
};

type PresencePayload = {
  details: string;
  state?: string;
  largeImage?: string;
  largeText?: string;
  startTimestamp?: number;
  buttonLabel?: string;
  buttonUrl?: string;
};

function shortDate(d: CalendarDate): string {
  const dt = new Date(d.year, d.month - 1, d.day);
  const month = dt.toLocaleDateString("en-US", { month: "short" });
  const day = d.day;
  const suffix =
    day % 100 >= 11 && day % 100 <= 13
      ? "th"
      : day % 10 === 1
        ? "st"
        : day % 10 === 2
          ? "nd"
          : day % 10 === 3
            ? "rd"
            : "th";
  return `${month} ${day}${suffix}`;
}

function tabLabel(tab: UrlTab, edition: string): string {
  if (edition === "1662") {
    switch (tab) {
      case "morning":
        return "Matins";
      case "evening":
        return "Evensong";
      case "litany":
        return "The Litany";
      default:
        break;
    }
  }
  if (edition === "1962" && tab === "noonday") return "Mid-day";
  switch (tab) {
    case "morning":
      return "Morning";
    case "noonday":
      return "Noonday";
    case "evening":
      return "Evening";
    case "compline":
      return "Compline";
    case "litany":
      return "The Litany";
  }
}

function pageLabel(page: UrlPage): string {
  switch (page) {
    case "today":
      return "Daily Office";
    case "lectionary":
      return "Lectionary";
    case "calendar":
      return "Calendar";
    case "psalms":
      return "Psalms";
    case "psalter":
      return "30-Day Psalter";
    case "canticles":
      return "Canticles";
    case "collects":
      return "Collects";
    case "saints":
      return "Holy Days";
    case "lesser-feasts":
      return "Lesser Feasts";
    case "proverbs":
      return "Proverbs";
    case "old-testament":
      return "Old Testament";
    case "new-testament":
      return "New Testament";
    case "apocrypha":
      return "Apocrypha";
    case "about":
      return "About";
    case "sources":
      return "Sources";
    case "install":
      return "Install";
    case "settings":
      return "Settings";
  }
}

function humanizeSlug(value: string): string {
  return value
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function loadDiscordPresenceEnabled(): boolean {
  const v = readStorageString(DISCORD_PRESENCE_KEY);
  if (v === "true" || v === "false") return v === "true";
  return DEFAULT_DISCORD_PRESENCE;
}

export function persistDiscordPresenceEnabled(v: boolean): void {
  writeStorageString(DISCORD_PRESENCE_KEY, String(v));
}

export function buildPresencePayload(
  snapshot: PresenceSnapshot,
): PresencePayload {
  let activity = pageLabel(snapshot.page);
  let context = `BCP ${snapshot.edition}`;

  switch (snapshot.page) {
    case "today": {
      activity = tabLabel(snapshot.tab, snapshot.edition);
      // SAFETY: edition comes from the app's edition context and is a known CalendarEdition value
      const bcpEdition = snapshot.edition as CalendarEdition;
      const info = dayInfo(snapshot.date, bcpEdition);
      const season = seasonLabel(info.season, bcpEdition);
      const special = info.observances.find((o) => o.rank !== "sunday")?.name;
      context = special
        ? `${snapshot.edition} · ${season} · ${special}`
        : `${snapshot.edition} · ${season}`;
      break;
    }
    case "lectionary": {
      activity = "Lectionary";
      // SAFETY: edition comes from the app's edition context and is a known CalendarEdition value
      const bcpEdition = snapshot.edition as CalendarEdition;
      const info = dayInfo(snapshot.lectionaryDate, bcpEdition);
      const season = seasonLabel(info.season, bcpEdition);
      const special = info.observances.find((o) => o.rank !== "sunday")?.name;
      context = special
        ? `${shortDate(snapshot.lectionaryDate)}, ${season}, ${special}`
        : `${shortDate(snapshot.lectionaryDate)}, ${season}`;
      break;
    }
    case "calendar": {
      activity = "Liturgical Calendar";
      // SAFETY: edition comes from the app's edition context and is a known CalendarEdition value
      const bcpEdition = snapshot.edition as CalendarEdition;
      const info = dayInfo(snapshot.calendarDate, bcpEdition);
      const season = seasonLabel(info.season, bcpEdition);
      const special = info.observances.find((o) => o.rank !== "sunday")?.name;
      context = special
        ? `${shortDate(snapshot.calendarDate)}, ${season}, ${special}`
        : `${shortDate(snapshot.calendarDate)}, ${season}`;
      break;
    }
    case "psalms":
      activity = snapshot.psalm ? `Psalm ${snapshot.psalm}` : "Psalms";
      context = `${snapshot.edition} · Coverdale`;
      break;
    case "psalter":
      activity = snapshot.psalterDay
        ? `Psalter, Day ${snapshot.psalterDay}`
        : "Psalter";
      context = `${snapshot.edition} · Coverdale`;
      break;
    case "canticles":
      activity = snapshot.canticle
        ? humanizeSlug(snapshot.canticle)
        : "Canticles";
      context = `${snapshot.edition} · Canticles`;
      break;
    case "collects":
      activity = snapshot.collect ? humanizeSlug(snapshot.collect) : "Collects";
      context = `${snapshot.edition} · Collects`;
      break;
    case "saints":
      activity = snapshot.saint ? humanizeSlug(snapshot.saint) : "Holy Days";
      context = `${snapshot.edition} · Holy Days`;
      break;
    case "lesser-feasts":
      activity = snapshot.lesserFeast
        ? humanizeSlug(snapshot.lesserFeast)
        : "Lesser Feasts";
      context = `${snapshot.edition} · Lesser Feasts`;
      break;
    case "proverbs": {
      const translation = snapshot.bibleTranslation
        ? ` (${snapshot.bibleTranslation.toUpperCase()})`
        : "";
      activity = snapshot.proverb ? `Proverbs ${snapshot.proverb}` : "Proverbs";
      context = `Old Testament${translation}`;
      break;
    }
    case "old-testament":
    case "new-testament":
    case "apocrypha": {
      const bookName = snapshot.bible
        ? (getScriptureBookMeta(snapshot.bible.abbrev)?.book ??
          snapshot.bible.abbrev)
        : null;
      const translation = snapshot.bibleTranslation
        ? ` (${snapshot.bibleTranslation.toUpperCase()})`
        : "";
      activity = bookName
        ? `${bookName} ${snapshot.bible?.chapter ?? 1}`
        : pageLabel(snapshot.page);
      context = `${pageLabel(snapshot.page)}${translation}`;
      break;
    }
    case "settings":
      activity = "Settings";
      context = `BCP ${snapshot.edition}`;
      break;
    default:
      activity = pageLabel(snapshot.page);
      context = `BCP ${snapshot.edition}`;
      break;
  }

  const details =
    snapshot.page === "settings"
      ? "Settings"
      : snapshot.page === "about" ||
          snapshot.page === "sources" ||
          snapshot.page === "install" ||
          snapshot.page === "psalter"
        ? activity
        : `Reading ${activity}`;

  const path = buildPathForState({
    page: snapshot.page,
    tab: snapshot.tab,
    date: snapshot.date,
    lectionaryDate: snapshot.lectionaryDate,
    calendarDate: snapshot.calendarDate,
    edition: snapshot.edition,
    psalm: snapshot.psalm,
    psalterDay: snapshot.psalterDay,
    proverb: snapshot.proverb,
    canticle: snapshot.canticle,
    saint: snapshot.saint,
    lesserFeast: snapshot.lesserFeast,
    collect: snapshot.collect ? { title: snapshot.collect } : undefined,
    bible: snapshot.bible,
  });
  const params = new URLSearchParams(path.search);
  if (snapshot.edition) params.set("edition", snapshot.edition);
  const search = params.toString();
  const buttonUrl = `${APP_BASE_URL}${path.pathname}${search ? `?${search}` : ""}`;

  return {
    details,
    state: context,
    largeImage: "app_icon",
    largeText: snapshot.page === "today" ? "BCP" : "Book of Common Prayer",
    startTimestamp: SESSION_START,
    buttonLabel: "View in app",
    buttonUrl,
  };
}

let presenceOp = 0;

export async function syncDiscordPresence(
  snapshot: PresenceSnapshot | null,
): Promise<boolean> {
  if (!IS_TAURI) return false;
  const op = ++presenceOp;
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    if (op !== presenceOp) return true;
    if (!snapshot) {
      await invoke("discord_clear_presence");
      return op === presenceOp;
    }
    await invoke("discord_set_presence", {
      payload: buildPresencePayload(snapshot),
    });
    return op === presenceOp;
  } catch {
    // discord may not be running; presence is best-effort
    return false;
  }
}

export async function disconnectDiscordPresence(): Promise<void> {
  if (!IS_TAURI) return;
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("discord_disconnect");
  } catch {
    // best-effort
  }
}
