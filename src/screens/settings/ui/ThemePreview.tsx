import { Pressable, Text, View } from "react-native";
import { useThemedStyles } from "../../../lib/theme/themedStyles";
import type { ThemeTokens } from "../../../lib/theme/tokens";
import { settingsStyles } from "../settingsStyles";

// a miniature of the app painted with a family's own tokens, so the picker
// shows the palette instead of describing it. it takes the resolved tokens,
// not the family, so switching Mode re-tints every preview to the variant the
// user would actually get.
export function ThemePreview({
  label,
  tokens,
  selected,
  onSelect,
}: {
  label: string;
  tokens: ThemeTokens;
  selected: boolean;
  onSelect: () => void;
}) {
  const styles = useThemedStyles(settingsStyles);
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label} theme`}
      style={styles.themeOption}
    >
      <View
        style={[
          styles.themeCard,
          { backgroundColor: tokens.bg, borderColor: tokens.border },
          selected && styles.themeCardActive,
        ]}
      >
        <View style={[styles.themePanel, { backgroundColor: tokens.bgRaised }]}>
          <View style={[styles.themeLine, { backgroundColor: tokens.text }]} />
          <View
            style={[
              styles.themeLineShort,
              { backgroundColor: tokens.textSecondary },
            ]}
          />
          <View style={styles.themeRow}>
            <View
              style={[styles.themeDot, { backgroundColor: tokens.accent }]}
            />
            <View
              style={[
                styles.themeChip,
                { backgroundColor: tokens.controlHover },
              ]}
            />
          </View>
        </View>
      </View>
      <Text style={[styles.themeLabel, selected && styles.themeLabelActive]}>
        {label}
      </Text>
    </Pressable>
  );
}
