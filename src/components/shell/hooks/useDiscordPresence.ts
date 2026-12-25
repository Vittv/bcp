import { useEffect, useRef } from "react";
import { IS_TAURI } from "../../../lib/desktop";
import {
  DISCORD_PRESENCE_EVENT,
  disconnectDiscordPresence,
  loadDiscordPresenceEnabled,
  type PresenceSnapshot,
  syncDiscordPresence,
} from "../../../lib/discordPresence";
import { parsePathUrl } from "../../../lib/navigation/urlState";

function enrichedSnapshot(snapshot: PresenceSnapshot): PresenceSnapshot {
  if (typeof window === "undefined") return snapshot;
  const parsed = parsePathUrl(window.location.pathname, window.location.search);
  // SAFETY: parsed.page comes from the URL parser's known page allowlist
  const page = (parsed.page as PresenceSnapshot["page"]) ?? snapshot.page;
  return {
    ...snapshot,
    page,
    tab: parsed.tab ?? snapshot.tab,
    date: parsed.date ?? snapshot.date,
    lectionaryDate: parsed.lectionaryDate ?? snapshot.lectionaryDate,
    calendarDate: parsed.calendarDate ?? snapshot.calendarDate,
    psalm: parsed.psalm,
    psalterDay: parsed.psalterDay,
    proverb: parsed.proverb,
    canticle: parsed.canticle,
    saint: parsed.saint,
    lesserFeast: parsed.lesserFeast,
    collect: parsed.collect,
    bible: parsed.bible,
  };
}

export function useDiscordPresence(snapshot: PresenceSnapshot) {
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;

  useEffect(() => {
    if (!IS_TAURI) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const sync = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        const enabled = loadDiscordPresenceEnabled();
        void syncDiscordPresence(
          enabled ? enrichedSnapshot(snapshotRef.current) : null,
        );
      }, 800);
    };

    const handleSetting = (event: Event) => {
      const enabled =
        event instanceof CustomEvent && typeof event.detail === "boolean"
          ? event.detail
          : loadDiscordPresenceEnabled();
      if (!enabled) {
        if (timer) clearTimeout(timer);
        void syncDiscordPresence(null);
        void disconnectDiscordPresence();
        return;
      }
      sync();
    };

    const handleLocation = () => {
      if (!loadDiscordPresenceEnabled()) return;
      sync();
    };

    // initial sync
    sync();
    window.addEventListener(DISCORD_PRESENCE_EVENT, handleSetting);
    window.addEventListener("popstate", handleLocation);
    window.addEventListener("bcp:url", handleLocation);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(DISCORD_PRESENCE_EVENT, handleSetting);
      window.removeEventListener("popstate", handleLocation);
      window.removeEventListener("bcp:url", handleLocation);
    };
  }, []);

  // sync when snapshot changes
  const snapshotKey = JSON.stringify(snapshot);
  // biome-ignore lint/correctness/useExhaustiveDependencies: snapshotKey serializes the snapshot fields
  useEffect(() => {
    if (!IS_TAURI) return;
    if (!loadDiscordPresenceEnabled()) return;
    const timer = setTimeout(() => {
      void syncDiscordPresence(enrichedSnapshot(snapshotRef.current));
    }, 800);
    return () => clearTimeout(timer);
  }, [snapshotKey]);
}
