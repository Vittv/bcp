import { Text, View } from "react-native";
import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { settingsStyles } from "../settingsStyles";
import { ON_OFF, OptionChips } from "./OptionChips";

// an on/off setting: label, On/Off chips, and a one-line description
export function ToggleRow({
  label,
  value,
  onChange,
  description,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  description: string;
}) {
  const styles = useThemedStyles(settingsStyles);
  return (
    <View style={styles.section}>
      <Text style={styles.label}>{label}</Text>
      <OptionChips options={ON_OFF} value={value} onSelect={onChange} />
      <Text style={styles.settingDescription}>{description}</Text>
    </View>
  );
}
