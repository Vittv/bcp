import { useRef } from "react";
import { Pressable, Text, type View } from "react-native";

import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { Tooltip } from "../../shell/Tooltip";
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
  const ref = useRef<View>(null);
  return (
    <Pressable
      ref={ref}
      style={({ hovered }) => [styles.trigger, hovered && styles.triggerHover]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {({ hovered }) => (
        <>
          <Text style={styles.triggerText}>{label}</Text>
          {tooltip ? (
            <Tooltip label={tooltip} visible={hovered} anchorRef={ref} />
          ) : null}
        </>
      )}
    </Pressable>
  );
}
