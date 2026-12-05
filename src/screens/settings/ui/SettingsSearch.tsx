import { Pressable, TextInput, View } from "react-native";
import { CloseIcon, MagnifierIcon } from "../../../components/shell/Icon";
import { useThemedStyles, useThemeVar } from "../../../lib/theme/themedStyles";
import { settingsStyles } from "../settingsStyles";

// the mag-glass field filters the rail categories on desktop and the settings
// list on phones as you type; the same token matcher behind it feeds the
// global cmd+K palette
export function SettingsSearch({
  query,
  onChange,
}: {
  query: string;
  onChange: (q: string) => void;
}) {
  const styles = useThemedStyles(settingsStyles);
  const v = useThemeVar();
  return (
    <View style={styles.searchField} dataSet={{ settingsSearch: "" }}>
      <View style={styles.searchIcon}>
        <MagnifierIcon size={14} color={v("var(--text-secondary)")} />
      </View>
      <TextInput
        value={query}
        onChangeText={onChange}
        placeholder="Search"
        placeholderTextColor={v("var(--text-secondary)")}
        accessibilityLabel="Search settings"
        style={styles.searchInput}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {query ? (
        <Pressable
          onPress={() => onChange("")}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={({ hovered }) => [
            styles.searchClear,
            hovered && styles.searchClearHover,
          ]}
        >
          <CloseIcon size={12} color={v("var(--text-secondary)")} />
        </Pressable>
      ) : null}
    </View>
  );
}
