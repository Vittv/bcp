import { useEffect, useRef } from "react";
import { Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../../context/ThemeContext";
import { SUBHEADING_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useHeadingTrail } from "./OfficeStickyLabel";

const QUATREFOIL_PATH =
  "M12 2a4 4 0 0 0-3 6.7A4 4 0 1 0 8.7 15 4 4 0 1 0 15 15.3 4 4 0 1 0 15 8.7 4 4 0 0 0 12 2z";

function Fleur({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d={QUATREFOIL_PATH} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

const styles = defineThemedStyles({
  wrap: {
    alignSelf: "stretch",
    marginTop: 18,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  rule: {
    fontFamily: SUBHEADING_FONT,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    letterSpacing: 1.6,
    textTransform: "uppercase",
    textAlign: "center",
    color: "var(--text)",
    flexShrink: 1,
    marginHorizontal: 10,
  },
  // the accent hairlines flanking the label, dimmed like the rubrics
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "var(--accent)",
    opacity: 0.5,
  },
  fleurLeft: {
    opacity: 0.5,
    marginRight: -2,
  },
  fleurRight: {
    opacity: 0.5,
    marginLeft: -2,
  },
});

/**
 * One section divider: a centered subheading flanked by dimmed accent
 * hairlines. The rail owns every picker, so the rule carries no control;
 * its wrapper feeds the sticky label that trails the reader.
 */
export function SectionHeadingRule({ text }: { text: string }) {
  const s = useThemedStyles(styles);
  const { tokens } = useTheme();
  const register = useHeadingTrail();
  const wrapRef = useRef<View>(null);
  // the sticky label echoes this heading once it scrolls under the bar
  useEffect(() => {
    if (!register) return;
    const el: unknown = wrapRef.current;
    return register(
      text,
      typeof HTMLElement !== "undefined" && el instanceof HTMLElement
        ? el
        : null,
    );
  }, [register, text]);
  return (
    <View ref={wrapRef} style={s.wrap}>
      <View style={s.fleurLeft}>
        <Fleur color={tokens.accent} />
      </View>
      <View style={s.line} />
      <Text style={s.rule}>{text}</Text>
      <View style={s.line} />
      <View style={s.fleurRight}>
        <Fleur color={tokens.accent} />
      </View>
    </View>
  );
}
