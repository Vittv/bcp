import { useRef } from "react";
// @ts-expect-error web-only portal to escape scroll clipping
import { createPortal } from "react-dom";
import { Platform, Pressable, Text, View } from "react-native";

import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { officeControlStyles } from "./styles";

const IS_WEB = Platform.OS === "web";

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
      {({ hovered }) => {
        const el: unknown = ref.current;
        const r =
          IS_WEB && el instanceof HTMLElement
            ? el.getBoundingClientRect()
            : null;
        const tip = r ? { left: r.left + r.width / 2, top: r.top - 4 } : null;
        const node = tooltip ? (
          <View
            dataSet={{ bcpTooltip: "", visible: hovered ? "true" : "false" }}
            style={[
              styles.tooltip,
              tip && styles.tooltipFixed,
              tip && {
                left: tip.left,
                top: tip.top,
                transform: [{ translateX: "-50%" }, { translateY: "-100%" }],
              },
            ]}
          >
            <Text style={styles.tooltipText} numberOfLines={1}>
              {tooltip}
            </Text>
          </View>
        ) : null;
        return (
          <>
            <Text style={styles.triggerText}>{label}</Text>
            {node && tip && typeof document !== "undefined"
              ? createPortal(node, document.body)
              : node}
          </>
        );
      }}
    </Pressable>
  );
}
