import { useContext } from "react";
import {
  Pressable,
  type StyleProp,
  Text,
  type TextStyle,
  View,
} from "react-native";

import { useThemedStyles } from "../../lib/theme/themedStyles";
import { DropdownContext } from "./Dropdown";
import { dropdownStyles } from "./styles";

export function DropdownGroup({
  label,
  afterGroup,
}: {
  label: string;
  afterGroup?: boolean;
}) {
  const styles = useThemedStyles(dropdownStyles);
  return (
    <Text style={[styles.menuGroup, afterGroup && styles.menuGroupAfter]}>
      {label}
    </Text>
  );
}

export function DropdownItem({
  label,
  selected,
  disabled,
  centered,
  keepOpen,
  textStyle,
  onPress,
}: {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  centered?: boolean;
  /** multi-select rows stay open so the reader can toggle several in a row */
  keepOpen?: boolean;
  textStyle?: StyleProp<TextStyle>;
  onPress: () => void;
}) {
  const styles = useThemedStyles(dropdownStyles);
  const close = useContext(DropdownContext);
  if (disabled) {
    return (
      <View style={styles.item}>
        <Text
          style={[
            styles.itemText,
            styles.itemTextDisabled,
            centered && styles.itemTextCentered,
            textStyle,
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    );
  }
  return (
    <Pressable
      style={({ hovered }) => [
        styles.item,
        centered && styles.itemCentered,
        hovered && styles.itemHover,
        selected && styles.itemActive,
      ]}
      onPress={() => {
        onPress();
        if (!keepOpen) close();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected), disabled: false }}
    >
      <Text
        style={[
          styles.itemText,
          selected && styles.itemTextActive,
          centered && styles.itemTextCentered,
          textStyle,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}
