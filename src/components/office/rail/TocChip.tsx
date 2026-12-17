import { Pressable, Text, View } from "react-native";
import { useThemedStyles, useThemeVar } from "../../../lib/theme/themedStyles";
import { ListIcon } from "../../shell/Icon";
import { railStyles } from "./railStyles";

/**
 * The TOC switch: a small square chip that sits beside the reading column
 * (or the rail edge) and toggles the reading rail.
 */
export function TocChip({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  const styles = useThemedStyles(railStyles);
  const v = useThemeVar();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel="Toggle TOC"
      accessibilityState={{ expanded: open }}
      style={({ hovered }) => [styles.tocChip, hovered && styles.tocChipHover]}
    >
      {({ hovered }) => (
        <>
          <ListIcon
            size={14}
            color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
          />
          {/* kept mounted so the shared fade-in delay applies on hover */}
          <View
            dataSet={{ bcpTooltip: "", visible: hovered ? "true" : "false" }}
            style={styles.tocTooltip}
          >
            <Text style={styles.tocTooltipText} numberOfLines={1}>
              Toggle TOC
            </Text>
          </View>
        </>
      )}
    </Pressable>
  );
}
