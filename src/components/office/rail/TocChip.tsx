import { Pressable } from "react-native";
import {
  chipFill,
  chipHover,
  useSurfaceTone,
} from "../../../lib/theme/surfaceTone";
import { useThemedStyles, useThemeVar } from "../../../lib/theme/themedStyles";
import { ListIcon } from "../../shell/Icon";
import { Tooltip } from "../../shell/Tooltip";
import { railStyles } from "./railStyles";

/**
 * The TOC switch: a small square chip that sits beside the reading column
 * (or the rail edge) and toggles the reading rail.
 */
export function TocChip({
  open,
  onToggle,
  compact = false,
  bare = false,
}: {
  open: boolean;
  onToggle: () => void;
  // match the 24px control row it sits in
  compact?: boolean;
  // no resting plate: the bar's icons read as glyphs with hover only
  bare?: boolean;
}) {
  const styles = useThemedStyles(railStyles);
  const v = useThemeVar();
  const tone = useSurfaceTone();
  const fill = chipFill(tone);
  const hover = chipHover(tone);
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel="Toggle TOC"
      accessibilityState={{ expanded: open }}
      style={({ hovered }) => [
        styles.chipBtn,
        compact && styles.chipBtnCompact,
        bare && styles.chipBtnBare,
        // the compact chip rides bars, so it steps from the bar's tone
        compact && !bare && fill ? { backgroundColor: fill } : null,
        hovered &&
          (bare
            ? styles.chipBtnBareHover
            : hover
              ? { backgroundColor: hover }
              : styles.chipBtnHover),
      ]}
    >
      {({ hovered }) => (
        <>
          <ListIcon
            size={14}
            color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
          />
          <Tooltip
            label="Toggle TOC"
            keybind="T"
            placement="left"
            visible={hovered}
          />
        </>
      )}
    </Pressable>
  );
}
