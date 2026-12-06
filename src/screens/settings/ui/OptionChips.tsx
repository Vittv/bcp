import { Text, View } from "react-native";
import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { settingsStyles } from "../settingsStyles";

export const ON_OFF = [
  { id: true as const, label: "On" },
  { id: false as const, label: "Off" },
];

// a row of pressable option chips with the active one highlighted; one
// control for every option-style setting
export function OptionChips<T extends string | boolean = string>({
  options,
  value,
  onSelect,
  mono = false,
  wrap = false,
}: {
  options: readonly { id: T; label: string }[];
  value: T;
  onSelect: (id: T) => void;
  mono?: boolean;
  wrap?: boolean;
}) {
  const styles = useThemedStyles(settingsStyles);
  return (
    <View style={[styles.row, wrap && styles.rowWrap]}>
      {options.map(({ id, label }) => (
        <Text
          key={String(id)}
          style={[
            styles.option,
            mono && styles.optionMono,
            value === id && styles.optionActive,
          ]}
          onPress={() => onSelect(id)}
        >
          {label}
        </Text>
      ))}
    </View>
  );
}
