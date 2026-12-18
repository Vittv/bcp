import { Pressable } from "react-native";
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
}: {
  open: boolean;
  onToggle: () => void;
  // match the 24px control row it sits in
  compact?: boolean;
}) {
  const styles = useThemedStyles(railStyles);
  const v = useThemeVar();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel="Toggle TOC"
      accessibilityState={{ expanded: open }}
      style={({ hovered }) => [
        styles.chipBtn,
        compact && styles.chipBtnCompact,
        hovered && styles.chipBtnHover,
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
