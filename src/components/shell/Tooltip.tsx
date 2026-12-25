import type { RefObject } from "react";
// @ts-expect-error web-only portal to escape scroll clipping
import { createPortal } from "react-dom";
import {
  type StyleProp,
  Text,
  View,
  type ViewStyle,
  type View as ViewType,
} from "react-native";
import { CHROME_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";

const IS_WEB = typeof document !== "undefined";

const MONO = '"JetBrains Mono", monospace';

/**
 * The app's one tooltip bubble: a label, an optional key-cap, and a placement.
 * Pass `anchorRef` to seat it from the element's box (portaled to body so
 * scroll containers and stacking contexts cannot clip it); without it, the
 * tooltip positions itself against its parent.
 */
export function Tooltip({
  label,
  keybind,
  placement = "above",
  visible = true,
  anchorRef,
}: {
  label: string;
  /** shown as a key-cap after the label */
  keybind?: string;
  // hover-only chrome, so a touch screen never shows one; above and below
  // are the only seats the app uses
  placement?: "above" | "below" | "above-left" | "above-right";
  visible?: boolean;
  anchorRef?: RefObject<ViewType | null>;
}) {
  const styles = useThemedStyles(tooltipStyles);
  const el: unknown = anchorRef?.current;
  const r =
    IS_WEB && el instanceof HTMLElement ? el.getBoundingClientRect() : null;
  const fixedStyle: StyleProp<ViewStyle> = !r
    ? null
    : placement === "below"
      ? {
          // centered on the anchor's bottom edge
          left: r.left + r.width / 2,
          top: r.bottom + 4,
          transform: [{ translateX: "-50%" }],
        }
      : placement === "above-left"
        ? {
            // aligned to the anchor's top-left corner, extending right
            left: r.left,
            top: r.top - 4,
            transform: [{ translateY: "-100%" }],
          }
        : placement === "above-right"
          ? {
              // aligned to the anchor's top-right corner, extending left
              left: r.right,
              top: r.top - 4,
              transform: [{ translateX: "-100%" }, { translateY: "-100%" }],
            }
          : {
              // centered on the anchor's top edge
              left: r.left + r.width / 2,
              top: r.top - 4,
              transform: [{ translateX: "-50%" }, { translateY: "-100%" }],
            };

  const node = (
    <View
      dataSet={{ bcpTooltip: "", visible: visible ? "true" : "false" }}
      style={[
        styles.tooltip,
        !fixedStyle &&
          (placement === "above-left" || placement === "above-right"
            ? styles.above
            : styles[placement]),
        fixedStyle && styles.fixed,
        fixedStyle,
      ]}
    >
      <Text style={styles.label}>{label}</Text>
      {keybind ? <Text style={styles.keycap}>{keybind}</Text> : null}
    </View>
  );

  if (fixedStyle && typeof document !== "undefined") {
    return createPortal(node, document.body);
  }
  return node;
}

const tooltipStyles = defineThemedStyles({
  tooltip: {
    position: "absolute",
    zIndex: 100,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--bg)",
    pointerEvents: "none",
  },
  // the placements used when there is no anchored box to measure
  above: {
    bottom: "100%",
    left: "50%",
    transform: [{ translateX: "-50%" }],
  },
  below: {
    top: "100%",
    left: "50%",
    marginTop: 4,
    transform: [{ translateX: "-50%" }],
  },
  // portaled to body: the measured style carries the real offsets, and the
  // index clears every in-app layer (top bar 60, overlays, the hint layer)
  fixed: {
    position: "fixed",
    zIndex: 10000,
    bottom: "auto",
    marginLeft: 0,
    marginTop: 0,
  },
  // a long label wraps into a taller tooltip instead of ellipsizing
  label: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    lineHeight: 15,
    color: "var(--text)",
    flexShrink: 1,
    maxWidth: 240,
  },
  // the same soft key-cap as the sidebar's shortcuts
  keycap: {
    fontFamily: MONO,
    fontWeight: "500",
    fontSize: 11,
    lineHeight: 15,
    fontVariant: ["tabular-nums"],
    color: "var(--text-secondary)",
    backgroundColor: "var(--key-bg)",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    flexShrink: 0,
  },
});
