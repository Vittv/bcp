import { Fragment, useRef, useState, useSyncExternalStore } from "react";
import { type LayoutChangeEvent, Pressable, Text, View } from "react-native";
import { useEdition } from "../../context/EditionContext";
import { seasonLabel } from "../../lib/calendar/observances";
import type { Color, DolSlot, Season } from "../../lib/calendar/types";
import { CHROME_FONT } from "../../lib/fonts";
import {
  getScrollProgress,
  subscribeScrollProgress,
} from "../../lib/input/scrollProgress";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useViewport } from "../../lib/viewport";
import { Share2Icon } from "./Icon";
import { SeasonDot } from "./SeasonDot";
import { Tooltip } from "./Tooltip";

// bundled via expo-font; system monospace is the fallback on native
const MONO = '"JetBrains Mono", monospace';

function weekLabel(slot: DolSlot): string {
  const w = slot.week;
  switch (w.kind) {
    case "advent":
      return `Advent ${w.week}`;
    case "christmas-following":
      return "Christmas";
    case "epiphany-following":
      return "Epiphany";
    case "epiphany":
      return `Epiphany ${w.week}`;
    case "last-epiphany":
      return "Last Epiphany";
    case "lent":
      return `Lent ${w.week}`;
    case "holy-week":
      return "Holy Week";
    case "easter-week":
      return "Easter Week";
    case "easter":
      return `Easter ${w.week}`;
    case "pentecost":
      return "Pentecost";
    case "after-pentecost":
      return `Proper ${w.proper}`;
  }
}

type StatusBarProps = {
  season: Season;
  seasonColor: Color;
  slot: DolSlot;
  // 1662 and 1962 use their own Sunday/week counts instead of the 1979
  // Year/Proper segment (e.g. "Twenty-fourth Sunday after Trinity")
  cycleLabel?: string | null;
  // short year/Sunday count shown once the long label no longer fits
  compactCycleLabel?: string | null;
  officeName: string;
  // label of the reference document currently open (e.g. "Psalm 23");
  // replaces the office name while set
  reading?: string | null;
};

const noSelect = {
  userSelect: "none" as const,
  WebkitUserSelect: "none" as const,
};

export function StatusBar({
  season,
  seasonColor,
  slot,
  cycleLabel,
  compactCycleLabel,
  officeName,
  reading,
}: StatusBarProps) {
  const { edition } = useEdition();
  const scrollPct = useSyncExternalStore(
    subscribeScrollProgress,
    getScrollProgress,
  );
  const styles = useThemedStyles(statusBarStyles);
  const { isMobile, width: viewportWidth } = useViewport();
  // the window width overstates the bar once the sidebar takes its column, so
  // measure the bar itself and shed the year, week, and season before they
  // clip the reading name
  const [barWidth, setBarWidth] = useState(0);
  const shareRef = useRef<View>(null);
  const [copied, setCopied] = useState(false);
  const compact = (barWidth || viewportWidth) < 480;
  // the season label and its dot leave together; the name and percent stay
  const veryCompact = (barWidth || viewportWidth) < 340;
  return (
    <View
      style={[styles.bar, noSelect]}
      onLayout={(e: LayoutChangeEvent) =>
        setBarWidth(e.nativeEvent.layout.width)
      }
    >
      <View style={styles.left}>
        {!veryCompact && (
          <View style={styles.item}>
            <SeasonDot color={seasonColor} size={6} />
            <Text style={styles.text} numberOfLines={1}>
              {seasonLabel(season, edition)}
            </Text>
          </View>
        )}
        {!compact && cycleLabel ? (
          <>
            <Text style={styles.sep}>•</Text>
            {cycleLabel.split(" • ").map((part, i) => (
              <Fragment key={part}>
                {i > 0 ? <Text style={styles.sep}>•</Text> : null}
                <Text style={styles.text} numberOfLines={1}>
                  {part}
                </Text>
              </Fragment>
            ))}
          </>
        ) : !compact && edition === "1979" ? (
          <>
            <Text style={styles.sep}>•</Text>
            <Text style={styles.text}>Year {slot.year}</Text>
            <Text style={styles.sep}>•</Text>
            <Text style={styles.text} numberOfLines={1}>
              {weekLabel(slot)}
            </Text>
          </>
        ) : null}
        {compact && (compactCycleLabel || edition === "1979") ? (
          <>
            {veryCompact ? null : <Text style={styles.sep}>•</Text>}
            <Text style={styles.text} numberOfLines={1}>
              {compactCycleLabel ??
                (veryCompact
                  ? `${seasonLabel(season, edition)} • Y${slot.year}`
                  : `Y${slot.year}`)}
            </Text>
          </>
        ) : null}
      </View>
      <View style={styles.right}>
        <Text style={[styles.text, styles.rightText]} numberOfLines={1}>
          {reading ?? officeName}
        </Text>
        {isMobile ? (
          <Pressable
            ref={shareRef}
            onPress={() => {
              const url =
                typeof window !== "undefined" ? window.location.href : "";
              if (url) {
                void navigator.clipboard?.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }
            }}
            style={({ hovered, pressed }) => [
              { marginLeft: 6, borderRadius: 4, padding: 2 },
              hovered && { backgroundColor: "var(--chrome-hover)" },
              pressed && { backgroundColor: "var(--selected-bg)" },
            ]}
          >
            {({ hovered }) => (
              <>
                <Share2Icon
                  size={14}
                  color={hovered ? "var(--accent)" : "var(--text-secondary)"}
                />
                {copied ? (
                  <Tooltip
                    label="Copied"
                    placement="above-right"
                    visible
                    anchorRef={shareRef}
                  />
                ) : hovered ? (
                  <Tooltip
                    label="Share link"
                    placement="above-right"
                    visible
                    anchorRef={shareRef}
                  />
                ) : null}
              </>
            )}
          </Pressable>
        ) : null}
        <Text style={styles.pct}>{scrollPct}%</Text>
      </View>
    </View>
  );
}

const statusBarStyles = defineThemedStyles({
  bar: {
    height: 24,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    backgroundColor: "var(--chrome)",
    flexShrink: 0,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
    overflow: "hidden",
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  text: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 11,
    color: "var(--text-secondary)",
  },
  // lets a long reading/office name truncate instead of pushing the
  // percentage out of the bar
  rightText: {
    flexShrink: 1,
    minWidth: 0,
  },
  pct: {
    fontFamily: MONO,
    fontWeight: "500",
    fontSize: 11,
    color: "var(--text-secondary)",
    // reserve room for the widest value ("100%") and right-align so the
    // number never shifts the layout as it grows. 26px barely clips "100%"
    // at 11px JetBrains Mono, which then pushes the reading/left content;
    // 30px always fits it.
    minWidth: 30,
    textAlign: "right",
  },
  sep: {
    fontSize: 11,
    color: "var(--text-secondary)",
  },
});
