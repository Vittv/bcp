import { Pressable, Text, View } from "react-native";

import {
  chipFill,
  chipHover,
  useSurfaceTone,
} from "../../../lib/theme/surfaceTone";
import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { officeControlStyles } from "./styles";

export function Segmented({
  value,
  options,
  onChange,
  accessibilityLabel,
  stretch = false,
}: {
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (id: string) => void;
  accessibilityLabel: string;
  // fill the row, each option taking an equal share
  stretch?: boolean;
}) {
  const styles = useThemedStyles(officeControlStyles);
  const tone = useSurfaceTone();
  const fill = chipFill(tone);
  const hover = chipHover(tone);
  return (
    <View
      style={[
        styles.segmented,
        stretch && styles.segmentedStretch,
        fill ? { backgroundColor: fill } : null,
      ]}
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            style={({ hovered }) => [
              styles.segItem,
              stretch && styles.segItemStretch,
              (hovered || selected) &&
                (hover ? { backgroundColor: hover } : styles.segItemActive),
            ]}
            onPress={() => onChange(option.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
          >
            <Text style={[styles.segText, selected && styles.segTextActive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
