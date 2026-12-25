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
  const snapshotKey = JSON.stringify(snapshot);

  // biome-ignore lint/correctness/useExhaustiveDependencies: snapshotKey serializes the snapshot fields
  useEffect(() => {
    if (!IS_TAURI) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const schedule = (delay = 250) => {
      if (timer) clearTimeout(timer);
      if (retryTimer) clearTimeout(retryTimer);
      timer = setTimeout(() => {
        timer = null;
        const enabled = loadDiscordPresenceEnabled();
        void syncDiscordPresence(
          enabled ? enrichedSnapshot(snapshotRef.current) : null,
        ).then((ok) => {
          if (ok || !loadDiscordPresenceEnabled()) return;
          if (retryTimer) clearTimeout(retryTimer);
          retryTimer = setTimeout(() => {
            retryTimer = null;
            if (!loadDiscordPresenceEnabled()) return;
            schedule(0);
          }, 5000);
        });
      }, delay);
    };

    const handleSetting = (event: Event) => {
      const enabled =
        event instanceof CustomEvent && typeof event.detail === "boolean"
          ? event.detail
          : loadDiscordPresenceEnabled();
      if (!enabled) {
        if (timer) clearTimeout(timer);
        if (retryTimer) clearTimeout(retryTimer);
        timer = null;
        retryTimer = null;
        void syncDiscordPresence(null);
        void disconnectDiscordPresence();
        return;
      }
      schedule();
    };

    const handleLocation = () => {
      if (!loadDiscordPresenceEnabled()) return;
      schedule();
    };

    schedule();
    window.addEventListener(DISCORD_PRESENCE_EVENT, handleSetting);
    window.addEventListener("popstate", handleLocation);
    window.addEventListener("bcp:url", handleLocation);
    return () => {
      if (timer) clearTimeout(timer);
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener(DISCORD_PRESENCE_EVENT, handleSetting);
      window.removeEventListener("popstate", handleLocation);
      window.removeEventListener("bcp:url", handleLocation);
    };
  }, [snapshotKey]);
}
