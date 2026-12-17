import { Platform, Text, View } from "react-native";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";

/**
 * The one hint zen leaves behind: a pill that says how to get out, shown
 * briefly on entry and faded out before it can clutter the reading.
 */
export function ZenHint({ visible }: { visible: boolean }) {
  const styles = useThemedStyles(zenHintStyles);
  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, visible ? styles.shown : styles.hidden]}
    >
      <Text style={styles.text}>
        {Platform.OS === "web"
          ? "Press Z to exit zen"
          : "Long press the title to exit zen"}
      </Text>
    </View>
  );
}

const zenHintStyles = defineThemedStyles({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 28,
    alignItems: "center",
    zIndex: 100,
    transitionProperty: "opacity",
    transitionDuration: "300ms",
    transitionTimingFunction: "ease-out",
  },
  shown: {
    opacity: 1,
  },
  hidden: {
    opacity: 0,
  },
  text: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--surface)",
    boxShadow: "var(--panel-shadow)",
    fontSize: 12,
    color: "var(--text-secondary)",
  },
});
