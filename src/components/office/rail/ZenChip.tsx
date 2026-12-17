import { Pressable } from "react-native";
import { useThemedStyles, useThemeVar } from "../../../lib/theme/themedStyles";
import { Tooltip } from "../../shell/Tooltip";
import { railStyles } from "./railStyles";

// an enso: a brush ring with a small gap, the quiet "zen" mark
function EnsoIcon({ color }: { color: string }) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx={7}
        cy={7}
        r={4.8}
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeDasharray="26 4.2"
        transform="rotate(-60 7 7)"
      />
    </svg>
  );
}

/**
 * The zen switch: hides all chrome, leaving the office alone on the page.
 * Sits under the TOC chip and mirrors its shape.
 */
export function ZenChip({ onToggle }: { onToggle: () => void }) {
  const styles = useThemedStyles(railStyles);
  const v = useThemeVar();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel="Zen mode"
      style={({ hovered }) => [styles.chipBtn, hovered && styles.chipBtnHover]}
    >
      {({ hovered }) => (
        <>
          <EnsoIcon
            color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
          />
          <Tooltip
            label="Zen mode"
            keybind="Z"
            placement="left"
            visible={hovered}
          />
        </>
      )}
    </Pressable>
  );
}
