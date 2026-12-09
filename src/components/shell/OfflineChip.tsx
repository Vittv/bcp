import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { CheckIcon, WifiOffIcon } from "./Icon";

function readOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

// small floating indicator so offline state is visible without blocking reading
export function OfflineChip() {
  const styles = useThemedStyles(offlineChipStyles);
  const [offline, setOffline] = useState(readOffline);
  const [reconnected, setReconnected] = useState(false);
  const wasOffline = useRef(readOffline());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const update = () => {
      const nowOffline = readOffline();
      if (wasOffline.current && !nowOffline) {
        setReconnected(true);
        setTimeout(() => setReconnected(false), 1800);
      }
      if (nowOffline) setReconnected(false);
      wasOffline.current = nowOffline;
      setOffline(nowOffline);
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline && !reconnected) return null;

  return (
    <View style={styles.wrap} aria-live="polite">
      <View style={[styles.chip, reconnected ? styles.chipOnline : null]}>
        {reconnected ? (
          <CheckIcon size={16} color="var(--success, #4a9a6a)" />
        ) : (
          <WifiOffIcon size={16} color="var(--text-secondary)" />
        )}
      </View>
    </View>
  );
}

const offlineChipStyles = defineThemedStyles({
  wrap: {
    position: "absolute",
    left: 12,
    bottom: 34,
    zIndex: 40,
  },
  chip: {
    alignItems: "center",
    justifyContent: "center",
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--bg-raised)",
    boxShadow: "var(--panel-shadow)",
  },
  chipOnline: {
    animationKeyframes: {
      "0%": { opacity: 1, transform: [{ scale: 1 }] },
      "70%": { opacity: 1, transform: [{ scale: 1 }] },
      "100%": { opacity: 0, transform: [{ scale: 0.96 }] },
    },
    animationDuration: "1.8s",
    animationFillMode: "forwards",
  },
});
