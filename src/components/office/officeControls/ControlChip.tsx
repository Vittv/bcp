import { Pressable, Text, View } from "react-native";

import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { officeControlStyles } from "./styles";

// a bare chip for Reset and similar one-shot actions
export function ControlChip({
  label,
  tooltip,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  tooltip?: string;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const styles = useThemedStyles(officeControlStyles);
  return (
    <Pressable
      style={({ hovered }) => [styles.trigger, hovered && styles.triggerHover]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {({ hovered }) => (
        <>
          <Text style={styles.triggerText}>{label}</Text>
          {tooltip && hovered ? (
            <View style={styles.tooltip}>
              <Text style={styles.tooltipText} numberOfLines={1}>
                {tooltip}
              </Text>
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
}
